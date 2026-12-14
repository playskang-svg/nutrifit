import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { B_MEMBERS, bGroupIngredients } from '@/lib/data/bgroup'
import { comparePath } from '@/lib/data/compare'
import { fmt } from '@/lib/data/format'
import { kdriFor, nutrientRef } from '@/lib/data/refs'
import { SOURCES } from '@/lib/data/sources'

// 값이 숫자면 단위를 붙이고, 기준표에 "35/850"처럼 문자열로 실린 값은 그대로 옮깁니다.
const withUnit = (value: unknown, unit: string) => {
  if (value == null || value === '') return '—'
  if (typeof value === 'number') return `${fmt(value)}${unit}`
  if (Array.isArray(value)) return `${fmt(Math.max(...(value as number[])))}${unit}`
  return String(value)
}

const targetText = (kdri: ReturnType<typeof kdriFor>, unit: string) => {
  if (!kdri) return '—'
  if (kdri.RNI != null) return `권장 ${withUnit(kdri.RNI, unit)}`
  if (kdri.AI != null) return `충분 ${withUnit(kdri.AI, unit)}`
  return '—'
}

// /nutrients/vitamin-b-complex 에만 붙는 블록: 성분 8개의 2025 KDRIs와 식약처 고시 기능성을 한 화면에 모읍니다.
export async function BGroupBlock() {
  const ingredients = await bGroupIngredients()
  const rows = B_MEMBERS.map((member) => {
    const unit = nutrientRef(member.key)?.unit ?? ''
    const female = kdriFor(member.key, 'F', 35)
    const male = kdriFor(member.key, 'M', 35)
    return { member, unit, female, male, ingredient: ingredients.get(member.slug) ?? null }
  })
  return (
    <>
      <section className="d-card" id="b-group">
        <h2>비타민B군 성분별 하루 섭취기준</h2>
        <p className="d-sec__lead">
          비타민B군은 성분 8가지를 묶은 이름이라 권장량이 하나로 정해지지 않아요. 2025 한국인 영양소 섭취기준의 30~49세 성인 값을 성분별로 놓았으니, 제품 라벨의
          B1·B6 같은 개별 함량을 이 표와 비교하세요.
        </p>
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th scope="col">성분</th>
                <th className="num" scope="col">
                  남자
                </th>
                <th className="num" scope="col">
                  여자
                </th>
                <th className="num" scope="col">
                  상한섭취량
                </th>
                <th scope="col">식약처 고시 1일 섭취량</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.member.slug}>
                  <th scope="row">
                    <Link href={`/nutrients/${row.member.slug}`}>{row.member.label}</Link>
                  </th>
                  <td className="num">{targetText(row.male, row.unit)}</td>
                  <td className="num">{targetText(row.female, row.unit)}</td>
                  <td className="num">{withUnit(row.female?.UL ?? row.male?.UL, row.unit)}</td>
                  <td>{row.ingredient?.daily_intake ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="d-note">
          권장섭취량이 없고 충분섭취량만 있는 성분은 &lsquo;충분&rsquo;으로 적었습니다. 상한섭취량은 2025 기준표 표기를 그대로 옮겼고(나이아신처럼 두 값으로 실린 경우 35/850),
          정해지지 않은 성분은 —입니다.
        </p>
        <SourceNote kind="nutrient" sources={[SOURCES.kdri]} />
      </section>

      <section className="d-card" id="b-claims">
        <h2>식약처가 인정한 B 성분별 기능성</h2>
        <p className="d-sec__lead">고시형 원료로 인정된 문구만 옮겼습니다. 인정되지 않은 효능은 적지 않았고, 질병의 예방·치료를 뜻하지 않습니다.</p>
        <ul className="d-list">
          {rows
            .filter((row) => row.ingredient)
            .map((row) => (
              <li key={row.member.slug}>
                <div>
                  <b>{row.ingredient?.name}</b>
                  <span className="d-list__side">{row.ingredient?.kind ?? ''}</span>
                  <small>
                    {row.ingredient?.functionality}
                    {row.ingredient?.daily_intake ? ` · 1일 섭취량 ${row.ingredient.daily_intake}` : ''}
                    {row.ingredient?.caution ? ` · 주의: ${row.ingredient.caution}` : ''}
                  </small>
                </div>
              </li>
            ))}
        </ul>
        <SourceNote kind="supplement" sources={[SOURCES.hfIngredients]} />
      </section>

      <section className="d-card">
        <h2>성분별로 더 보기</h2>
        <ul className="d-chips">
          {B_MEMBERS.map((member) => (
            <li key={member.slug}>
              <Link href={`/nutrients/${member.slug}`}>{member.label}</Link>
            </li>
          ))}
          <li>
            <Link href={comparePath('vitamin-b-complex')}>B군 제품 3개 비교</Link>
          </li>
        </ul>
      </section>
    </>
  )
}
