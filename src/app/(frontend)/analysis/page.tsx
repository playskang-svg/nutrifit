import { Analysis } from '@/components/Analysis'
import { SourceNote } from '@/components/data/Blocks'
import { Hero } from '@/components/data/Wide'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: '영양제 조합 무료 분석 · 과다·부족·상호작용 확인',
  description: '먹고 있는 영양제를 담으면 성분별 하루 합계를 2025 한국인 영양소 섭취기준 권장량·상한과 비교하고, 복용약 상호작용과 섭취 시간을 알려드려요. 로그인 없이 무료.',
  path: '/analysis',
})

export default async function AnalysisPage({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  const { add } = await searchParams
  return (
    <div className="d-detail">
      <Hero emoji="🧪" text="8단계만 답하면 성분별 합계·부족/최적/주의 판정·복용약 상호작용·섭취 시간을 보여드려요. 계산은 내 브라우저에서 해요." title="영양제 조합 무료 분석" tone="violet" />
      <Analysis initialAdd={add} />
      <SourceNote kind="analysis" sources={[SOURCES.kdri, SOURCES.hfProducts, SOURCES.nih, SOURCES.pharm]} />
    </div>
  )
}
