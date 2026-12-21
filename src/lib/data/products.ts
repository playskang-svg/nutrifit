import { all, first, todayKst } from './db'
import { nutrientCountWhere, nutrientSlugsIn } from './nutrient-match'
import { dictForLabel } from './refs'

export type Declared = { label: string; slug: string | null; key: string | null; amount: number; unit: string; per: string | null; daily: number | null; basis: string }
export type ProductRow = {
  id: string
  report_no: string | null
  name: string
  company: string | null
  brand: string | null
  permit_date: string | null
  shape: string | null
  is_material: number
  functionality: string | null
  intake: string | null
  caution: string | null
  raw_materials: string | null
  standard: string | null
  storage: string | null
  shelf_life: string | null
  concerns: string | null
  risk_count: number
  publish_at: string | null
}
export type Product = ProductRow & {
  ingredients: { slugs: string[]; declared: Declared[]; kfcdb?: { basis: string; serving: Record<string, string>; nutrients: Record<string, number>; basedate: string }; blocked?: string[]; withdrawn?: Withdrawn[] }
}
export type ListProduct = Pick<ProductRow, 'id' | 'name' | 'company' | 'permit_date' | 'shape' | 'concerns' | 'risk_count' | 'is_material'> & { brand?: string | null; ingredients?: string | null }

const LIST = 'id, name, company, brand, permit_date, shape, concerns, risk_count, is_material, ingredients'

