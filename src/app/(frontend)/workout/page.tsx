import { SourceNote } from '@/components/data/Blocks'
import { WorkoutCalc } from '@/components/data/WorkoutCalc'
import { Hero, Tiles, Wide } from '@/components/data/Wide'
import { EXERCISE_CATEGORIES, EXERCISES } from '@/lib/data/met'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: '운동 칼로리 계산기 · 걷기, 달리기, 수영 소모 칼로리',
  description: '체중과 시간을 넣으면 운동 48종의 소모 칼로리를 MET(대사당량) 표준값으로 계산해요. 걷기·달리기·자전거·수영·근력운동.',
  path: '/workout',
})

export default function WorkoutPage() {
  return (
    <Wide active="/workout" banner={{ title: <>먹은 만큼<br /><em>움직였을까?</em></>, text: '음식 상세 화면에서 같은 칼로리 운동 시간을 바로 볼 수 있어요.', href: '/foods', cta: '음식 칼로리 찾기' }}>
      <Hero emoji="🏃" text="MET × 3.5 × 체중(kg) × 시간(분) ÷ 200. 국제 표준 MET 값으로 계산한 추정치예요." title="운동 칼로리 계산" tone="violet" />
      <section className="d-card">
        <h2>바로 계산하기</h2>
        <WorkoutCalc items={EXERCISES} />
      </section>
      {EXERCISE_CATEGORIES.map((cat) => {
        const items = EXERCISES.filter((e) => e.category === cat)
        if (!items.length) return null
        return (
          <section key={cat} style={{ marginBottom: 32 }}>
            <h2 className="d-h2">{cat}</h2>
            <Tiles items={items.map((e) => ({ label: e.name, href: `/workout/${e.slug}`, sub: `MET ${e.met.moderate}` }))} />
          </section>
        )
      })}
      <SourceNote kind="exercise" sources={[SOURCES.met, SOURCES.kspo]} />
    </Wide>
  )
}
