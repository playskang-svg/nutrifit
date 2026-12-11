// Turns the public datasets in C:\Window_DEV\data\nutrifit-sources into
//   1) small reference bundles under src/data/gen/*.json (shipped with the Worker), and
//   2) SQL files under .data-build/ for the separate D1 database 'nutrifit-data' (binding DATA).
// The SQL only uses CREATE ... IF NOT EXISTS and INSERT ... ON CONFLICT DO UPDATE: no DELETE or REPLACE,
// so a reload never drops rows. Production loading is a manual step for the owner (see docs/DATA-DEPLOY.md).
//
//   node scripts/data/build-data.mjs [--src <dir>] [--sample] [--stage <type>:<perDay>]
//
// Files that do not exist yet are skipped; --sample loads scripts/data/fixtures/* in their place (local only).
import fs from 'node:fs'
import path from 'node:path'

import { BUILTIN_EXERCISES } from './met-builtin.mjs'
import { productFit } from '../../src/lib/data/score.mjs'
import { normalizeProduct, normalizeIngredient, normalizeRisk, productConcerns, matchRisk, blockedHits } from './normalize.mjs'

const args = process.argv.slice(2)
const arg = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}
const SRC = arg('--src', 'C:/Window_DEV/data/nutrifit-sources')
const SAMPLE = args.includes('--sample')
const STAGE = arg('--stage', '') // e.g. foods:3000 → 3,000 pages a day from today
const ROOT = process.cwd()
const GEN = path.join(ROOT, 'src', 'data', 'gen')
const OUT = path.join(ROOT, '.data-build')
const FIX = path.join(ROOT, 'scripts', 'data', 'fixtures')
fs.mkdirSync(GEN, { recursive: true })
fs.mkdirSync(OUT, { recursive: true })

const TODAY = new Date().toISOString().slice(0, 10)
const counts = {}
const missing = []

const read = (rel, fixture) => {
  const file = path.join(SRC, rel)
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'))
  if (SAMPLE && fixture && fs.existsSync(path.join(FIX, fixture))) {
    console.log(`[sample] ${rel} → fixtures/${fixture}`)
    return JSON.parse(fs.readFileSync(path.join(FIX, fixture), 'utf8'))
  }
  missing.push(rel)
  return null
}
const arr = (j, ...keys) => {
  if (!j) return []
  if (Array.isArray(j)) return j
  for (const k of keys) if (Array.isArray(j[k])) return j[k]
  const first = Object.values(j).find(Array.isArray)
  return first ?? []
}
const writeJson = (name, data) => {
  fs.writeFileSync(path.join(GEN, name), JSON.stringify(data))
  console.log(`gen/${name} ${(fs.statSync(path.join(GEN, name)).size / 1024).toFixed(1)}KB`)
}

