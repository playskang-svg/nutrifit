import { cardsFor } from '@/lib/data/affiliate'
import { all } from '@/lib/data/db'
import { searchFoods } from '@/lib/data/foods'
import { productPath, rankingList, searchProducts } from '@/lib/data/products'
import { DISCLOSURE } from '@/lib/payload'

export const dynamic = 'force-dynamic'

function ageBucket(age: number) {
  if (age < 30) return 25
  if (age < 40) return 35
  if (age < 50) return 45
  if (age < 60) return 55
  return 70
}

async function hydrateProducts(rows: { id: string; name: string; company: string | null; risk_count: number; reason?: string }[]) {
  const ids = rows.map((r) => r.id)
  const details = ids.length ? await all<{ id: string; ingredients: string; intake: string | null }>(`SELECT id, ingredients, intake FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) : []
  const byId = new Map(details.map((d) => [d.id, d]))
  return rows.map((r) => {
    let declared: unknown[] = []
    try {
      declared = (JSON.parse(byId.get(r.id)?.ingredients ?? '{}') as { declared?: unknown[] }).declared ?? []
    } catch {
      declared = []
    }
    return {
      id: r.id,
      name: r.name,
      company: r.company,
      risk: r.risk_count > 0,
      intake: byId.get(r.id)?.intake ?? null,
      declared,
      reason: r.reason ?? null,
      href: productPath({ id: r.id, name: r.name }),
    }
  })
}

// JSON search & recommendation for client widgets (식단 기록, 조합 분석). /data/search?type=food|product|recommend
export async function GET(request: Request) {
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 40)
  const type = url.searchParams.get('type')
  if (type === 'recommend') {
    const sex = url.searchParams.get('sex') === 'M' ? 'M' : 'F'
    const age = Number(url.searchParams.get('age')) || 35
    const life = url.searchParams.get('life')
    const concerns = (url.searchParams.get('concerns') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^[a-z0-9-]+$/.test(s))
      .slice(0, 6)
    const nutrients = (url.searchParams.get('nutrients') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^[a-z0-9-]+$/.test(s))
      .slice(0, 12)

    const lists: string[] = []
    if (sex === 'F' && (life === 'pregnant' || life === 'lactating')) lists.push(`life:${life}`)
    for (const c of concerns) lists.push(`concern:${c}`)
    lists.push(`sexage:${sex}-${ageBucket(age)}`, 'all')

    const seen = new Set<string>()
    const picked: { id: string; name: string; company: string | null; risk_count: number; reason?: string }[] = []
    for (const list of lists) {
      const rows = await rankingList(list, 6)
      for (const r of rows) {
        if (seen.has(r.id) || r.risk_count > 0) continue
        seen.add(r.id)
        picked.push(r)
        if (picked.length >= 8) break
      }
      if (picked.length >= 8) break
    }
    const items = await hydrateProducts(picked)
    const affKeys = nutrients.length ? nutrients : ['vitamin-d', 'omega-3', 'probiotics', 'magnesium']
    const affiliate = cardsFor(affKeys, 8)
    return Response.json({ items, affiliate, disclosure: DISCLOSURE })
  }
  if (q.length < 1) return Response.json({ items: [] })
  if (type === 'food') {
    const { rows } = await searchFoods(q, 15)
    return Response.json({
      items: rows.map((f) => {
        const k = f.serving_amt ? f.serving_amt / 100 : 1
        const r = (v: number | null) => (v == null ? 0 : Math.round(v * k * 10) / 10)
        return { code: f.code, name: f.maker ? `${f.maker} ${f.name}` : f.name, serving: f.serving_amt ? `${f.serving_amt}${f.serving_unit ?? 'g'}` : '100g', kcal: r(f.kcal), carb: r(f.carb), protein: r(f.protein), fat: r(f.fat), sodium: r(f.sodium) }
      }),
    })
  }
  if (type === 'product') {
    const rows = await searchProducts(q, 15)
    return Response.json({ items: await hydrateProducts(rows) })
  }
  return Response.json({ items: [] })
}
