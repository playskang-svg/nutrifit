// Field mapping for MFDS health functional food datasets. The collectors may hand over either the raw
// OpenAPI keys (C003 품목제조신고, I-0040/I-0050 원료, I0490 회수) or already-renamed keys, so every field
// accepts both spellings. Shared by the build script and the unit tests.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const DICT = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'src', 'data', 'nutrient-dict.json'), 'utf8'))
const CONCERNS = JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'src', 'data', 'concerns.json'), 'utf8'))

const pick = (o, keys) => {
  for (const k of keys) {
    const v = o?.[k]
    if (v !== undefined && v !== null && String(v).trim() !== '') return Array.isArray(v) ? v.join(', ') : String(v).trim()
  }
  return null
}
const clean = (s) => (s == null ? null : String(s).replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim())
export const normName = (s) => String(s ?? '').replace(/\s+/g, '').replace(/[()（）\[\]{}·・,.\-_/]/g, '').toLowerCase()

// 긴 패턴이 이깁니다 — "비타민B12"가 사전 순서상 앞선 "비타민B1"에 먼저 걸려 티아민으로 저장되던 문제를 막습니다.
const PATTERNS = DICT.flatMap((entry) => entry.patterns.map((pattern) => ({ entry, pattern }))).sort((a, b) => b.pattern.length - a.pattern.length)
export function dictForLabel(label) {
  const text = String(label ?? '')
  if (!text) return null
  const hit = PATTERNS.find(({ pattern }) => text.includes(pattern))
  return hit?.entry ?? null
}

// Label amounts from 기준규격 lines. Seen forms:
//   "2) 비타민D: 표시량(10 μg/1일 섭취량)의 80~180%"            → per day
//   "아연 : 8.5mg/500mg (표시량의 80 ~ 150%)"                     → per 500 mg unit, × units per day
//   "프로바이오틱스 수 : 표시량(10,000,000,000(100억) CFU/450 mg) 이상"
const UNIT = '(mg\\s?α-TE|mg\\s?NE|μg\\s?RAE|μg\\s?DFE|ug\\s?RAE|mg|μg|ug|㎍|㎎|g|IU|CFU)'
const AMOUNT = new RegExp(`([\\d][\\d,.]*)(?:\\s*\\([^)]*\\))?\\s*${UNIT}\\s*(?:\\/\\s*([^)%\\n]{1,20}))?`)
const SKIP = /성상|대장균|납|카드뮴|비소|수은|붕해|세균|이물|산가|과산화물|수분|사용금지|진균|곰팡이|세균수|붕해시험/

// "1일 2회, 1회 1캡슐(500mg)" → { perDay: 2 units, unitWeightMg: 500 }
export function unitsPerDay(intake) {
  const t = String(intake ?? '')
  const m = t.match(/1일\s*(\d+)\s*회[^0-9]{0,12}?(?:1회\s*(?:에\s*)?)?([\d.]+)\s*(정|캡슐|캅셀|포|병|스틱|알|환|개|g|ml|스푼|방울)/)
  const w = t.match(/\(\s*([\d,.]+)\s*(mg|g)\s*\)/)
  const unitWeightMg = w ? Number(w[1].replace(/,/g, '')) * (w[2] === 'g' ? 1000 : 1) : null
  if (m) return { perDay: Number(m[1]) * Number(m[2]), unit: m[3], unitWeightMg }
  const d = t.match(/1일\s*섭취량\s*[:：]?\s*([\d.]+)\s*(정|캡슐|포|병|g|ml)/)
  if (d) return { perDay: Number(d[1]), unit: d[2], unitWeightMg }
  return null
}

const toMg = (amount, unit) => (unit === 'g' ? amount * 1000 : unit === 'mg' ? amount : null)