// ---------- SQL helpers ----------
const q = (v) => {
  if (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return 'NULL'
  if (typeof v === 'number') return String(Math.round(v * 10000) / 10000)
  if (typeof v === 'object') v = JSON.stringify(v)
  return `'${String(v).replace(/'/g, "''")}'`
}
const upsert = (table, cols, rows, key) => {
  const upd = cols.filter((c) => !key.includes(c)).map((c) => `${c}=excluded.${c}`).join(',')
  return rows.map((r) => `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map((c) => q(r[c])).join(',')}) ON CONFLICT(${key.join(',')}) DO UPDATE SET ${upd};`)
}
const sqlFiles = []
const writeSql = (name, lines) => {
  // Keep files under ~8MB so wrangler d1 execute (local and remote) handles them comfortably.
  let part = 0
  let buf = []
  let size = 0
  const flush = () => {
    if (!buf.length) return
    const file = `${name}-${String(part).padStart(2, '0')}.sql`
    fs.writeFileSync(path.join(OUT, file), buf.join('\n') + '\n')
    sqlFiles.push(file)
    part++
    buf = []
    size = 0
  }
  for (const line of lines) {
    buf.push(line)
    size += line.length
    if (size > 8_000_000) flush()
  }
  flush()
}
const stageDate = (type, index) => {
  const m = STAGE.match(/^(\w+):(\d+)$/)
  if (!m || m[1] !== type) return TODAY
  const d = new Date(TODAY)
  d.setDate(d.getDate() + Math.floor(index / Number(m[2])))
  return d.toISOString().slice(0, 10)
}
const num = (s) => {
  const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}

// ---------- reference bundles ----------
const nutrientRefs = read('refs/out/nutrient-refs.json')
const kdri = read('refs/out/kdri.json')
const dv = read('refs/out/dv-mfds.json')
const efsaUl = read('refs/out/efsa-ul.json')
const efsaDrv = read('refs/out/efsa-drv.json')
const nih = read('refs/out/nih-ods.json')
const monograph = read('refs/out/interactions.json')
const pharm = read('refs/out/pharm-refs.json')
const drugInt = read('apis/out/drug-interactions.json')
const knhanes = read('apis/out/knhanes-intake.json')

const refs = { generated: TODAY, sources: {}, nutrients: {} }
if (kdri) refs.sources.kdri = { ...(kdri.nutrients?.[0]?.source ?? {}), page: undefined, notes: undefined }
if (dv) refs.sources.dv = dv.source
if (efsaUl) refs.sources.efsaUl = efsaUl.source
if (efsaDrv) refs.sources.efsaDrv = efsaDrv.source
if (nih) refs.sources.nih = nih.source
for (const item of nutrientRefs?.items ?? []) {
  refs.nutrients[item.key] = {
    key: item.key,
    nameKo: item.nameKo,
    nameEn: item.nameEn,
    unit: item.unit,
    dv: item.mfdsDV ? { value: item.mfdsDV.value, unit: item.mfdsDV.unit } : null,
    efsaUl: (item.efsaUL ?? []).map((u) => ({ name: u.name, ul: u.adultUL, unit: u.unit, note: u.note ?? null, safe: u.safeLevelAdult ?? null })),
    nihUrl: item.nihUrl,
    nihUpdated: item.nihUpdated,
    interactions: item.interactions ?? [],
    cautions: item.cautions ?? [],
    kdri: [],
  }
}
for (const n of kdri?.nutrients ?? []) {
  const target = refs.nutrients[n.nutrient] ?? (refs.nutrients[n.nutrient] = { key: n.nutrient, nameKo: n.nameKo, unit: n.unit, dv: null, efsaUl: [], interactions: [], cautions: [], kdri: [] })
  target.kdriPage = n.source?.page ?? null
  target.kdri = (n.groups ?? []).map((g) => ({
    sex: g.sex,
    from: g.ageFrom,
    to: g.ageTo,
    unit: g.ageUnit,
    life: g.life,
    stage: g.stageLabel,
    EER: g.EER,
    EAR: g.EAR,
    RNI: g.RNI,
    AI: g.AI,
    UL: g.UL,
    CDRR: g.CDRR,
    inc: g.increment ?? undefined,
  }))
}
// DV for keys that the merged refs file does not carry (satfat, cholesterol, …).
for (const d of dv?.items ?? []) {
  const t = refs.nutrients[d.key]
  if (t) t.dv = t.dv ?? { value: d.value, unit: d.unit }
  else refs.nutrients[d.key] = { key: d.key, nameKo: d.nameKo, unit: d.unit, dv: { value: d.value, unit: d.unit }, efsaUl: [], interactions: [], cautions: [], kdri: [] }
}
for (const u of efsaUl?.nutrients ?? []) {
  const t = refs.nutrients[u.key]
  if (t && !t.efsaUl?.length && u.values?.Adults != null) t.efsaUl = [{ name: u.name, ul: u.values.Adults, unit: u.unit, note: null, safe: null }]
}
counts.refsNutrients = Object.keys(refs.nutrients).length
writeJson('refs.json', refs)

// Interactions: MFDS monograph (supplement ↔ drug), NIH notes live on refs, e약은요/DUR pair index.
const inter = {
  generated: TODAY,
  sources: {
    monograph: monograph?.source ?? null,
    easydrug: drugInt?.meta?.sources ?? [],
    pharm: (pharm?.items ?? []).map((p) => ({ title: p.title, journal: p.journal, year: p.year, url: p.url, doi: p.doi, conclusionKo: p.conclusionKo })),
  },
  monograph: [],
  pairs: (drugInt?.pair_index ?? []).map((p) => ({ s: p.supplement, d: p.drug_class, n: p.evidence_count, ex: (p.sample_items ?? []).slice(0, 3).map((x) => x.item_name) })),
  dur: (drugInt?.dur_contraindications ?? []).map((d) => ({ a: d.ingredient?.ko, b: d.contraindicated_with?.ko, tags: d.supplement_tags, reason: d.reason, date: d.notification_date })),
  gaps: drugInt?.meta?.coverage_gaps ?? [],
}
const byIng = new Map()
for (const it of monograph?.items ?? []) {
  const k = it.ingredientKo
  if (!byIng.has(k)) byIng.set(k, { ingredient: k, entries: [] })
  byIng.get(k).entries.push({ drugs: it.drugsMentioned ?? [], effects: it.effectsKo ?? [], theoretical: !!it.theoretical, page: it.page })
}
inter.monograph = [...byIng.values()]
counts.interactionsMonograph = monograph?.items?.length ?? 0
counts.interactionPairs = inter.pairs.length
counts.durRules = inter.dur.length
writeJson('interactions.json', inter)

// National survey snapshot (연도·성별 통계) for the trust/stat cards.
// 국민건강영양조사 통계 API is 공공누리 제4유형 (no commercial use): kept out of the site bundle.
counts.knhanesSkipped = knhanes ? 'license-kogl4' : 'missing'

// Exercises: the collected MET file (한국건강증진개발원) is 공공누리 제4유형, so MET values come from the
// 2011 Compendium built-in table; 국민체력100 videos (공공누리 제1유형) are linked where the name matches.
const exSrc = read('apis/out/exercises.json')
const videos = exSrc?.kspo_videos ?? []
const exercises = BUILTIN_EXERCISES.map((e) => {
  const base = e.name.replace(/\(.*\)/, '').replace(/\s/g, '')
  const v = videos.filter((x) => String(x.title ?? '').replace(/\s/g, '').includes(base) && !/유소년/.test(x.age_group ?? '')).slice(0, 2)
  return { ...e, videos: v.map((x) => ({ title: x.title, url: x.video_url, thumb: x.thumbnails?.[0] ?? null, age: x.age_group, sec: x.length_sec })) }
})
writeJson('exercises.json', {
  source: { org: 'Ainsworth BE 외', doc: '2011 Compendium of Physical Activities: a second update of codes and MET values (Med Sci Sports Exerc 2011;43:1575-81)', year: 2011, url: 'https://pacompendium.com/' },
  videoSource: videos[0]?.source ?? null,
  items: exercises,
})
counts.exercises = exercises.length
counts.exerciseVideos = exercises.reduce((a, e) => a + e.videos.length, 0)

// GI literature values, if collected.
const gi = read('apis/out/gi.json')
writeJson('gi.json', { source: gi?.meta?.sources?.[0] ?? gi?.source ?? null, items: arr(gi, 'foods', 'items').map((g) => ({ name: g.food ?? g.name ?? g.nameKo, group: g.group ?? null, gi: num(g.gi_glucose ?? g.gi ?? g.GI), giClass: g.gi_class ?? null, gl: num(g.gl_per_serving ?? g.gl), servingG: num(g.serving_g), glClass: g.gl_class ?? null })) })

// Health topics (질병관리청 건강정보 등), if collected.
const topics = read('apis/out/health-topics.json')
writeJson('health-topics.json', { source: topics?.meta?.sources?.[0] ?? topics?.source ?? null, note: '공공누리 제4유형: 제목과 원문 링크만 사용', items: arr(topics, 'topics', 'items').slice(0, 400).map((t) => ({ title: t.title ?? t.name, url: t.source?.url ?? t.url, category: t.category ?? null, updated: t.updated ?? null })) })

// Search keywords (keywords.csv) → per-entity phrases for titles/descriptions.
const kwFile = path.join(SRC, 'keywords', 'keywords.csv')
if (fs.existsSync(kwFile)) {
  const lines = fs.readFileSync(kwFile, 'utf8').split(/\r?\n/).slice(1).filter(Boolean)
  const byEntity = {}
  for (const line of lines) {
    const c = line.split(',')
    const [keyword, type, entity] = c
    const total = Number(c[5]) || 0
    const score = Number(c[c.length - 1]) || 0
    if (!keyword || !entity || total < 30) continue
    ;(byEntity[`${type}:${entity}`] ??= []).push({ k: keyword, t: total, s: score })
  }
  const out = {}
  for (const [key, list] of Object.entries(byEntity)) out[key] = list.sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.k)
  counts.keywordEntities = Object.keys(out).length
  writeJson('keywords.json', out)
} else missing.push('keywords/keywords.csv')

