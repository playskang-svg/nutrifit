import { dataSitemapFile, dataSitemapIndex } from '@/lib/data/sitemap-data'

export const dynamic = 'force-dynamic'

// /sitemaps/index.xml (index) · /sitemaps/pages.xml · brands.xml · foods-N.xml · products-N.xml
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const xml = file === 'index.xml' ? await dataSitemapIndex() : await dataSitemapFile(file)
  if (!xml) return new Response('Not found', { status: 404 })
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } })
}
