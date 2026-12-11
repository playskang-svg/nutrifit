import { all, first, todayKst } from './db'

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
  ingredients: { slugs: string[]; declared: Declared[]; kfcdb?: { basis: string; serving: Record<string, string>; nutrients: Record<string, number>; basedate: string }; blocked?: string[] }
}
export type ListProduct = Pick<ProductRow, 'id' | 'name' | 'company' | 'permit_date' | 'shape' | 'concerns' | 'risk_count' | 'is_material'>

const LIST = 'id, name, company, permit_date, shape, concerns, risk_count, is_material'

export const productSlug = (name: string) => name.trim().replace(/[\s/]+/g, '-').replace(/[?#%]/g, '')
export const productPath = (p: { id: string; name: string }) => `/products/${encodeURIComponent(p.id)}/${encodeURIComponent(productSlug(p.name))}`
export const brandPath = (name: string) => `/products/brand/${encodeURIComponent(name)}`

export async function getProduct(id: string): Promise<Product | null> {
  const row = await first<ProductRow & { ingredients: string }>('SELECT * FROM products WHERE id = ? AND (publish_at IS NULL OR publish_at <= ?)', id, todayKst())
  if (!row) return null
  let ingredients: Product['ingredients'] = { slugs: [], declared: [] }
  try {
    ingredients = JSON.parse(row.ingredients ?? '{}')
  } catch {
    /* keep empty */
  }
  return { ...row, ingredients: { slugs: ingredients.slugs ?? [], declared: ingredients.declared ?? [], kfcdb: ingredients.kfcdb, blocked: ingredients.blocked } }
}

// No ORDER BY in SQL: D1 stops scanning once LIMIT rows match, which keeps rows-read low on a 47k table.
export async function searchProducts(q: string, limit = 40) {
  const term = q.trim().replace(/[%_]/g, '')
  if (!term) return []
  const rows = await all<ListProduct>(
    `SELECT ${LIST} FROM products WHERE (name LIKE ?1 OR company LIKE ?1) AND is_material = 0 AND (publish_at IS NULL OR publish_at <= ?2) LIMIT ?3`,
    `%${term}%`,
    todayKst(),
    limit,
  )
  return rows.sort((a, b) => Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) || a.name.length - b.name.length)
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
    `SELECT r.rank, r.score, r.reason, p.id, p.name, p.company, p.permit_date, p.shape, p.concerns, p.risk_count, p.is_material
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
export async function ingredientsForNutrient(slug: string) {
  return all<HfIngredient>('SELECT * FROM hf_ingredients WHERE nutrient_slug = ? LIMIT 12', slug)
}
export async function ingredientsMatching(words: string[], limit = 12) {
  if (!words.length) return []
  return all<HfIngredient>(`SELECT * FROM hf_ingredients WHERE ${words.map(() => 'functionality LIKE ?').join(' OR ')} LIMIT ?`, ...words.map((w) => `%${w}%`), limit)
}
export async function productCount() {
  return first<{ n: number; c: number }>('SELECT count(*) AS n, sum(is_material = 0) AS c FROM products')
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