// Affiliate cards from the existing Coupang picks (psa1226 links), grouped by nutrient key.
const picks = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'picks.json'), 'utf8'))
const links = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'links.json'), 'utf8')).map((l) => [l.slug, l]))
const cards = {}
for (const p of picks) {
  const link = links.get(p.link)
  if (!link?.url || !p.image) continue
  const key = p.nutrient ?? p.id.replace(/-\d+$/, '')
  ;(cards[key] ??= []).push({ name: p.name, brand: p.brand, image: p.image, price: p.price?.value ?? null, at: p.price?.collectedAt ?? p.checkedAt ?? null, url: link.url, slug: link.slug, kind: p.kind, productId: p.coupangProductId ?? null })
}
for (const k of Object.keys(cards)) cards[k] = cards[k].slice(0, 6)
counts.affiliateGroups = Object.keys(cards).length
counts.affiliateCards = Object.values(cards).reduce((a, b) => a + b.length, 0)
writeJson('affiliate.json', cards)

// ---------- D1 'nutrifit-data' ----------
// Schema lives in migrations-data/0001_init.sql; data files below assume it is applied.
const foodsJson = read('mfds/out/foods.json')
const rawFoodsJson = read('mfds/out/raw-foods.json')
const allFoods = [...arr(foodsJson, 'items', 'foods'), ...arr(rawFoodsJson, 'items', 'foods')]
const foodSources = {}
const srcKey = (f) => {
  const m = f.source_meta ?? {}
  const key = /농촌진흥청|농진청/.test(m.org ?? f.source ?? '') ? 'rda-kfct' : /건강기능식품/.test(m.dataset ?? '') ? 'kfcdb-hf' : /원재료/.test(m.dataset ?? '') ? 'kfcdb-raw' : 'kfcdb-food'
  foodSources[key] ??= { org: m.org ?? f.src_name ?? null, dataset: m.dataset ?? f.source ?? null, basedate: m.basedate ?? f.basedate ?? null, url: m.url ?? null, license: m.license ?? null, cite: m.cite ?? null }
  return key
}
const TOP_KEYS = Object.keys(refs.nutrients).filter((k) => !['energy_kcal', 'water_ml', 'chloride_mg', 'fluoride_mg', 'folicacid_ug'].includes(k))
const foodRows = []
const tops = Object.fromEntries(TOP_KEYS.map((k) => [k, []]))
const groups = new Map()
allFoods.forEach((f, i) => {
  const n = f.nutrients ?? {}
  const servingAmt = num(f.serving?.weight)
  const servingUnit = String(f.serving?.weight ?? '').replace(/[\d.,\s]/g, '') || (String(f.basis ?? '').includes('ml') ? 'ml' : 'g')
  const compact = Object.fromEntries(Object.entries(n).filter(([, v]) => v !== null && v !== undefined && v !== ''))
  foodRows.push({
    code: f.code,
    name: f.name,
    grp: f.group,
    rep: f.rep ?? f.name?.split(',')[0] ?? null,
    sub: typeof f.sub === 'object' ? JSON.stringify(f.sub) : f.sub ?? null,
    data_type: f.data_type ?? (f.provider === 'RDA' ? '원재료' : '원재료'),
    origin: f.origin ?? f.data_src ?? null,
    src: srcKey(f),
    basis: f.basis,
    serving_amt: servingAmt,
    serving_unit: servingUnit,
    kcal: n.energy_kcal ?? null,
    carb: n.carb_g ?? null,
    protein: n.protein_g ?? null,
    fat: n.fat_g ?? null,
    sugar: n.sugars_g ?? null,
    fiber: n.fiber_g ?? null,
    sodium: n.sodium_mg ?? null,
    n: compact,
    basedate: f.source_meta?.basedate ?? f.basedate ?? null,
    maker: f.maker ?? null,
    publish_at: stageDate('foods', i),
  })
  const g = groups.get(f.group) ?? { grp: f.group, cnt: 0, sample: f.name }
  g.cnt++
  groups.set(f.group, g)
  // TOP lists favour home-style dishes and raw foods over franchise menus, which crowd every list otherwise.
  const franchise = String(f.origin ?? '').includes('업체 제공')
  for (const k of TOP_KEYS) {
    const v = n[k]
    if (typeof v === 'number' && v > 0) tops[k].push({ code: f.code, name: f.name, per100: v, serving_amt: servingAmt, serving_unit: servingUnit, franchise })
  }
})
const topRows = []
for (const k of TOP_KEYS) {
  const seen = new Set()
  const list = tops[k].sort((a, b) => Number(a.franchise) - Number(b.franchise) || b.per100 - a.per100).filter((r) => (seen.has(r.name) ? false : seen.add(r.name)))
  list.slice(0, 30).forEach((r, rank) => topRows.push({ nutrient: k, rank: rank + 1, code: r.code, name: r.name, per100: r.per100, per_serving: r.serving_amt ? (r.per100 * r.serving_amt) / 100 : null, serving_amt: r.serving_amt, serving_unit: r.serving_unit }))
}
counts.foods = foodRows.length
writeJson('food-sources.json', foodSources)
counts.foodTop = topRows.length
counts.foodGroups = groups.size
const FOOD_COLS = ['code', 'name', 'grp', 'rep', 'sub', 'data_type', 'origin', 'src', 'basis', 'serving_amt', 'serving_unit', 'kcal', 'carb', 'protein', 'fat', 'sugar', 'fiber', 'sodium', 'n', 'basedate', 'maker', 'publish_at']
writeSql('10-foods', upsert('foods', FOOD_COLS, foodRows, ['code']))
writeSql('11-food-top', [
  ...upsert('food_top', ['nutrient', 'rank', 'code', 'name', 'per100', 'per_serving', 'serving_amt', 'serving_unit'], topRows, ['nutrient', 'rank']),
  ...upsert('food_groups', ['grp', 'cnt', 'sample'], [...groups.values()], ['grp']),
])

