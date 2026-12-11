import Link from 'next/link'
import { notFound } from 'next/navigation'

import { DataHead, SourceNote } from '@/components/data/Blocks'
import { Wide } from '@/components/data/Wide'
import { foodPath, foodsInGroup, foodTitle, scale } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ grp: string }> }) {
  const grp = decodeURIComponent((await params).grp)
  return pageMeta({
    title: `${grp} 칼로리·영양성분 목록`,
    description: `${grp} 분류 음식의 1회 제공량 칼로리와 탄수화물·단백질·지방을 식약처 식품영양성분DB 기준으로 모았어요.`,
    path: `/foods/group/${encodeURIComponent(grp)}`,
  })
}

export default async function FoodGroupPage({ params, searchParams }: { params: Promise<{ grp: string }>; searchParams: Promise<{ page?: string }> }) {
  const grp = decodeURIComponent((await params).grp)
  const pageNo = Math.max(1, Number((await searchParams).page) || 1)
  const { rows, total } = await foodsInGroup(grp, 60, (pageNo - 1) * 60)
  if (!rows.length && pageNo === 1) notFound()
  const path = `/foods/group/${encodeURIComponent(grp)}`
  return (
    <Wide active="/foods/group">
      <DataHead lede={`${fmt(total, 0)}개 음식 · 1회 제공량 기준`} title={`${grp} 칼로리·영양성분`} trail={[{ name: '음식 검색', path: '/foods' }, { name: grp, path }]} />
      <section className="d-card">
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>음식</th>
                <th className="num">제공량</th>
                <th className="num">열량</th>
                <th className="num">탄수화물</th>
                <th className="num">단백질</th>
                <th className="num">지방</th>
                <th className="num">나트륨</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.code}>
                  <td>
                    <Link href={foodPath(f)}>{foodTitle(f)}</Link>
                  </td>
                  <td className="num">{f.serving_amt ? `${fmt(f.serving_amt, 0)}${f.serving_unit ?? 'g'}` : '100g'}</td>
                  <td className="num">{fmt(scale(f, f.kcal, true), 0)}kcal</td>
                  <td className="num">{fmt(scale(f, f.carb, true))}g</td>
                  <td className="num">{fmt(scale(f, f.protein, true))}g</td>
                  <td className="num">{fmt(scale(f, f.fat, true))}g</td>
                  <td className="num">{f.sodium == null ? '-' : `${fmt(scale(f, f.sodium, true), 0)}mg`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="d-btns">
          {pageNo > 1 ? (
            <Link className="d-btn is-gray" href={`${path}?page=${pageNo - 1}`}>
              이전
            </Link>
          ) : null}
          {total > pageNo * 60 ? (
            <Link className="d-btn is-ghost" href={`${path}?page=${pageNo + 1}`}>
              다음 60개
            </Link>
          ) : null}
        </div>
        <SourceNote kind="food" sources={[SOURCES.foodDish, SOURCES.foodRaw]} />
      </section>
    </Wide>
  )
}
