import Link from 'next/link'

import { Chips, EmptyData, SourceNote } from '@/components/data/Blocks'
import { Hero, Tiles, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { everydayFoods, foodGroups, foodPath, foodTitle, scale, searchFoods } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { SOURCES } from '@/lib/data/sources'
import { collectionPage, crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const term = q?.trim()
  return pageMeta({
    title: term ? `${term} 칼로리·영양성분 검색` : '음식 칼로리·영양성분 검색 (2만 2천 종)',
    description: term
      ? `${term} 1회 제공량 칼로리, 탄수화물·당류·단백질·지방·나트륨을 식약처 식품영양성분DB 기준으로 비교해요.`
      : '식약처 식품영양성분 데이터베이스의 음식·식재료 2만 2천여 종 칼로리와 영양성분을 1회 제공량·100g 기준으로 찾아보세요.',
    path: '/foods',
  })
}

export default async function FoodsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q, page } = await searchParams
  const term = q?.trim() ?? ''
  const pageNo = Math.max(1, Number(page) || 1)
  const [result, groups, everyday] = await Promise.all([term ? searchFoods(term, 40, (pageNo - 1) * 40) : null, foodGroups(), term ? [] : everydayFoods()])
  return (
    <Wide active="/foods" banner={{ title: <>먹은 음식,<br /><em>운동 몇 분이면</em> 될까?</>, text: '음식 칼로리를 걷기·달리기·자전거 시간으로 바꿔 보여드려요.', href: '/workout', cta: '운동 칼로리 계산하기' }}>
      <JsonLd data={graph(crumbs([{ name: '음식 검색', path: '/foods' }]), collectionPage('음식 영양성분 검색', `${SITE_URL}/foods`, (result?.rows ?? everyday).slice(0, 20).map((f) => ({ name: f.name, url: foodPath(f) }))))} />
      <Hero emoji="🍽" text="식약처 식품영양성분DB 음식·식재료 2만 2천여 종을 1회 제공량과 100g 기준으로 공개해요." title="음식 칼로리·영양성분" tone="yellow" />
      <form action="/foods" className="d-bigsearch" role="search">
        <label className="sr-only" htmlFor="food-q">
          음식 이름
        </label>
        <input defaultValue={term} id="food-q" name="q" placeholder="예: 김치찌개, 바나나, 서브웨이" type="search" />
        <button aria-label="검색" type="submit">
          <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24"><circle cx="11" cy="11" fill="none" r="7" stroke="#fff" strokeWidth="2.4" /><path d="M16.5 16.5L21 21" stroke="#fff" strokeLinecap="round" strokeWidth="2.4" /></svg>
        </button>
      </form>
      {result ? (
        <section className="d-card">
          <h2>
            <em>{term}</em> 검색 결과 {fmt(result.total, 0)}건
          </h2>
          {result.rows.length ? (
            <ul className="d-list">
              {result.rows.map((food) => (
                <li key={food.code}>
                  <Link href={foodPath(food)}>
                    <b>{foodTitle(food)}</b>
                    <span className="d-list__side">
                      <b>{fmt(scale(food, food.kcal, true), 0)}kcal</b> / {food.serving_amt ? `${fmt(food.serving_amt, 0)}${food.serving_unit ?? 'g'}` : '100g'}
                    </span>
                    <small>
                      {food.grp ?? '기타'} · 탄 {fmt(scale(food, food.carb, true))}g · 단 {fmt(scale(food, food.protein, true))}g · 지 {fmt(scale(food, food.fat, true))}g{food.sodium != null ? ` · 나트륨 ${fmt(scale(food, food.sodium, true), 0)}mg` : ''}
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="d-empty">검색 결과가 없어요. 띄어쓰기를 빼거나 더 짧은 이름으로 찾아보세요.</p>
          )}
          <div className="d-btns">
            {pageNo > 1 ? (
              <Link className="d-btn is-gray" href={`/foods?q=${encodeURIComponent(term)}&page=${pageNo - 1}`}>
                이전
              </Link>
            ) : null}
            {result.total > pageNo * 40 ? (
              <Link className="d-btn is-ghost" href={`/foods?q=${encodeURIComponent(term)}&page=${pageNo + 1}`}>
                다음 40개
              </Link>
            ) : null}
          </div>
        </section>
      ) : (
        <>
          <h2 className="d-h2">자주 찾는 음식</h2>
          {everyday.length ? <Tiles items={everyday.map((f) => ({ label: f.name, href: foodPath(f), sub: `${fmt(scale(f, f.kcal, true), 0)}kcal` }))} /> : <EmptyData what="음식" />}
        </>
      )}
      <h2 className="d-h2">분류별로 찾기</h2>
      {groups.length ? <Chips items={groups.map((g) => ({ label: `${g.grp} ${fmt(g.cnt, 0)}`, href: `/foods/group/${encodeURIComponent(g.grp)}` }))} /> : <EmptyData what="음식 분류" />}
      <SourceNote kind="food" sources={[SOURCES.foodDish, SOURCES.foodRaw, SOURCES.dv]} />
    </Wide>
  )
}