// Health functional foods (품목제조신고), functional ingredients, recalls.
const riskRows = arr(read('mfds/out/risk-products.json', 'risk-products.sample.json'), 'items', 'products', 'recalls').map(normalizeRisk).filter((r) => r.id)
const ingRows = arr(read('mfds/out/hf-ingredients.json', 'hf-ingredients.sample.json'), 'items', 'ingredients').map(normalizeIngredient).filter((r) => r.id)
// Notified-ingredient status vs the latest 고시전문 (deleted/changed). Deleted rows keep their hf_ingredients row; the app hides claims and links.
const hfChangesFile = path.join(SRC, 'mfds', 'out', 'hf-ingredients-changes.json')
const hfChanges = fs.existsSync(hfChangesFile) ? JSON.parse(fs.readFileSync(hfChangesFile, 'utf8')) : { items: [], productMatch: { deleted: {} } }
const squash = (s) => String(s ?? '').replace(/[\s·･ㆍ・․]/g, '')
const changeRows = (hfChanges.items ?? [])
  .filter((c) => c.status !== 'active')
  .map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    status: c.status,
    notice: c.basis?.notice ?? null,
    notice_date: c.basis?.date ?? null,
    effective: c.basis?.effective ?? null,
    fields: (c.fields ?? []).join(','),
    note: c.note ?? null,
    match: c.status === 'deleted' ? (hfChanges.productMatch?.deleted?.[c.code]?.functionalityContains ?? squash(c.name)) : null,
  }))
