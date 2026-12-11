import { notFound } from 'next/navigation'

import { DataHead, SourceNote } from '@/components/data/Blocks'
import { WorkoutCalc } from '@/components/data/WorkoutCalc'
import { Wide } from '@/components/data/Wide'
import { fmt } from '@/lib/data/format'
import { EXERCISES, getExercise, kcalBurned } from '@/lib/data/met'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const e = getExercise((await params).slug)
  if (!e) return pageMeta({ title: '운동 칼로리', description: '', path: '/workout' })
  return pageMeta({
    title: `${e.name} 칼로리 소모량 · 30분, 1시간 체중별 표`,
    description: `${e.name} 30분·1시간 소모 칼로리를 체중 50~80kg, 강도별(MET ${e.met.light}~${e.met.vigorous})로 계산했어요.`,
    path: `/workout/${e.slug}`,
  })
}

export default async function WorkoutDetail({ params }: Props) {
  const e = getExercise((await params).slug)
  if (!e) notFound()
  const weights = [50, 60, 70, 80]
  return (
    <Wide active="/workout">
      <DataHead
        lede={e.note}
        thumb={{ kind: 'exercise', title: `${e.name} 칼로리`, subtitle: '체중 60kg · 30분 기준', emoji: '🏃', stats: [{ label: '가볍게', value: `${fmt(kcalBurned(e.met.light, 60, 30), 0)}kcal` }, { label: '보통', value: `${fmt(kcalBurned(e.met.moderate, 60, 30), 0)}kcal` }, { label: '힘차게', value: `${fmt(kcalBurned(e.met.vigorous, 60, 30), 0)}kcal` }] }}
        title={`${e.name} 소모 칼로리`}
        trail={[{ name: '운동 칼로리', path: '/workout' }, { name: e.name, path: `/workout/${e.slug}` }]}
      />
      <section className="d-card">
        <h2>체중·강도별 30분 / 60분</h2>
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>체중</th>
                <th className="num">가볍게 30분</th>
                <th className="num">보통 30분</th>
                <th className="num">힘차게 30분</th>
                <th className="num">보통 60분</th>
              </tr>
            </thead>
            <tbody>
              {weights.map((kg) => (
                <tr key={kg}>
                  <th scope="row">{kg}kg</th>
                  <td className="num">{fmt(kcalBurned(e.met.light, kg, 30), 0)}kcal</td>
                  <td className="num">{fmt(kcalBurned(e.met.moderate, kg, 30), 0)}kcal</td>
                  <td className="num">{fmt(kcalBurned(e.met.vigorous, kg, 30), 0)}kcal</td>
                  <td className="num">{fmt(kcalBurned(e.met.moderate, kg, 60), 0)}kcal</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="d-card">
        <h2>내 체중으로 계산</h2>
        <WorkoutCalc initial={e.slug} items={EXERCISES} />
      </section>
      {e.videos?.length ? (
        <section className="d-card">
          <h2>동작 영상 (국민체력100)</h2>
          <ul className="d-list">
            {e.videos.slice(0, 6).map((v) => (
              <li key={v.url}>
                <a href={v.url.replace(/^http:/, 'https:')} rel="noopener" target="_blank">
                  <b>{v.title}</b>
                  <span className="d-list__side">{v.sec}초</span>
                  <small>{v.age} · 국민체육진흥공단 국민체력100 영상(새 창)</small>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <SourceNote kind="exercise" sources={[SOURCES.met, SOURCES.kspo]} />
    </Wide>
  )
}
