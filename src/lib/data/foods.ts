import { all, first, todayKst } from './db'
import { normalizeNutrients } from './refs'

export type FoodRow = {
  code: string
  name: string
  grp: string | null
  rep: string | null
  data_type: string | null
  origin: string | null
  src: string | null
  basis: string | null
  serving_amt: number | null
  serving_unit: string | null
  kcal: number | null
  carb: number | null
  protein: number | null
  fat: number | null
  sugar: number | null
  fiber: number | null
  sodium: number | null
  basedate: string | null
  maker: string | null
  publish_at: string | null
}
export type Food = FoodRow & { n: Record<string, number> }

const LIST_COLS = 'code, name, grp, rep, data_type, origin, src, basis, serving_amt, serving_unit, kcal, carb, protein, fat, sugar, fiber, sodium, basedate, maker, publish_at'

// URL segment after the code: the name with spaces as hyphens, the way readers type it.
export const foodSlug = (name: string) => name.trim().replace(/[\s/]+/g, '-').replace(/[?#%]/g, '')
export const foodPath = (food: { code: string; name: string }) => `/foods/${encodeURIComponent(food.code)}/${encodeURIComponent(foodSlug(food.name))}`
export const foodTitle = (food: Pick<FoodRow, 'name' | 'maker'>) => (food.maker && !food.name.includes(food.maker) ? `${food.maker} ${food.name}` : food.name)
export const isLiquid = (food: Pick<FoodRow, 'basis' | 'serving_unit'>) => /ml/i.test(food.basis ?? '') || /ml/i.test(food.serving_unit ?? '')
export const baseUnit = (food: Pick<FoodRow, 'basis' | 'serving_unit'>) => (isLiquid(food) ? 'ml' : 'g')

export async function getFood(code: string): Promise<Food | null> {
  const row = await first<FoodRow & { n: string }>(`SELECT ${LIST_COLS}, n FROM foods WHERE code = ? AND (publish_at IS NULL OR publish_at <= ?)`, code, todayKst())
  if (!row) return null
  let n: Record<string, number> = {}
  try {
    n = normalizeNutrients(JSON.parse(row.n ?? '{}'))
  } catch {
    n = {}
  }
  return { ...row, n }
}

export async function searchFoods(q: string, limit = 30, offset = 0) {
  const term = q.trim()
  if (!term) return { rows: [] as FoodRow[], total: 0 }
  const like = `%${term.replace(/[%_]/g, '')}%`
  const today = todayKst()
  // Exact names first, then names that start with the term, then dishes before franchise menus.
  const rows = await all<FoodRow>(
    `SELECT ${LIST_COLS} FROM foods WHERE (name LIKE ?1 OR maker LIKE ?1 OR rep LIKE ?1) AND (publish_at IS NULL OR publish_at <= ?2)
     ORDER BY (name = ?3) DESC, (name LIKE ?4) DESC, (maker IS NULL) DESC, length(name) ASC LIMIT ?5 OFFSET ?6`,
    like,
    today,
    term,
    `${term}%`,
    limit,
    offset,
  )
  const count = await first<{ n: number }>(`SELECT count(*) AS n FROM foods WHERE (name LIKE ?1 OR maker LIKE ?1 OR rep LIKE ?1) AND (publish_at IS NULL OR publish_at <= ?2)`, like, today)
  return { rows, total: count?.n ?? rows.length }
}

export async function foodGroups() {
  return all<{ grp: string; cnt: number; sample: string }>('SELECT grp, cnt, sample FROM food_groups ORDER BY cnt DESC')
}

export async function foodsInGroup(grp: string, limit = 60, offset = 0) {
  const rows = await all<FoodRow>(
    `SELECT ${LIST_COLS} FROM foods WHERE grp = ? AND (publish_at IS NULL OR publish_at <= ?) ORDER BY (maker IS NULL) DESC, name LIMIT ? OFFSET ?`,
    grp,
    todayKst(),
    limit,
    offset,
  )
  const count = await first<{ n: number }>('SELECT count(*) AS n FROM foods WHERE grp = ?', grp)
  return { rows, total: count?.n ?? 0 }
}

// Same group, closest calories per serving: the "비슷한 음식" strip.
export async function similarFoods(food: FoodRow, limit = 6) {
  return all<FoodRow>(
    `SELECT ${LIST_COLS} FROM foods WHERE grp = ? AND code != ? AND kcal IS NOT NULL AND (publish_at IS NULL OR publish_at <= ?)
     ORDER BY (rep = ?) DESC, abs(kcal - ?) ASC LIMIT ?`,
    food.grp,
    food.code,
    todayKst(),
    food.rep,
    food.kcal ?? 0,
    limit,
  )
}

export async function foodsByCodes(codes: string[]) {
  if (!codes.length) return []
  return all<FoodRow>(`SELECT ${LIST_COLS} FROM foods WHERE code IN (${codes.map(() => '?').join(',')})`, ...codes)
}

export type TopRow = { nutrient: string; rank: number; code: string; name: string; per100: number; per_serving: number | null; serving_amt: number | null; serving_unit: string | null }
export async function foodTop(nutrient: string, limit = 30) {
  return all<TopRow>('SELECT * FROM food_top WHERE nutrient = ? ORDER BY rank LIMIT ?', nutrient, limit)
}

// Everyday foods for the search home (명세: 자주 먹는 음식 TOP10). Codes resolved by name at request time.
export const EVERYDAY = ['쌀밥', '김치찌개', '된장찌개', '김밥', '라면', '비빔밥', '삼겹살구이', '떡볶이', '불고기', '제육볶음', '닭가슴살', '고구마', '바나나', '사과', '우유', '달걀', '두부', '샐러드', '아메리카노', '카페라떼']
export async function everydayFoods() {
  const rows = await all<FoodRow>(
    `SELECT ${LIST_COLS} FROM foods WHERE name IN (${EVERYDAY.map(() => '?').join(',')}) AND maker IS NULL GROUP BY name`,
    ...EVERYDAY,
  )
  const order = new Map(EVERYDAY.map((name, i) => [name, i]))
  return rows.sort((a, b) => (order.get(a.name) ?? 99) - (order.get(b.name) ?? 99))
}

// Per serving when the serving size is known, else per 100 g/ml.
export function scale(food: Pick<FoodRow, 'serving_amt'>, value: number | null | undefined, perServing: boolean) {
  if (value == null) return null
  if (!perServing || !food.serving_amt) return value
  return (value * food.serving_amt) / 100
}
