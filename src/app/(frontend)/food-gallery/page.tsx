import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { Hero, Wide } from '@/components/data/Wide'
import { foodPath, foodTitle, scale, searchFoods } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { estimateGlycemic, GI_LIST } from '@/lib/data/glycemic'
import { GI_REF, SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: '혈당 부담 갤러리 · 음식 혈당지수(GI)·혈당부하(GL)',
  description: '쌀밥, 떡, 빵, 과일까지 국립농업과학원 측정 혈당지수(GI)와 1회 분량 혈당부하(GL), 탄수화물 구성으로 추정한 음식별 혈당 부담을 비교해요.',
  path: '/food-gallery',
})

const TONE = { 저: 'is-ok', 중: 'is-warn', 고: 'is-bad' } as Record<string, string>

export default async function FoodGalleryPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const term = (await searchParams).q?.trim() ?? ''
  const found = term ? (await searchFoods(term, 20)).rows : []
  return (
    <Wide active="/food-gallery" banner={{ title: <>혈당이 걱정되면<br /><em>먹는 순서</em>부터</>, text: '채소·단백질을 먼저, 탄수화물을 나중에 먹는 것만으로도 혈당 상승 속도를 늦출 수 있어요.', href: '/hig/blood-sugar', cta: '혈당 관리 성분 보기' }}>
      <Hero emoji="🩸" text="측정값이 있는 음식은 국립농업과학원 GI, 없는 음식은 탄수화물 구성으로 추정해요. 모든 값은 '추정'이에요." title="혈당 부담 갤러리" tone="violet" />
      <form action="/food-gallery" className="d-bigsearch" role="search">
        <label className="sr-only" htmlFor="gi-q">
          음식 이름
        </label>
        <input defaultValue={term} id="gi-q" name="q" placeholder="혈당이 궁금한 음식 (예: 떡볶이, 고구마)" type="search" />
        <button aria-label="검색" type="submit">
          <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24"><circle cx="11" cy="11" fill="none" r="7" stroke="#fff" strokeWidth="2.4" /><path d="M16.5 16.5L21 21" stroke="#fff" strokeLinecap="round" strokeWidth="2.4" /></svg>
        </button>
      </form>
      {term ? (
        <section className="d-card">
          <h2>
            <em>{term}</em> 혈당 부담 추정
          </h2>
          <ul className="d-list">
            {found.map((f) => {
              const g = estimateGlycemic(f.name, scale(f, f.carb, true), scale(f, f.fiber, true), scale(f, f.sugar, true))
              return (
                <li key={f.code}>
                  <Link href={foodPath(f)}>
                    <b>{foodTitle(f)}</b>
                    <span className="d-list__side">{g?.label ?? '탄수화물 정보 없음'}</span>
                    <small>{g?.basis ?? ''}</small>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
      <section className="d-card">
        <h2>측정된 혈당지수(GI) {GI_LIST.length}가지</h2>
        <p className="d-sec__lead">포도당 기준 GI, 1회 분량 혈당부하(GL). GI 55 이하 저, 56~69 중, 70 이상 고 / GL 10 이하 저, 11~19 중, 20 이상 고.</p>
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>음식</th>
                <th>분류</th>
                <th className="num">GI</th>
                <th className="num">1회 분량</th>
                <th className="num">GL</th>
                <th>판정</th>
              </tr>
            </thead>
            <tbody>
              {[...GI_LIST].sort((a, b) => (b.gl ?? 0) - (a.gl ?? 0)).map((g) => (
                <tr key={g.name}>
                  <th scope="row">
                    <Link href={`/food-gallery?q=${encodeURIComponent(g.name)}`}>{g.name}</Link>
                  </th>
                  <td>{g.group}</td>
                  <td className="num">{fmt(g.gi, 1)}</td>
                  <td className="num">{g.servingG ? `${fmt(g.servingG, 0)}g` : '-'}</td>
                  <td className="num">{fmt(g.gl, 1)}</td>
                  <td>
                    <ul className="d-badges" style={{ margin: 0 }}>
                      <li className={TONE[g.giClass ?? ''] ?? 'is-gray'}>GI {g.giClass}</li>
                      <li className={TONE[g.glClass ?? ''] ?? 'is-gray'}>GL {g.glClass}</li>
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SourceNote kind="glucose" sources={[GI_REF, SOURCES.foodDish]} />
      </section>
    </Wide>
  )
}