const deletedHf = changeRows.filter((c) => c.status === 'deleted')
// Drop "[원료명]…" claim segments of withdrawn ingredients (concerns/rankings must not rely on them).
const stripGone = (text, gone) => String(text ?? '').split(/(?=\[)/).filter((seg) => { const h = seg.match(/^\[([^\]]*)\]/)?.[1]; return !(h && gone.some((c) => squash(h).includes(c.match))) }).join('')
for (const c of hfChanges.items ?? []) {
  const row = c.after?.functionality ? ingRows.find((r) => r.id === c.id) : null
  if (row) row.functionality = c.after.functionality
}
counts.hfChanged = changeRows.filter((c) => c.status === 'changed').length
counts.hfDeleted = deletedHf.length
const hfDb = new Map(arr(read('mfds/out/hf-db.json'), 'items').filter((x) => x.report_no).map((x) => [x.report_no, x]))
const prodRows = arr(read('mfds/out/hf-products.json', 'hf-products.sample.json'), 'items', 'products')
  .map(normalizeProduct)
  .map((p) => {
    const db = p.report_no ? hfDb.get(p.report_no) : null
    if (db) p.ingredients.kfcdb = { basis: db.basis, serving: db.serving, nutrients: db.nutrients, basedate: db.source_meta?.basedate ?? db.basedate }
    return p
  })
  .filter((p) => p.id && p.name)
  .map((p, i) => {
    const risks = matchRisk(p, riskRows)
    const blocked = blockedHits(p, riskRows)
    if (blocked.length) p.ingredients.blocked = blocked.map((b) => b.product)
    const gone = deletedHf.filter((c) => c.match && squash(p.functionality).includes(c.match))
    if (gone.length) p.ingredients.withdrawn = gone.map((c) => ({ code: c.code, name: c.name, notice: c.notice, date: c.notice_date, effective: c.effective, match: c.match }))
    const forConcerns = gone.length ? { ...p, functionality: stripGone(p.functionality, gone) } : p
    return { ...p, concerns: productConcerns(forConcerns).join(','), risk_count: risks.length + blocked.length, publish_at: stageDate('products', i) }
  })