export const productSlug = (name: string) => name.trim().replace(/[\s/]+/g, '-').replace(/[?#%]/g, '')
export const productPath = (p: { id: string; name: string }) => `/products/${encodeURIComponent(p.id)}/${encodeURIComponent(productSlug(p.name))}`
export const brandPath = (name: string) => `/products/brand/${encodeURIComponent(name)}`

export async function getProduct(id: string): Promise<Product | null> {
  const row = await first<ProductRow & { ingredients: string }>('SELECT * FROM products WHERE id = ? AND (publish_at IS NULL OR publish_at <= ?)', id, todayKst())
  if (!row) return null
  let ingredients: Product['ingredients'] = { slugs: [], declared: [] }
  try {
    const parsed = JSON.parse(row.ingredients ?? '{}') as Product['ingredients']
    ingredients = { slugs: parsed.slugs ?? [], declared: resolveDeclared(parsed.declared ?? [], row.intake), kfcdb: parsed.kfcdb, blocked: parsed.blocked, withdrawn: parsed.withdrawn }
  } catch {
    /* keep empty */
  }
  return { ...row, ingredients: { slugs: ingredients.slugs ?? [], declared: ingredients.declared ?? [], kfcdb: ingredients.kfcdb, blocked: ingredients.blocked, withdrawn: ingredients.withdrawn } }
}

const STOP_WORDS = new Set(['영양제', '건강기능식품', '대용량', '1+1', '정품'])
// Words of a shop product name that can match the 식약처 신고 이름: the part before the first comma
// ("…, 60정" / "…, 1개" are pack sizes), split on spaces, without bare pack-size tokens.
export function searchTokens(q: string): string[] {
  const head = q.split(',')[0] ?? ''
  return head
    .replace(/[%_()\[\]]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+(정|캡슐|포|개|g|mg|ml|병|박스|입|일분|개월분?)?$/i.test(t))
}

const SEARCH_WHERE = 'is_material = 0 AND (publish_at IS NULL OR publish_at <= ?)'
const sortByTerm = (rows: ListProduct[], term: string) =>
  rows.sort((a, b) => Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) || a.name.length - b.name.length)

// No ORDER BY in SQL: D1 stops scanning once LIMIT rows match, which keeps rows-read low on a 47k table.
export async function searchProducts(q: string, limit = 40) {
  const term = q.trim().replace(/[%_]/g, '')
  if (!term) return []
  const rows = await all<ListProduct>(`SELECT ${LIST} FROM products WHERE (name LIKE ?1 OR company LIKE ?1) AND ${SEARCH_WHERE.replace('?', '?2')} LIMIT ?3`, `%${term}%`, todayKst(), limit)
  if (rows.length) return sortByTerm(rows, term)
  // Fallback for shop names such as "종근당건강 프로메가 오메가3 트리플, 60정": every word must appear in the
  // name (spaces ignored) or the company. If nothing matches, drop up to two words from the end
  // (at most three extra scans), keeping at least one word.
  const tokens = searchTokens(term)
  for (let n = tokens.length; n >= Math.max(1, tokens.length - 2); n--) {
    const words = tokens.slice(0, n)
    const where = words.map(() => "(REPLACE(name, ' ', '') LIKE ? OR company LIKE ?)").join(' AND ')
    const args = words.flatMap((w) => [`%${w.replace(/\s+/g, '')}%`, `%${w}%`])
    const found = await all<ListProduct>(`SELECT ${LIST} FROM products WHERE ${where} AND ${SEARCH_WHERE} LIMIT ?`, ...args, todayKst(), limit)
    if (found.length) return sortByTerm(found, words.find((w) => found.some((r) => r.name.includes(w))) ?? term)
  }
  return []
}

export async function productsByCompany(company: string, limit = 60) {
  return all<ListProduct>(`SELECT ${LIST} FROM products WHERE company = ? AND (publish_at IS NULL OR publish_at <= ?) ORDER BY is_material, permit_date DESC LIMIT ?`, company, todayKst(), limit)
}

export async function topBrands(limit = 40) {
  return all<{ name: string; cnt: number; concerns: string }>('SELECT name, cnt, concerns FROM brands ORDER BY cnt DESC LIMIT ?', limit)
}
export async function getBrand(name: string) {
  return first<{ name: string; cnt: number; concerns: string }>('SELECT name, cnt, concerns FROM brands WHERE name = ?', name)
}

export type RankItem = ListProduct & { rank: number; score: number; reason: string }
export async function rankingList(list: string, limit = 30) {
  return all<RankItem>(
    `SELECT r.rank, r.score, r.reason, p.id, p.name, p.company, p.brand, p.permit_date, p.shape, p.concerns, p.risk_count, p.is_material, p.ingredients
     FROM rankings r JOIN products p ON p.id = r.product_id WHERE r.list = ? ORDER BY r.rank LIMIT ?`,
    list,
    limit,
  )
}

export async function similarProducts(p: Product, limit = 8) {
  const concern = (p.concerns ?? '').split(',').filter(Boolean)[0]
  if (!concern) return []
  return rankingList(`concern:${concern}`, limit + 1).then((rows) => rows.filter((r) => r.id !== p.id).slice(0, limit))
}

export type RiskRow = { id: string; product: string; company: string | null; reason: string | null; method: string | null; grade: string | null; date: string | null; kind: string | null; item_type: string | null; hf: number; name_en: string | null }
export async function productRisks(p: Product) {
  const byNo = p.report_no ? await all<RiskRow>('SELECT * FROM risk_items WHERE report_no = ?', p.report_no) : []
  const byName = await all<RiskRow>("SELECT * FROM risk_items WHERE kind != 'blocked_ingredient' AND product = ? LIMIT 5", p.name)
  const seen = new Set<string>()
  return [...byNo, ...byName].filter((r) => (seen.has(r.id) ? false : seen.add(r.id)))
}
export async function recentRecalls(limit = 30, onlyHf = false) {
  return all<RiskRow>(`SELECT * FROM risk_items WHERE kind = 'import_recall' ${onlyHf ? 'AND hf = 1' : ''} ORDER BY date DESC LIMIT ?`, limit)
}
export async function blockedIngredients(limit = 400) {
  return all<RiskRow>("SELECT * FROM risk_items WHERE kind = 'blocked_ingredient' ORDER BY date DESC LIMIT ?", limit)
}

export type HfIngredient = { id: string; name: string; kind: string | null; functionality: string | null; daily_intake: string | null; caution: string | null; nutrient_slug: string | null }
// 고시전문 대조 결과(hf_changes). Deleted notified ingredients keep their row but never show 기능성 문구 or purchase links.
export type Withdrawn = { code: string; name: string; notice: string | null; date: string | null; effective: string | null; match: string }
export type HfChange = { id: string; code: string | null; name: string; status: 'deleted' | 'changed'; notice: string | null; notice_date: string | null; effective: string | null; note: string | null; match: string | null }
export async function deletedIngredients() {
  return all<HfChange>("SELECT * FROM hf_changes WHERE status = 'deleted'")
}
const withoutDeleted = async (rows: HfIngredient[]) => {
  const gone = new Set((await deletedIngredients()).map((c) => c.id))
  return rows.filter((r) => !gone.has(r.id))
}
export async function ingredientsForNutrient(slug: string) {
  return withoutDeleted(await all<HfIngredient>('SELECT * FROM hf_ingredients WHERE nutrient_slug = ? LIMIT 13', slug)).then((r) => r.slice(0, 12))
}
export async function ingredientsMatching(words: string[], limit = 12) {
  if (!words.length) return []
  const rows = await all<HfIngredient>(`SELECT * FROM hf_ingredients WHERE ${words.map(() => 'functionality LIKE ?').join(' OR ')} LIMIT ?`, ...words.map((w) => `%${w}%`), limit + 4)
  return (await withoutDeleted(rows)).slice(0, limit)
}
// Deleted ingredients whose former 기능성 matched these words (for the "목록에서 뺐어요" note).
export async function deletedMatching(words: string[]) {
  if (!words.length) return []
  const ids = await all<{ id: string }>(`SELECT id FROM hf_ingredients WHERE ${words.map(() => 'functionality LIKE ?').join(' OR ')}`, ...words.map((w) => `%${w}%`))
  const hit = new Set(ids.map((r) => r.id))
  return (await deletedIngredients()).filter((c) => hit.has(c.id))
}
const squash = (s: string) => s.replace(/[\s·･ㆍ・․]/g, '')
// Drop "[원료명] 기능성…" segments that belong to a withdrawn ingredient.
export function stripWithdrawnClaims(text: string | null | undefined, withdrawn: Withdrawn[] | undefined) {
  if (!text || !withdrawn?.length) return text ?? null
  const keys = withdrawn.map((w) => w.match)
  return text
    .split(/(?=\[)/)
    .filter((seg) => {
      const head = seg.match(/^\[([^\]]*)\]/)?.[1]
      return !(head && keys.some((k) => squash(head).includes(k)))
    })
    .join('')
    .trim()
}
export const withdrawnNotice = (w: Withdrawn) => {
  const d = w.date ? w.date.replace(/^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/, '$1.$2.$3') : ''
  const eff = w.effective ? w.effective.replace(/^(\d{4})-0?(\d{1,2})-0?(\d{1,2})$/, '$1.$2.$3') : ''
  return { title: `${w.name}: ${d} 고시로 기능성 원료에서 삭제`, detail: `${w.notice ?? '식약처 고시'}(${d})로 건강기능식품 기능성 원료에서 삭제됐어요${eff ? `(${eff} 시행)` : ''}. 이 원료의 기능성 문구는 표시하지 않아요.` }
}
export async function productCount() {
  return first<{ n: number; c: number }>('SELECT count(*) AS n, sum(is_material = 0) AS c FROM products')
}

// Full rows for a handful of ids (성분 허브 목록·비교 화면). One query instead of one per product.
const parseIngredients = (raw: string | null | undefined, intake?: string | null): Product['ingredients'] => {
  try {
    const parsed = JSON.parse(raw ?? '{}') as Product['ingredients']
    return { slugs: parsed.slugs ?? [], declared: resolveDeclared(parsed.declared ?? [], intake), kfcdb: parsed.kfcdb, blocked: parsed.blocked, withdrawn: parsed.withdrawn }
  } catch {
    return { slugs: [], declared: [] }
  }
}

// 저장된 slug·key가 라벨과 어긋나는 행을 라벨 기준으로 다시 풀어 줍니다(예: "비타민B12"가 "비타민B1" 패턴에 먼저 걸려
// 티아민 기준으로 판정됨). 목록·판정이 라벨과 같은 성분 기준을 쓰도록 읽을 때 바로잡습니다.
function resolveDeclared(declared: Declared[], intake?: string | null): Declared[] {
  const dose = unitsPerDayText(intake)
  return declared.map((row) => {
    const entry = dictForLabel(row.label)
    let fixed = entry && (entry.slug !== row.slug || entry.key !== row.key) ? { ...row, slug: entry.slug, key: entry.key } : row
    // 이미 저장된 값 중 분모(1일 총중량)를 1정 기준으로 잘못 곱한 행(unit-assumed)을
    // 데이터 재구축 없이 읽을 때 바로잡습니다. normalize.mjs의 day-weight 판정과 같은 기준입니다.
    if (fixed.basis === 'unit-assumed' && fixed.daily != null && dose && dose.perDay >= 2) {
      const dm = String(fixed.per ?? '').match(/^([\d,.]+)\s*(mg|g)$/)
      const denomMg = dm ? Number(dm[1].replace(/,/g, '')) * (dm[2] === 'g' ? 1000 : 1) : null
      const solid = ['정', '캡슐', '캅셀', '알', '환', '개'].includes(dose.unit)
      const dayWeight =
        solid &&
        denomMg != null &&
        (dose.unitWeightMg
          ? Math.abs(denomMg - dose.perDay * dose.unitWeightMg) / (dose.perDay * dose.unitWeightMg) < 0.15
          : denomMg > 1600 && denomMg / dose.perDay <= 1200)
      if (dayWeight) fixed = { ...fixed, daily: fixed.amount, basis: 'day-weight' }
    }
    return fixed
  })
}

// scripts/data/normalize.mjs unitsPerDay와 같은 섭취방법 해석(읽기 시점 정정용).
function unitsPerDayText(intake?: string | null) {
  const t = String(intake ?? '')
  const m = t.match(/1일\s*(\d+)\s*회[^0-9]{0,12}?(?:1회\s*(?:에\s*)?)?([\d.]+)\s*(정|캡슐|캅셀|포|병|스틱|알|환|개|g|ml|스푼|방울)/)
  const w = t.match(/\(\s*([\d,.]+)\s*(mg|g)\s*\)/)
  const unitWeightMg = w ? Number(w[1].replace(/,/g, '')) * (w[2] === 'g' ? 1000 : 1) : null
  if (m) return { perDay: Number(m[1]) * Number(m[2]), unit: m[3], unitWeightMg }
  const d = t.match(/1일\s*섭취량\s*[:：]?\s*([\d.]+)\s*(정|캡슐|포|병|g|ml)/)
  if (d) return { perDay: Number(d[1]), unit: d[2], unitWeightMg }
  return null
}

// 이 제품이 정말 그 성분을 담았는지(표시 성분은 라벨 기준으로 다시 풀고, 기능성·원재료는 긴 이름 우선으로 읽습니다).
// 저장된 slugs의 오집계(B12 → B1)를 화면 목록에서 거르기 위해 성분 허브가 이 함수를 씁니다.
export function productHasNutrient(product: Pick<Product, 'functionality' | 'raw_materials'> & Pick<Product, 'ingredients'>, slugs: string[]): boolean {
  const want = new Set(slugs)
  if (product.ingredients.declared.some((row) => row.slug != null && want.has(row.slug))) return true
  return nutrientSlugsIn(product.functionality, product.raw_materials).some((slug) => want.has(slug))
}

export async function productsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return []
  const rows = await all<ProductRow & { ingredients: string }>(
    `SELECT * FROM products WHERE id IN (${ids.map(() => '?').join(',')}) AND (publish_at IS NULL OR publish_at <= ?)`,
    ...ids,
    todayKst(),
  )
  const byId = new Map(rows.map((row) => [row.id, row]))
  // Caller order (ranking order) is kept; ids that are missing or not yet published drop out.
  return ids.flatMap((id) => {
    const row = byId.get(id)
    return row ? [{ ...row, ingredients: parseIngredients(row.ingredients, row.intake) }] : []
  })
}

