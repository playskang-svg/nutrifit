import { RankingView } from '@/components/data/RankingView'
import { rankingList } from '@/lib/data/products'
import { year } from '@/lib/data/format'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: `${year()} 영양제 기준별 정렬 · 기능성 원료 수·함량·위해 이력`,
  description: '광고·인기·판매·후기 순위가 아닙니다. 식약처 신고 기능성 원료 수·1일 함량 표기·섭취기준 충족·위해 이력 없음·신고일로 정렬한 목록이며 기준을 모두 공개합니다.',
  path: '/ranking',
})

export default async function RankingPage() {
  const items = await rankingList('all', 50)
  return <RankingView activeTab="/ranking" items={items} list="all" subLists={[]} />
}
