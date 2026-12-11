import { RankingView } from '@/components/data/RankingView'
import { rankingList } from '@/lib/data/products'
import { year } from '@/lib/data/format'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: `${year()} 영양제 순위 · 식약처 신고 정보로 매긴 객관 지표 랭킹`,
  description: '광고·인기 순위가 아닌, 기능성 인정 원료 수·1일 함량 표기·섭취기준 충족·위해 이력 없음으로 매긴 영양제 랭킹. 선정 기준을 모두 공개합니다.',
  path: '/ranking',
})

export default async function RankingPage() {
  const items = await rankingList('all', 50)
  return <RankingView activeTab="/ranking" items={items} list="all" subLists={[]} />
}