counts.products = prodRows.length
counts.productsConsumer = prodRows.filter((p) => !p.is_material).length
counts.productsWithDaily = prodRows.filter((p) => p.ingredients.declared.some((d) => d.daily != null)).length
counts.productsLinkedKfcdb = prodRows.filter((p) => p.ingredients.kfcdb).length
counts.productsWithRisk = prodRows.filter((p) => p.risk_count > 0).length
counts.hfIngredients = ingRows.length
counts.riskItems = riskRows.length
const PROD_COLS = ['id', 'report_no', 'name', 'company', 'brand', 'permit_date', 'shape', 'is_material', 'functionality', 'intake', 'caution', 'raw_materials', 'standard', 'storage', 'shelf_life', 'ingredients', 'concerns', 'risk_count', 'publish_at', 'src']
if (prodRows.length) writeSql('20-products', upsert('products', PROD_COLS, prodRows, ['id']))
if (ingRows.length) writeSql('21-hf-ingredients', upsert('hf_ingredients', ['id', 'name', 'kind', 'functionality', 'daily_intake', 'caution', 'nutrient_slug', 'src'], ingRows, ['id']))
writeSql('21-hf-changes', upsert('hf_changes', ['id', 'code', 'name', 'status', 'notice', 'notice_date', 'effective', 'fields', 'note', 'match'], changeRows, ['id']))
counts.productsWithdrawnIngredient = prodRows.filter((p) => p.ingredients.withdrawn).length
if (riskRows.length) writeSql('22-risk', upsert('risk_items', ['id', 'product', 'company', 'reason', 'method', 'grade', 'date', 'kind', 'item_type', 'hf', 'name_en', 'report_no', 'src'], riskRows, ['id']))

