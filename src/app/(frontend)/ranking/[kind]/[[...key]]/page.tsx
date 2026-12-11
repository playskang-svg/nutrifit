import { notFound, redirect } from 'next/navigation'

import { RankingView } from '@/components/data/RankingView'
import { all } from '@/lib/data/db'
import { year } from '@/lib/data/format'
import { rankingList } from '@/lib/data/products'
import { listLabel, listPath, RANK_TABS } from '@/lib/data/ranking'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ kind: string; key?: string[] }> }

export async function generateMetadata({ params }: Props) {
  const { kind, key } = await params
  const list = key?.[0] ? `${kind}:${decodeURIComponent(key[0])}` : kind
  const label = listLabel(list)
  return pageMeta({
    title: `${year()} ${label} 영양제 기준별 정렬 · 원료 수·함량·위해 이력`,
    description: `${label} 영양제를 식약처 신고 기능성 원료 수·1일 함량·섭취기준 충족·위해 이력·신고일로 정렬했어요. 인기·판매·후기 순위가 아니며 기준을 공개합니다.`,
    path: key?.[0] ? listPath(list) : `/ranking/${kind}`,
  })
}

export default async function RankingKindPage({ params }: Props) {
  const { kind, key } = await params
  if (!RANK_TABS.some((t) => t.kind === kind) || kind === 'all') notFound()
  const lists = (await all<{ list: string }>('SELECT DISTINCT list FROM rankings WHERE list LIKE ? ORDER BY list', `${kind}:%`)).map((r) => r.list)
  const sub = key?.[0]
  if (!sub) {
    if (!lists.length) notFound()
    redirect(listPath(lists[0]))
  }
  const list = `${kind}:${decodeURIComponent(sub)}`
  const items = await rankingList(list, 30)
  if (!items.length) notFound()
  return <RankingView activeTab={`/ranking/${kind}`} items={items} list={list} subLists={lists} />
}
