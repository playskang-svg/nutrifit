import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tabs, Tiles, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { NUTRIENT_GROUPS } from '@/collections/Nutrients'
import { SOURCES } from '@/lib/data/sources'
import { collectionPage, crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { findDocs } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: '영양소 사전 · 성분별 섭취기준·상한·많은 음식',
  description: '비타민, 미네랄, 오메가3, 유산균까지 성분별 2025 섭취기준과 상한, 많이 든 음식, 식약처 기능성 원료와 제품 순위를 정리했어요.',
  path: '/nutrients',
})

const TABS = [
  { value: 'all', label: '전체 성분' },
  { value: 'vitamin', label: '비타민' },
  { value: 'mineral', label: '미네랄' },
  { value: 'etc', label: '그 외 영양성분' },
]

export default async function NutrientsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const requested = (await searchParams).tab
  const tab = TABS.find((t) => t.value === requested)?.value ?? 'all'
  const nutrients = await findDocs('nutrients')
  const shown = nutrients.filter((item) => (tab === 'all' ? true : tab === 'etc' ? item.group !== 'vitamin' && item.group !== 'mineral' : item.group === tab))
  const groups = tab === 'all' ? NUTRIENT_GROUPS : NUTRIENT_GROUPS.filter((g) => shown.some((item) => item.group === g.value))
  return (
    <Wide active="/nutrients" banner={{ title: <>{nutrients.length}개 성분,<br /><em>내게 맞는 양</em>은?</>, text: '나이·성별을 넣으면 내 영양제 조합의 성분별 합계를 섭취기준과 비교해 드려요.', href: '/analysis', cta: '무료 조합 분석하기' }}>
      <JsonLd
        data={graph(
          collectionPage('영양소 사전', `${SITE_URL}/nutrients`, nutrients.map((item) => ({ name: item.name, url: `/nutrients/${item.slug}` }))),
          crumbs([{ name: '영양소 사전', path: '/nutrients' }]),
        )}
      />
      <Hero emoji="🧪" text="성분마다 2025 섭취기준·상한, 많이 든 음식, 식약처 기능성 원료와 제품 순위를 한 곳에 모았어요." title={`영양성분 ${nutrients.length}가지`} tone="yellow" />
      <Tabs active={tab === 'all' ? '/nutrients' : `/nutrients?tab=${tab}`} items={TABS.map((t) => ({ label: t.label, href: t.value === 'all' ? '/nutrients' : `/nutrients?tab=${t.value}` }))} />
      {groups.map((group) => {
        const items = shown.filter((item) => item.group === group.value)
        if (!items.length) return null
        return (
          <section key={group.value} style={{ marginBottom: 40 }}>
            <h2 className="d-h2">{group.label}</h2>
            <Tiles items={items.map((item) => ({ href: `/nutrients/${item.slug}`, label: item.name }))} />
          </section>
        )
      })}
      <SourceNote kind="nutrient" sources={[SOURCES.kdri, SOURCES.hfIngredients, SOURCES.efsa, SOURCES.nih]} />
    </Wide>
  )
}