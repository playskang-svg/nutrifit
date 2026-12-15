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
      </main>
    </Wide>
  )
}