// Ranking rows of several lists merged (비타민B군처럼 한 목록이 없는 성분). First list wins on duplicates.
export async function nutrientCandidates(lists: string[], limit = 24): Promise<RankItem[]> {
  const out: RankItem[] = []
  const seen = new Set<string>()
  for (const list of lists) {
    if (out.length >= limit) break
    for (const row of await rankingList(list, limit)) {
      if (seen.has(row.id)) continue
      seen.add(row.id)
      out.push(row)
      if (out.length >= limit) break
    }
  }
  return out
}

// How many notified products carry this ingredient as a declared 성분. Counted straight from the JSON,
// cached per Worker isolate because it reads the whole 47k-row table.
const COUNT_TTL = 12 * 3600_000
const countCache = new Map<string, { n: number | null; at: number }>()

export async function countProductsWithNutrient(slugs: string[]): Promise<number | null> {
  const want = [...new Set(slugs.filter(Boolean))]
  if (!want.length) return null
  const cacheKey = want.join('|')
  const hit = countCache.get(cacheKey)
  if (hit && Date.now() - hit.at < COUNT_TTL) return hit.n
  const where = nutrientCountWhere(want)
  const row = await first<{ n: number }>(
    `SELECT count(*) AS n FROM products WHERE is_material = 0 AND (publish_at IS NULL OR publish_at <= ?) AND ${where.sql}`,
    todayKst(),
    ...where.params,
  )
  const n = row?.n ?? null
  if (n != null) countCache.set(cacheKey, { n, at: Date.now() })
  return n
}

