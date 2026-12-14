import dict from '@/data/nutrient-dict.json'
import refsJson from '@/data/gen/refs.json'

export type KdriGroup = {
  sex: '남자' | '여자' | '공통' | string
  from: number | null
  to: number | null
  unit: 'year' | 'month' | null
  life: '임신' | '수유' | null | string
  EAR: number | number[] | null
  RNI: number | number[] | null
  AI: number | number[] | null
  UL: number | number[] | null
  CDRR: number | number[] | null
  inc?: string[]
}
export type NutrientRef = {
  key: string
  nameKo: string
  nameEn?: string
  unit: string
  dv: { value: number; unit: string } | null
  efsaUl: { name: string; ul: number | null; unit: string; note: string | null; safe: unknown }[]
  nihUrl?: string | null
  nihUpdated?: string | null
  interactions: { drug: string; gistKo: string; source: string; url: string }[]
  cautions: string[]
  kdri: KdriGroup[]
  kdriPage?: string | null
}
export type DictEntry = { slug: string; key: string | null; name: string; group: string; patterns: string[]; tag?: string }

const refs = refsJson as unknown as { generated: string; sources: Record<string, Record<string, unknown>>; nutrients: Record<string, NutrientRef> }
export const REF_SOURCES = refs.sources
export const NUTRIENT_DICT = dict as DictEntry[]

export const nutrientRef = (key: string | null | undefined): NutrientRef | null => (key ? refs.nutrients[key] ?? null : null)
export const dictBySlug = (slug: string) => NUTRIENT_DICT.find((d) => d.slug === slug) ?? null
export const dictByKey = (key: string) => NUTRIENT_DICT.find((d) => d.key === key) ?? null
// 라벨 문자열에서 성분 사전 항목을 찾습니다. 긴 패턴이 이깁니다 — "비타민B12"가 "비타민B1"에 먼저 걸리지 않도록.
export const dictForLabel = (label: string | null | undefined) => {
  const text = String(label ?? '')
  if (!text) return null
  let best: { entry: DictEntry; length: number } | null = null
  for (const entry of NUTRIENT_DICT) {
    for (const pattern of entry.patterns) {
      if (text.includes(pattern) && (!best || pattern.length > best.length)) best = { entry, length: pattern.length }
    }
  }
  return best?.entry ?? null
}

export type Sex = 'M' | 'F'
export type Life = 'pregnant' | 'lactating' | null

const num = (v: number | number[] | null | undefined): number | null => (v == null ? null : Array.isArray(v) ? Math.max(...v) : v)

// KDRI row for a person: base row for age/sex, plus 임신·수유 increments when they apply.
export function kdriFor(key: string, sex: Sex, age: number, life: Life = null) {
  const ref = nutrientRef(key)
  if (!ref?.kdri?.length) return null
  const sexKo = sex === 'M' ? '남자' : '여자'
  const base = ref.kdri.find(
    (g) => !g.life && (g.sex === sexKo || g.sex === '공통') && g.unit === 'year' && (g.from ?? 0) <= age && (g.to == null || age <= g.to),
  )
  if (!base) return null
  const out = { EAR: num(base.EAR), RNI: num(base.RNI), AI: num(base.AI), UL: num(base.UL), CDRR: num(base.CDRR) }
  if (life && sex === 'F') {
    const lifeRow = ref.kdri.find((g) => g.life === (life === 'pregnant' ? '임신' : '수유'))
    if (lifeRow) {
      for (const field of ['EAR', 'RNI', 'AI', 'UL', 'CDRR'] as const) {
        const v = num(lifeRow[field])
        if (v == null) continue
        out[field] = lifeRow.inc?.includes(field) ? (out[field] ?? 0) + v : v
      }
    }
  }
  return out
}

// Rows shown in the age table on nutrient pages (adults, both sexes).
export function kdriAdultTable(key: string) {
  const ref = nutrientRef(key)
  if (!ref) return []
  return ref.kdri
    .filter((g) => g.unit === 'year' && (g.from ?? 0) >= 19 && (g.sex === '남자' || g.sex === '여자'))
    .map((g) => ({ sex: g.sex, age: g.to == null ? `${g.from}세 이상` : `${g.from}~${g.to}세`, EAR: num(g.EAR), RNI: num(g.RNI), AI: num(g.AI), UL: num(g.UL), CDRR: num(g.CDRR) }))
}

