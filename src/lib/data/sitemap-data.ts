import concernsJson from '@/data/concerns.json'
import exercisesJson from '@/data/gen/exercises.json'
import { SITE_URL } from '@/lib/payload'
import { sitemapXml, type SitemapEntry } from '@/lib/sitemap'

import { COMPARE, comparePath } from './compare'

import { all, first, todayKst } from './db'
import { foodPath } from './foods'
import { brandPath, productPath } from './products'
import { listPath } from './ranking'

// Data sitemaps, split by type and kept under 45,000 URLs per file (limit 50,000).
export const CHUNK = 45_000
const STATIC = ['/', '/foods', '/foods/group', '/foods/top10', '/products', '/products/brand', '/nutrients', '/nutrients/popular', '/hig', '/ranking', '/analysis', '/food-gallery', '/workout', '/qna', '/columns', '/health', '/body', '/life', '/symptoms', '/partnership', '/safety', '/sources']
const abs = (path: string) => `${SITE_URL}${path}`

export async function dataSitemapIndex() {
  const today = todayKst()
  const [foods, products] = await Promise.all([
    first<{ n: number }>('SELECT count(*) AS n FROM foods WHERE publish_at IS NULL OR publish_at <= ?', today),
    first<{ n: number }>("SELECT count(*) AS n FROM products WHERE is_material = 0 AND name NOT LIKE 'TEST%' AND (publish_at IS NULL OR publish_at <= ?)", today),
  ])
  const files = ['pages.xml', 'brands.xml']
  for (let i = 0; i < Math.ceil((foods?.n ?? 0) / CHUNK); i++) files.push(`foods-${i + 1}.xml`)
  for (let i = 0; i < Math.ceil((products?.n ?? 0) / CHUNK); i++) files.push(`products-${i + 1}.xml`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files.map((f) => `  <sitemap><loc>${abs(`/sitemaps/${f}`)}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`
}

export async function dataSitemapFile(file: string): Promise<string | null> {
  const today = todayKst()
  let entries: SitemapEntry[] = []
  const chunk = file.match(/^(foods|products)-(\d+)\.xml$/)
  if (file === 'pages.xml') {
    const lists = await all<{ list: string }>('SELECT DISTINCT list FROM rankings')
    entries = [
      ...STATIC.map((p) => ({ loc: abs(p) })),
      ...COMPARE.map((spec) => ({ loc: abs(comparePath(spec.slug)) })),
      ...(concernsJson as { slug: string }[]).map((c) => ({ loc: abs(`/hig/${c.slug}`) })),
      ...lists.map((l) => ({ loc: abs(listPath(l.list)) })),
      ...(exercisesJson as { items: { slug: string }[] }).items.map((e) => ({ loc: abs(`/workout/${e.slug}`) })),
    ]
  } else if (file === 'brands.xml') {
    const rows = await all<{ name: string }>('SELECT name FROM brands ORDER BY cnt DESC LIMIT ?', CHUNK)
    entries = rows.map((r) => ({ loc: abs(brandPath(r.name)) }))
  } else if (chunk) {
    const offset = (Number(chunk[2]) - 1) * CHUNK
    if (chunk[1] === 'foods') {
      const rows = await all<{ code: string; name: string; basedate: string | null }>('SELECT code, name, basedate FROM foods WHERE publish_at IS NULL OR publish_at <= ? ORDER BY code LIMIT ? OFFSET ?', today, CHUNK, offset)
      entries = rows.map((r) => ({ loc: abs(foodPath(r)), lastmod: /^\d{4}-\d{2}-\d{2}$/.test(r.basedate ?? '') ? (r.basedate as string) : undefined }))
    } else {
      const rows = await all<{ id: string; name: string }>("SELECT id, name FROM products WHERE is_material = 0 AND name NOT LIKE 'TEST%' AND (publish_at IS NULL OR publish_at <= ?) ORDER BY id LIMIT ? OFFSET ?", today, CHUNK, offset)
      entries = rows.map((r) => ({ loc: abs(productPath(r)) }))
    }
    if (!entries.length) return null
  } else return null
  return sitemapXml([...new Map(entries.map((entry) => [entry.loc, entry])).values()])
}
