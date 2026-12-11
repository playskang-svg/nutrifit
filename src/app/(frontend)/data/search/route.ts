import { all } from '@/lib/data/db'
import { searchFoods } from '@/lib/data/foods'
import { searchProducts } from '@/lib/data/products'

export const dynamic = 'force-dynamic'

// JSON search for client widgets (식단 기록, 조합 분석). /data/search?type=food|product&q=
export async function GET(request: Request) {
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 40)
  const type = url.searchParams.get('type')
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
    const ids = rows.map((r) => r.id)
    const details = ids.length ? await all<{ id: string; ingredients: string; intake: string | null }>(`SELECT id, ingredients, intake FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) : []
    const byId = new Map(details.map((d) => [d.id, d]))
    return Response.json({
      items: rows.map((r) => {
        let declared: unknown[] = []
        try {
          declared = (JSON.parse(byId.get(r.id)?.ingredients ?? '{}') as { declared?: unknown[] }).declared ?? []
        } catch {
          declared = []
        }
        return { id: r.id, name: r.name, company: r.company, risk: r.risk_count > 0, intake: byId.get(r.id)?.intake ?? null, declared }
      }),
    })
  }
  return Response.json({ items: [] })
}