export function kdriLifeRows(key: string) {
  const ref = nutrientRef(key)
  return (ref?.kdri ?? []).filter((g) => g.life).map((g) => ({ life: g.life, inc: g.inc ?? [], RNI: g.RNI, AI: g.AI, UL: g.UL }))
}

// ---------- food nutrient fields ----------
export type FieldDef = { key: string; label: string; unit: string; group: '기본' | '비타민' | '무기질' | '지방산' | '기타'; dvKey?: string; factor?: number }
const f = (key: string, label: string, group: FieldDef['group'], dvKey?: string, factor?: number): FieldDef => ({ key, label, unit: unitOf(key), group, dvKey: dvKey ?? key, factor })

export function unitOf(key: string) {
  if (key.endsWith('_kcal')) return 'kcal'
  if (key.endsWith('_ugRAE')) return 'μg RAE'
  if (key.endsWith('_ugDFE')) return 'μg DFE'
  if (key.endsWith('_mgATE')) return 'mg α-TE'
  if (key.endsWith('_ug')) return 'μg'
  if (key.endsWith('_mg')) return 'mg'
  if (key.endsWith('_ml')) return 'ml'
  return 'g'
}

export const FOOD_FIELDS: FieldDef[] = [
  f('energy_kcal', '열량', '기본'),
  f('carb_g', '탄수화물', '기본'),
  f('sugars_g', '당류', '기본'),
  f('fiber_g', '식이섬유', '기본'),
  f('protein_g', '단백질', '기본'),
  f('fat_g', '지방', '기본'),
  f('satfat_g', '포화지방', '기본'),
  f('transfat_g', '트랜스지방', '기본'),
  f('cholesterol_mg', '콜레스테롤', '기본'),
  f('sodium_mg', '나트륨', '기본'),
  f('water_g', '수분', '기본'),
  f('vitA_ugRAE', '비타민A', '비타민'),
  f('betacarotene_ug', '베타카로틴', '비타민'),
  f('thiamin_mg', '비타민B1(티아민)', '비타민'),
  f('riboflavin_mg', '비타민B2(리보플라빈)', '비타민'),
  f('niacin_mg', '나이아신', '비타민'),
  f('pantothenic_mg', '판토텐산', '비타민'),
  f('vitB6_mg', '비타민B6', '비타민'),
  f('biotin_ug', '비오틴', '비타민'),
  f('folate_ugDFE', '엽산', '비타민'),
  f('vitB12_ug', '비타민B12', '비타민'),
  f('vitC_mg', '비타민C', '비타민'),
  f('vitD_ug', '비타민D', '비타민'),
  f('vitE_mgATE', '비타민E', '비타민'),
  f('vitK_ug', '비타민K', '비타민'),
  f('calcium_mg', '칼슘', '무기질'),
  f('iron_mg', '철', '무기질'),
  f('magnesium_mg', '마그네슘', '무기질'),
  f('phosphorus_mg', '인', '무기질'),
  f('potassium_mg', '칼륨', '무기질'),
  f('zinc_mg', '아연', '무기질'),
  f('copper_ug', '구리', '무기질', 'copper_mg', 0.001),
  f('manganese_mg', '망간', '무기질'),
  f('selenium_ug', '셀레늄', '무기질'),
  f('iodine_ug', '요오드', '무기질'),
  f('chromium_ug', '크롬', '무기질'),
  f('molybdenum_ug', '몰리브덴', '무기질'),
  f('omega3_g', '오메가3 지방산', '지방산'),
  f('epa_dha_mg', 'EPA+DHA', '지방산'),
  f('omega6_g', '오메가6 지방산', '지방산'),
  f('linoleic_g', '리놀레산', '지방산'),
  f('ala_g', '알파리놀렌산', '지방산', 'alpha_linolenic_g'),
  f('caffeine_mg', '카페인', '기타'),
  f('taurine_mg', '타우린', '기타'),
]

// Raw-material rows (농진청) report copper in mg; dishes (K-FCDB) in μg.
export function normalizeNutrients(n: Record<string, number>) {
  const out = { ...n }
  if (out.copper_ug == null && typeof out.copper_mg === 'number') out.copper_ug = out.copper_mg * 1000
  return out
}

// % of the MFDS daily value (식품 등의 표시기준 1일 영양성분 기준치).
export function dvPercent(field: FieldDef, value: number | null | undefined) {
  if (value == null) return null
  const dv = nutrientRef(field.dvKey ?? field.key)?.dv
  if (!dv?.value) return null
  return ((value * (field.factor ?? 1)) / dv.value) * 100
}