// Objective rankings (no popularity data): published criteria live in src/lib/data/ranking-criteria.ts.
const CONCERN_LIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'concerns.json'), 'utf8'))
const DICT_LIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'nutrient-dict.json'), 'utf8'))
const nowYear = Number(TODAY.slice(0, 4))
const eligible = prodRows.filter((p) => !p.is_material && p.risk_count === 0)
const meta = new Map(
  eligible.map((p) => {
    const declaredDaily = p.ingredients.declared.filter((d) => d.daily != null)
    const adult = [productFit(p.ingredients.declared, refs.nutrients, 'F', 40), productFit(p.ingredients.declared, refs.nutrients, 'M', 40)]
    const year = Number(String(p.permit_date ?? '').slice(0, 4)) || nowYear - 10
    return [p.id, {
      claims: p.concerns ? p.concerns.split(',').filter(Boolean).length : 0,
      transparency: Math.min(declaredDaily.length / 6, 1),
      daily: declaredDaily.length,
      adultFit: (adult[0].fit + adult[1].fit) / 2,
      over: adult[0].over || adult[1].over,
      recency: Math.max(0, 1 - (nowYear - year) / 10),
      year,
    }]
  }),
)
const rankRows = []
const pct = (v) => `${Math.round(v * 100)}%`
const pushList = (list, scored, reasonFn, n = 30) => {
  scored.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name, 'ko'))
  scored.slice(0, n).forEach((x, i) => rankRows.push({ list, rank: i + 1, product_id: x.p.id, score: Math.round(x.score * 1000) / 1000, reason: reasonFn(x) }))
}
const baseReason = (m) => `기능성 ${m.claims}종 · 1일 함량 표기 ${m.daily}종 · 성인 권장량 충족 ${pct(m.adultFit)} · ${m.year}년 신고`
pushList('all', eligible.filter((p) => !meta.get(p.id).over).map((p) => { const m = meta.get(p.id); return { p, m, score: 0.35 * Math.min(m.claims / 4, 1) + 0.35 * m.transparency + 0.2 * m.adultFit + 0.1 * m.recency } }), (x) => baseReason(x.m), 50)
for (const c of CONCERN_LIST) {
  const list = eligible.filter((p) => (p.concerns ?? '').split(',').includes(c.slug) && !meta.get(p.id).over)
  pushList(`concern:${c.slug}`, list.map((p) => { const m = meta.get(p.id); return { p, m, score: 0.45 * m.transparency + 0.3 * m.adultFit + 0.15 * Math.min(m.claims / 4, 1) + 0.1 * m.recency } }), (x) => baseReason(x.m))
}
for (const d of DICT_LIST) {
  const list = eligible.filter((p) => p.ingredients.declared.some((x) => x.slug === d.slug && x.daily != null) && !meta.get(p.id).over)
  if (!list.length) continue
  pushList(`nutrient:${d.slug}`, list.map((p) => {
    const m = meta.get(p.id)
    const own = d.key ? productFit(p.ingredients.declared.filter((x) => x.slug === d.slug), refs.nutrients, 'F', 40).fit : 0
    return { p, m, own, score: (d.key ? 0.45 * own : 0) + 0.3 * m.transparency + 0.15 * m.recency + 0.1 * Math.min(m.claims / 4, 1) + (d.key ? 0 : 0.45 * m.transparency) }
  }), (x) => `${d.name} 1일 함량 표기${d.key ? ` · 권장량 충족 ${pct(x.own)}` : ''} · 함량 표기 ${x.m.daily}종 · ${x.m.year}년 신고`)
}
const multi = eligible.filter((p) => p.ingredients.declared.filter((d) => d.key && d.daily != null).length >= 5)
for (const sex of ['F', 'M']) {
  for (const age of [25, 35, 45, 55, 70]) {
    const scored = multi.map((p) => ({ p, m: meta.get(p.id), f: productFit(p.ingredients.declared, refs.nutrients, sex, age) })).filter((x) => !x.f.over)
    pushList(`sexage:${sex}-${age}`, scored.map((x) => ({ ...x, score: 0.7 * x.f.fit + 0.2 * x.m.transparency + 0.1 * x.m.recency })), (x) => `권장량 충족 ${pct(x.f.fit)}(${x.f.keyed}종 평가) · 상한 초과 없음 · ${x.m.year}년 신고`)
  }
}
for (const life of ['pregnant', 'lactating']) {
  const scored = multi.map((p) => ({ p, m: meta.get(p.id), f: productFit(p.ingredients.declared, refs.nutrients, 'F', 32) })).filter((x) => !x.f.over && x.p.ingredients.declared.some((d) => d.slug === 'folate' || d.slug === 'iron'))
  pushList(`life:${life}`, scored.map((x) => ({ ...x, score: 0.7 * x.f.fit + 0.2 * x.m.transparency + 0.1 * x.m.recency })), (x) => `엽산·철 포함 · 권장량 충족 ${pct(x.f.fit)} · 상한 초과 없음`)
}
counts.rankingLists = new Set(rankRows.map((r) => r.list)).size
counts.rankingRows = rankRows.length
if (rankRows.length) writeSql('23-rankings', upsert('rankings', ['list', 'rank', 'product_id', 'score', 'reason'], rankRows, ['list', 'rank']))
const brandMap = new Map()
for (const p of prodRows) {
  if (p.is_material || !p.company) continue
  const b = brandMap.get(p.company) ?? { name: p.company, cnt: 0, cs: {} }
  b.cnt++
  for (const c of (p.concerns ?? '').split(',').filter(Boolean)) b.cs[c] = (b.cs[c] ?? 0) + 1
  brandMap.set(p.company, b)
}
const brandRows = [...brandMap.values()].map((b) => ({ name: b.name, cnt: b.cnt, concerns: Object.entries(b.cs).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]).join(',') }))
counts.brands = brandRows.length
writeSql('24-brands', upsert('brands', ['name', 'cnt', 'concerns'], brandRows, ['name']))

