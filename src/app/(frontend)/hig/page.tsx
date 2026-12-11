import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tiles, Wide } from '@/components/data/Wide'
import concernsJson from '@/data/concerns.json'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: '건강고민별 영양제·성분 찾기',
  description: '눈 건강, 간 건강, 장 건강, 혈압·혈당까지 고민별로 식약처가 기능성을 인정한 성분과 제품, 음식, 칼럼을 이어서 보여줘요.',
  path: '/hig',
})

type Concern = { slug: string; name: string; emoji: string; summary: string; group: string }
const CONCERNS = concernsJson as Concern[]

export default function HigHome() {
  const groups = [...new Set(CONCERNS.map((c) => c.group))]
  return (
    <Wide active="/hig">
      <Hero emoji="🩺" text="고민을 고르면 식약처 기능성 원료 → 제품 → 음식 → 칼럼 순으로 이어서 보여드려요." title="건강고민별로 찾기" tone="violet" />
      {groups.map((g) => (
        <section key={g} style={{ marginBottom: 36 }}>
          <h2 className="d-h2">{g}</h2>
          <Tiles items={CONCERNS.filter((c) => c.group === g).map((c) => ({ label: c.name, href: `/hig/${c.slug}`, emoji: c.emoji, sub: c.summary }))} />
        </section>
      ))}
      <SourceNote kind="supplement" sources={[SOURCES.hfIngredients, SOURCES.hfProducts]} />
    </Wide>
  )
}
