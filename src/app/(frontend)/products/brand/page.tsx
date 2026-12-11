import { EmptyData, SourceNote } from '@/components/data/Blocks'
import { Hero, Tiles, Wide } from '@/components/data/Wide'
import { fmt } from '@/lib/data/format'
import { brandPath, topBrands } from '@/lib/data/products'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ title: '영양제 브랜드별 제품 목록', description: '건강기능식품 제조·수입 회사별로 식약처에 신고된 제품과 기능성을 모아 봤어요.', path: '/products/brand' })

export default async function BrandsPage() {
  const brands = await topBrands(200)
  return (
    <Wide active="/products/brand">
      <Hero emoji="🏷" text="식약처 신고 제품 수가 많은 순서예요. 회사 이름을 누르면 그 회사의 신고 제품을 볼 수 있어요." title="브랜드별 영양제" tone="gray" />
      {brands.length ? <Tiles items={brands.map((b) => ({ label: b.name, href: brandPath(b.name), sub: `${fmt(b.cnt, 0)}개 제품` }))} /> : <EmptyData what="브랜드" />}
      <SourceNote kind="supplement" sources={[SOURCES.hfProducts]} />
    </Wide>
  )
}
