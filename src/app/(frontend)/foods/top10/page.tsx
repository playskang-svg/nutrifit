import Link from 'next/link'

import { Tiles, Wide } from '@/components/data/Wide'
import { everydayFoods, foodPath, scale } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: '자주 먹는 인기 음식 Top10 · 칼로리 한눈에',
  description: '일상에서 자주 먹는 음식 10가지의 칼로리와 영양성분을 식약처 식품영양성분DB 기준으로 정리했어요.',
  path: '/foods/top10',
})

export default async function FoodTop10Page() {
  const foods = (await everydayFoods()).slice(0, 10)
  return (
    <Wide active="/foods">
      <main className="h-shop">
        <h1>자주 먹는 인기 음식 Top10</h1>
        <p>일상에서 자주 찾는 음식부터 칼로리를 확인해 보세요. 카드를 누르면 영양성분 상세로 이동해요.</p>
        <Tiles items={foods.map((f, i) => ({ label: `${i + 1}. ${f.name}`, href: foodPath(f), sub: `${fmt(scale(f, f.kcal, true), 0)}kcal` }))} />
        <section aria-label="음식별 혈당 부담" style={{ marginTop: 32 }}>
          <h2>인기 음식, 혈당 부담은 어떨까?</h2>
          <p>식후 혈당 반응은 사람마다 달라요. 뉴트리핏은 혈당지수(GI)와 1회 분량 혈당부하(GL), 탄수화물·당류 구성으로 추정한 부담을 음식별로 보여드려요. 실제 측정값이 아니며, 출처는 식약처 식품영양성분DB와 공개 GI 자료예요.</p>
          <Link href="/food-gallery">음식별 혈당 부담 갤러리 보기 ›</Link>
        </section>
      </main>
    </Wide>
  )
}
