import { Chips, EmptyData, SourceNote } from '@/components/data/Blocks'
import { Hero, Wide } from '@/components/data/Wide'
import { foodGroups } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ title: '음식 분류별 칼로리 목록', description: '밥류, 면류, 찌개, 과일, 음료까지 식약처 식품영양성분DB 음식 분류별 칼로리와 영양성분 목록.', path: '/foods/group' })

export default async function FoodGroupsPage() {
  const groups = await foodGroups()
  return (
    <Wide active="/foods/group">
      <Hero emoji="🗂" text="식품영양성분DB의 대표 분류 그대로 나눴어요." title="음식 분류별 보기" tone="gray" />
      {groups.length ? <Chips items={groups.map((g) => ({ label: `${g.grp} ${fmt(g.cnt, 0)}`, href: `/foods/group/${encodeURIComponent(g.grp)}` }))} /> : <EmptyData what="음식 분류" />}
      <SourceNote kind="food" sources={[SOURCES.foodDish, SOURCES.foodRaw]} />
    </Wide>
  )
}