// Recipes (식품안전나라 COOKRCP01).
const recipesJson = read('apis/out/recipes.json')
const recipeRows = arr(recipesJson, 'recipes', 'items').map((r, i) => ({
  id: String(r.rcp_seq ?? r.id),
  name: r.name,
  category: r.category,
  method: r.cooking_method,
  kcal: r.nutrition_per_serving?.energy_kcal ?? null,
  carb: r.nutrition_per_serving?.carbohydrate_g ?? null,
  protein: r.nutrition_per_serving?.protein_g ?? null,
  fat: r.nutrition_per_serving?.fat_g ?? null,
  sodium: r.nutrition_per_serving?.sodium_mg ?? null,
  ingredients: r.ingredients_raw ?? '',
  steps: r.steps ?? [],
  tip: r.low_sodium_tip ?? null,
  hashtag: r.hashtag ?? null,
  image: r.image_large_url ?? r.image_small_url ?? null,
  src: r.source ?? recipesJson?.meta?.sources?.[0] ?? null,
  publish_at: stageDate('recipes', i),
}))
counts.recipes = recipeRows.length
if (recipeRows.length) writeSql('30-recipes', upsert('recipes', ['id', 'name', 'category', 'method', 'kcal', 'carb', 'protein', 'fat', 'sodium', 'ingredients', 'steps', 'tip', 'hashtag', 'image', 'src', 'publish_at'], recipeRows, ['id']))

// Coupang deep links issued by the parent (Partners API), keyed by product id or search key.
// Source: <src>/mfds/out/deeplinks.json [{key,url,target,match,title,img,price,productId}] (falls back to .data-build/deeplinks.json).
// Rules: only link.coupang.com/a/ short links; match=product → '쿠팡에서 보기' card, match=search → '쿠팡에서 검색 결과 보기' text button,
// anything else is dropped (no button). Card images are only our local copies (public/products/<productId>.webp); remote images are never used.
const deepSrc = [path.join(SRC, 'mfds', 'out', 'deeplinks.json'), path.join(OUT, 'deeplinks.json')].find((f) => fs.existsSync(f))
const deepRaw = deepSrc ? JSON.parse(fs.readFileSync(deepSrc, 'utf8')) : []
const deep = (Array.isArray(deepRaw) ? deepRaw : deepRaw.items ?? [])
  .filter((d) => d && typeof d.key === 'string' && /^https:\/\/link\.coupang\.com\/a\//.test(String(d.url ?? '')) && (d.match === 'product' || d.match === 'search'))
  .map((d) => {
    const pid = d.productId != null ? String(d.productId) : null
    const local = pid && fs.existsSync(path.join(ROOT, 'public', 'products', `${pid}.webp`)) ? `/products/${pid}.webp` : null
    return {
      key: d.key,
      url: d.url,
      target: d.target ?? null,
      match: d.match,
      title: d.match === 'product' ? (d.title ?? null) : null,
      img: d.match === 'product' ? local : null,
      price: d.match === 'product' && Number.isFinite(Number(d.price)) && d.price !== null ? Math.round(Number(d.price)) : null,
      product_id: pid,
      issued_at: d.issued_at ?? d.issuedAt ?? TODAY,
    }
  })
if (deep.length) {
  writeSql('40-deeplinks', upsert('deeplinks', ['key', 'url', 'issued_at'], deep, ['key']))
  writeSql('41-coupang-links', upsert('coupang_links', ['key', 'url', 'target', 'match', 'title', 'img', 'price', 'product_id', 'issued_at'], deep, ['key']))
}
counts.deeplinks = deep.length
counts.deeplinksProduct = deep.filter((d) => d.match === 'product').length
counts.deeplinksSearch = deep.filter((d) => d.match === 'search').length

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ built: new Date().toISOString(), src: SRC, sample: SAMPLE, counts, missing, files: sqlFiles }, null, 2))
writeJson('data-status.json', { built: TODAY, counts, missing })
console.log(JSON.stringify({ counts, missing, files: sqlFiles }, null, 2))