export function parseDeclared(text, intake) {
  const out = []
  if (!text) return out
  const dose = unitsPerDay(intake)
  for (const raw of String(text).split(/\n/)) {
    const line = raw.replace(/^\s*(?:\d+\s*[).]|[①-⑳]|[-*•])\s*/, '')
    const sep = line.search(/[:：]/)
    if (sep < 1) continue
    const label = line.slice(0, sep).replace(/\((?:%|mg\/g|mg|g|CFU\/g)\)/g, '').replace(/\s*수$/, '').trim()
    if (!label || label.length > 40 || SKIP.test(label)) continue
    const body = line.slice(sep + 1)
    const m = body.match(AMOUNT)
    if (!m) continue
    const amount = Number(m[1].replace(/,/g, ''))
    if (!Number.isFinite(amount)) continue
    const unit = m[2].replace(/\s/g, '').replace('㎍', 'μg').replace(/^ug/, 'μg').replace('㎎', 'mg')
    const denom = (m[3] ?? '').trim()
    let daily = null
    let basis = 'unknown'
    if (/1일|일일/.test(denom)) {
      daily = amount
      basis = 'day'
    } else if (dose) {
      const dm = denom.match(/^([\d,.]+)\s*(mg|g)$/)
      const denomMg = dm ? toMg(Number(dm[1].replace(/,/g, '')), dm[2]) : null
      const solid = ['정', '캡슐', '캅셀', '알', '환', '개'].includes(dose.unit)
      // 분모가 1일 총중량인 표시(예: MSM 1.5g/3.2g, 1일 4정)까지 1정 기준으로 곱하면
      // 함량이 정수만큼 부풀려집니다. 1정 중량을 알면 분모≈1일 정수×1정 중량으로,
      // 모르면 고형 제형에서 분모가 크고 1정 환산이 통상 범위일 때 1일 표시로 봅니다.
      const dayWeight =
        solid &&
        dose.perDay >= 2 &&
        denomMg &&
        (dose.unitWeightMg
          ? Math.abs(denomMg - dose.perDay * dose.unitWeightMg) / (dose.perDay * dose.unitWeightMg) < 0.15
          : denomMg > 1600 && denomMg / dose.perDay <= 1200)
      if (dayWeight) {
        daily = amount
        basis = 'day-weight'
      } else if (denomMg && dose.unitWeightMg && Math.abs(denomMg - dose.unitWeightMg) / dose.unitWeightMg < 0.15) {
        daily = amount * dose.perDay
        basis = 'unit'
      } else if (denomMg && !['g', 'ml', '스푼'].includes(dose.unit)) {
        // A per-capsule denominator without a stated capsule weight: assume it is one unit.
        daily = amount * dose.perDay
        basis = 'unit-assumed'
      } else if (dm && dose.unit === 'g' && dm[2] === 'g') {
        daily = (amount / Number(dm[1])) * dose.perDay
        basis = 'gram'
      }
    }
    const entry = dictForLabel(label)
    out.push({ label, slug: entry?.slug ?? null, key: entry?.key ?? null, amount, unit, per: denom || null, daily, basis })
  }
  return out
}

// 기능성·원재료 문장에서 성분을 찾습니다. 긴 이름이 잡은 글자 구간은 짧은 이름이 다시 잡지 않습니다.
// 그래서 "비타민B12"만 적힌 제품에 vitamin-b1이 같이 들어가지 않습니다(사전 순서 그대로 돌려줍니다).
export function detectIngredients(...texts) {
  const joined = texts.filter(Boolean).join('\n')
  if (!joined) return []
  const taken = []
  const found = new Set()
  for (const { entry, pattern } of PATTERNS) {
    let from = 0
    for (;;) {
      const at = joined.indexOf(pattern, from)
      if (at < 0) break
      const to = at + pattern.length
      if (!taken.some((span) => at < span.to && to > span.from)) {
        found.add(entry.slug)
        taken.push({ from: at, to })
      }
      from = at + 1
    }
  }
  return DICT.filter((d) => found.has(d.slug)).map((d) => d.slug)
}

export function normalizeProduct(o) {
  const report = pick(o, ['report_no', 'reportNo', 'PRDLST_REPORT_NO', 'prdlst_report_no', '품목제조번호', '품목제조신고번호'])
  const name = pick(o, ['name', 'product_name', 'productName', 'PRDLST_NM', '제품명', '품목명'])
  const company = pick(o, ['company', 'maker', 'manufacturer', 'BSSH_NM', '업소명', '제조사'])
  const functionality = clean(pick(o, ['functionality', 'function', 'primary_function', 'PRIMARY_FNCLTY', '주된기능성', '기능성내용', '기능성 내용']))
  const raw = clean(pick(o, ['raw_materials', 'rawMaterials', 'RAWMTRL_NM', '원재료', '원재료명']))
  const standard = clean(pick(o, ['standard', 'spec', 'STDR_STND', '기준규격', '기준및규격']))
  const intake = clean(pick(o, ['intake', 'intake_method', 'NTK_MTHD', '섭취방법', '섭취량및섭취방법']))
  const declared = Array.isArray(o.declared) ? o.declared : parseDeclared(standard, intake)
  const ingredients = [...new Set([...detectIngredients(functionality, raw), ...declared.map((d) => d.slug).filter(Boolean)])]
  return {
    id: report ?? pick(o, ['id', 'ID']),
    report_no: report,
    name,
    company,
    brand: pick(o, ['brand', '브랜드']) ?? company,
    permit_date: pick(o, ['permit_date', 'registered', 'reported_at', 'PRMS_DT', '허가일자', '신고일자']),
    shape: pick(o, ['shape', 'form', 'PRDT_SHAP_CD_NM', 'SHAP', 'appearance', 'DISPOS', '성상', '제형']),
    is_material: /원료로\s*사용|제조\s*시\s*일일\s*섭취량에\s*적합/.test(intake ?? '') ? 1 : 0,
    functionality,
    intake,
    caution: clean(pick(o, ['caution', 'cautions', 'IFTKN_ATNT_MATR_CN', '섭취시주의사항', '섭취 시 주의사항'])),
    raw_materials: raw,
    standard,
    storage: clean(pick(o, ['storage', 'CSTDY_MTHD', '보관방법'])),
    shelf_life: pick(o, ['shelf_life', 'POG_DAYCNT', '유통기한', '소비기한']),
    ingredients: { slugs: ingredients, declared },
    src: o.source ?? o.src ?? null,
  }
}

