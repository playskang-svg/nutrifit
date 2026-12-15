import Link from 'next/link'

import { AffiliateCards } from '@/components/data/Blocks'
import { cardsFor } from '@/lib/data/affiliate'
import { findDocs } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({
  title: '인기 영양 성분 100 · 성분별 대표 제품',
  description: '많이 찾는 영양 성분 100가지를 성분 카드로 정리했어요. 성분 상세에서 섭취기준·상한을 확인하고 대표 제품 할인 가격까지 비교하세요.',
  path: '/nutrients/popular',
})

const GROUPS = [
  { value: 'all', label: '전체' },
  { value: 'vitamin', label: '비타민' },
  { value: 'mineral', label: '미네랄' },
  { value: 'etc', label: '그 외' },
]

export default async function PopularNutrientsPage({ searchParams }: { searchParams: Promise<{ q?: string; group?: string }> }) {
  const { q = '', group = 'all' } = await searchParams
  const nutrients = await findDocs('nutrients')
  const ranked = nutrients
    .map((item) => ({ item, cards: cardsFor([item.slug], 4) }))
    .sort((a, b) => b.cards.length - a.cards.length)
    .slice(0, 100)
  const shown = ranked.filter(({ item }) =>
    (group === 'all' || (group === 'etc' ? item.group !== 'vitamin' && item.group !== 'mineral' : item.group === group)) &&
    (!q.trim() || item.name.includes(q.trim())),
  )
  return (
    <main className="h-shop">
      <h1>인기 영양 성분 100</h1>
      <p>많이 찾는 성분부터 카드로 정리했어요. 카드를 누르면 섭취기준·상한·많은 음식까지 확인할 수 있어요.</p>
      <form action="/nutrients/popular" className="d-bigsearch" role="search">
        <label className="sr-only" htmlFor="pop-q">성분 이름 검색</label>
        <input defaultValue={q} id="pop-q" name="q" placeholder="성분 이름 검색 (예: 오메가3, 마그네슘)" type="search" />
        <button type="submit">검색</button>
      </form>
      <nav aria-label="성분 분류" className="h-shop__chips">
        {GROUPS.map((g) => (
          <Link href={g.value === 'all' ? '/nutrients/popular' : `/nutrients/popular?group=${g.value}`} key={g.value}>
            {g.label}
          </Link>
        ))}
      </nav>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 12, marginTop: 20 }}>
        {shown.map(({ item, cards }, index) => (
          <Link href={`/nutrients/${item.slug}`} key={item.slug} style={{ border: '1px solid #e5e7eb', borderRadius: 14, padding: 16, textDecoration: 'none', color: 'inherit', background: '#fff' }}>
            <small>{index + 1}위</small>
            <strong style={{ display: 'block', fontSize: 18, margin: '6px 0' }}>{item.name}</strong>
            <span>{cards.length ? `대표 제품 ${cards.length}개` : '성분 정보 보기'}</span>
          </Link>
        ))}
      </div>
      {shown.slice(0, 3).map(({ item, cards }) =>
        cards.length ? <AffiliateCards cards={cards} key={item.slug} pageType="popular-nutrient" title={`${item.name} 대표 제품`} /> : null,
      )}
    </main>
  )
}
