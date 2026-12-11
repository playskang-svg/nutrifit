import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tabs, Tiles, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { NUTRIENT_GROUPS } from '@/collections/Nutrients'
import { all, first } from '@/lib/data/db'
import { deletedIngredients } from '@/lib/data/products'
import { fmt } from '@/lib/data/format'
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
  { value: 'etc', label: '그 외', tail: '영양성분' },
]

// Tile-only short labels (one line in the 120px label box).
const TILE_LABEL: Record<string, string> = { '비타민B 컴플렉스': '비타민B군' }

// Benchmark layout: 1320 hero → 4 tabs → 960x280 slot (filled with our public-data summary) → 5-column tiles → two 470 cards.
export default async function NutrientsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const requested = (await searchParams).tab
  const tab = TABS.find((t) => t.value === requested)?.value ?? 'all'
  const [nutrients, hf, notified, deleted] = await Promise.all([
    findDocs('nutrients'),
    first<{ n: number }>('SELECT count(*) AS n FROM hf_ingredients'),
    all<{ id: string; name: string }>("SELECT id, name FROM hf_ingredients WHERE kind IN ('notified_functional', 'notified_nutrient') ORDER BY nutrient_slug IS NOT NULL"),
    deletedIngredients(),
  ])
  const order = new Map(NUTRIENT_GROUPS.map((g, i) => [g.value, i]))
  const shown = nutrients
    .filter((item) => (tab === 'all' ? true : tab === 'etc' ? item.group !== 'vitamin' && item.group !== 'mineral' : item.group === tab))
    .sort((a, b) => (order.get(a.group ?? '') ?? 99) - (order.get(b.group ?? '') ?? 99))
  // 전체 탭: 성분 사전 뒤에 식약처 고시형 기능성 원료(사전에 없는 것, 삭제 원료 제외)를 이어 붙여 원료 검색으로 연결.
  const squash = (v: string) => v.replace(/[\s·･ㆍ・․()]/g, '')
  const known = nutrients.map((item) => squash(item.name))
  const gone = new Set(deleted.map((d) => d.id))
  const extra =
    tab === 'all'
      ? notified
          .filter((r) => !gone.has(r.id))
          .map((r) => ({ id: r.id, label: r.name.replace(/^[12]-\d+\s*/, '').trim() }))
          .filter((r) => r.label && !known.some((k) => k && (squash(r.label).startsWith(k) || k.startsWith(squash(r.label)))))
          .filter((r, i, list) => list.findIndex((x) => x.label === r.label) === i)
          .slice(0, Math.max(0, 104 - shown.length))
      : []
  return (
    <Wide active="/nutrients" banner={{ title: <>{nutrients.length}개 성분,<br /><em>내게 맞는 양</em>은?</>, text: '나이·성별을 넣으면 내 영양제 조합의 성분별 합계를 섭취기준과 비교해 드려요.', href: '/analysis', cta: '무료 조합 분석하기' }}>
      <JsonLd
        data={graph(
          collectionPage('영양소 사전', `${SITE_URL}/nutrients`, nutrients.map((item) => ({ name: item.name, url: `/nutrients/${item.slug}` }))),
          crumbs([{ name: '영양소 사전', path: '/nutrients' }]),
        )}
      />
      <Hero emoji="🧪" text="성분별 섭취기준·상한과 많이 든 음식을 정리했어요" title={`영양성분 ${nutrients.length}가지`} tone="yellow" />
      <Tabs
        active={tab === 'all' ? '/nutrients' : `/nutrients?tab=${tab}`}
        items={TABS.map((t) => ({ label: t.label, tail: t.tail, href: t.value === 'all' ? '/nutrients' : `/nutrients?tab=${t.value}` }))}
      />
      <section aria-label="성분 정보의 기준" className="d-fill">
        <p className="d-fill__title">성분 정보는 이 기준으로 정리해요</p>
        <ul className="d-fill__list">
          <li>
            <b>2025 한국인 영양소 섭취기준</b>
            <span>한국영양학회 · 권장·충분·상한섭취량</span>
          </li>
          <li>
            <b>기능성 원료 {fmt(hf?.n ?? 0, 0)}종</b>
            <span>식품의약품안전처 · 고시·개별인정 원료</span>
          </li>
          <li>
            <b>상한섭취량(UL)</b>
            <span>EFSA · NIH ODS 팩트시트 대조</span>
          </li>
        </ul>
        <Link className="d-fill__cta" href="/analysis">
          내 영양제 조합, 섭취기준과 비교하기 ›
        </Link>
      </section>
      <Tiles items={[...shown.map((item) => ({ href: `/nutrients/${item.slug}`, label: TILE_LABEL[item.name] ?? item.name })), ...extra.map((r) => ({ href: `/search?q=${encodeURIComponent(r.label)}`, label: r.label }))]} />
      <div className="d-pair">
        <SourceNote kind="nutrient" sources={[SOURCES.kdri, SOURCES.hfIngredients, SOURCES.efsa, SOURCES.nih]} />
        <Link className="d-pair__cta" href="/ranking">
          <b>공개 기준으로 <i>정렬한</i> 성분별 순위를 확인하세요</b>
          <span>기능성 원료 함량·신고일 같은 공개 기준으로 정렬한 목록이에요. 인기·판매량 순위가 아니에요.</span>
          <em>기준별 순위 보기 ›</em>
        </Link>
      </div>
    </Wide>
  )
}