export function normalizeIngredient(o) {
  const name = pick(o, ['name', 'ingredient', 'RAWMTRL_NM', 'APLC_RAWMTRL_NM', 'PRDCT_NM', '원료명', '인정원료명'])
  const id = pick(o, ['id', 'HF_FNCLTY_MTRAL_RCOGN_NO', 'RCOGN_NO', '인정번호']) ?? (name ? `n-${normName(name)}` : null)
  const functionality = clean(pick(o, ['functionality', 'FNCLTY_CN', 'PRIMARY_FNCLTY', '기능성내용', '기능성 내용']))
  const entry = name ? (o.nutrient_slug ? { slug: o.nutrient_slug } : dictForLabel(name)) : null
  return {
    id,
    name,
    kind: pick(o, ['kind', 'type', '고시형/개별인정형', '구분']) ?? null,
    functionality,
    daily_intake: clean(pick(o, ['daily_intake', 'DAY_INTK_CN', 'DAY_INTK_LOWLIMIT', '일일섭취량', '1일 섭취량'])),
    caution: clean(pick(o, ['caution', 'IFTKN_ATNT_MATR_CN', '섭취시주의사항', '섭취 시 주의사항'])),
    nutrient_slug: entry?.slug ?? null,
    src: o.source ?? o.src ?? null,
  }
}

export function normalizeRisk(o) {
  const product = pick(o, ['product', 'name', 'PRDTNM', 'PRDLST_NM', '제품명'])
  const company = pick(o, ['company', 'BSSHNM', 'BSSH_NM', '업체명', '제조업체'])
  const date = pick(o, ['date', 'ordered', 'designated', 'CRET_DTM', 'RTRVLDSUSE_SEQ_DT', '등록일', '회수일'])
  const kind = pick(o, ['type', 'kind', 'PRDLST_TYPE']) ?? null
  return {
    id: pick(o, ['id', 'RTRVLDSUSE_SEQ', 'seq']) ?? (product ? `${kind ?? 'r'}-${normName(company)}-${normName(product)}-${String(date ?? '').slice(0, 10)}` : null),
    product,
    company,
    reason: clean(pick(o, ['reason', 'RTRVLPRVNS', '회수사유', '위해내용'])),
    method: pick(o, ['method', 'status']),
    grade: pick(o, ['grade', 'RTRVL_GRDCD_NM', '회수등급']),
    date,
    kind,
    item_type: pick(o, ['item_type', '식품유형']),
    hf: o.is_health_functional ? 1 : 0,
    name_en: pick(o, ['name_en']),
    report_no: pick(o, ['report_no', 'PRDLST_REPORT_NO', '품목제조번호']),
    src: o.source ?? o.src ?? null,
  }
}

export function matchRisk(product, risks) {
  const pn = normName(product.name)
  const cn = normName(product.company)
  return risks.filter((r) => r.kind !== 'blocked_ingredient' && (r.report_no && r.report_no === product.report_no) || (pn && normName(r.product) === pn && (!cn || !r.company || normName(r.company) === cn)))
}

export function productConcerns(product) {
  const text = `${product.functionality ?? ''}`
  return CONCERNS.filter((c) => c.match.some((m) => text.includes(m))).map((c) => c.slug)
}

// Blocked ingredients (해외직구 반입차단 원료) named in a product's materials or functionality text.
export function blockedHits(product, risks) {
  const text = `${product.raw_materials ?? ''}\n${product.functionality ?? ''}`
  return risks.filter((r) => r.kind === 'blocked_ingredient' && r.product && r.product.length >= 3 && text.includes(r.product))
}