// 기능성 text arrives as one block with ①②, "-", "*" bullets; split for display.
export function splitClaims(text: string | null | undefined) {
  if (!text) return []
  return text
    .split(/\n|(?=[①-⑳])|(?:^|\s)[-•]\s/)
    .map((line) => line.replace(/^[\s①-⑳*\-•·]+/, '').trim())
    .filter((line) => line.length > 1)
}
export function splitCautions(text: string | null | undefined) {
  if (!text) return []
  return text
    .split(/\n|(?=\d+\.\s)|(?=[①-⑳])/)
    .map((line) => line.replace(/^[\s\d.)①-⑳\-•·]+/, '').trim())
    .filter((line) => line.length > 1)
}

// Issued Coupang Partners deep link (search by exact product name). Null until the parent issues it.
export type CoupangLink = { url: string; match: 'product' | 'search'; title: string | null; img: string | null; price: number | null; issuedAt: string | null }
// Only rows from coupang_links count: product → card, search → text button, missing → nothing.
export async function deeplinkFor(key: string): Promise<CoupangLink | null> {
  try {
    const row = await first<{ url: string; match: string; title: string | null; img: string | null; price: number | null; issued_at: string | null }>(
      'SELECT url, match, title, img, price, issued_at FROM coupang_links WHERE key = ?',
      key,
    )
    if (!row || (row.match !== 'product' && row.match !== 'search')) return null
    return { url: row.url, match: row.match, title: row.title, img: row.img, price: row.price, issuedAt: row.issued_at }
  } catch {
    return null
  }
}


// The ranking lists this product appears in (상단 랭킹 배지), best rank first.
export async function productRanks(id: string, limit = 4) {
  return all<{ list: string; rank: number; reason: string }>('SELECT list, rank, reason FROM rankings WHERE product_id = ? ORDER BY rank LIMIT ?', id, limit)
}
