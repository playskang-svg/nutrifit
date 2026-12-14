import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AffiliateCards, DataHead, SourceNote } from '@/components/data/Blocks'
import { RankBars } from '@/components/data/Charts'
import { Wide } from '@/components/data/Wide'
import concernsJson from '@/data/concerns.json'
import { comparePath, compareSpec } from '@/lib/data/compare'
import { foodTop } from '@/lib/data/foods'
import { year } from '@/lib/data/format'
import { extraPhrase } from '@/lib/data/keywords'
import { deletedMatching, ingredientsMatching, productPath, rankingList, withdrawnNotice } from '@/lib/data/products'
import { dictBySlug, FOOD_FIELDS } from '@/lib/data/refs'
import { SOURCES } from '@/lib/data/sources'
import { faqPage } from '@/lib/jsonld'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Concern = { slug: string; name: string; emoji: string; summary: string; match: string[]; nutrients: string[]; keys: string[]; hub: string | null; group: string }
const CONCERNS = concernsJson as Concern[]

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = CONCERNS.find((x) => x.slug === slug)
  if (!c) return pageMeta({ title: '건강고민', description: '', path: '/hig' })
  const extra = extraPhrase('D', c.name.replace(/\s/g, ''), c.name)
  return pageMeta({
    title: `${c.name}에 좋은 영양제·성분 ${year()} (식약처 기능성 기준)${extra ? ` · ${extra}` : ''}`,
    description: `${c.name} 관련 식약처 인정 기능성 원료, 원료가 들어간 제품 순위, 많이 든 음식, 함께 볼 칼럼을 공개 기준으로 정리했어요.`,
    path: `/hig/${c.slug}`,
  })
}

export default async function HigDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = CONCERNS.find((x) => x.slug === slug)
  if (!c) notFound()
  const [ingredients, removed, ranks, foods] = await Promise.all([ingredientsMatching(c.match, 12), deletedMatching(c.match), rankingList(`concern:${c.slug}`, 10), c.keys[0] ? foodTop(c.keys[0], 10) : []])
  const field = FOOD_FIELDS.find((f) => f.key === c.keys[0])
  const nutrientNames = c.nutrients.map((s) => dictBySlug(s)?.name ?? s)
  // 제품 비교 화면이 있는 성분만 링크합니다(고민 → 성분 → 제품 3개 비교).
  const comparable = c.nutrients.filter((slug) => compareSpec(slug))
  const faq = [
    {
      q: `${c.name}에 좋은 성분은 무엇인가요?`,
      a: `${c.name} 관련 대표 성분은 ${nutrientNames.join(', ')}입니다. 식약처 기능성 인정 여부는 원료마다 다르므로, 아래 기능성 원료 목록에서 인정 문구를 함께 확인하세요.`,
    },
    {
      q: `${c.name} 영양제는 어떻게 고르나요?`,
      a: `성분 함량이 1일 섭취량 기준에 맞는지, 식약처 기능성 문구가 표시된 제품인지 먼저 확인하세요. 이 페이지 상단 제품 카드와 객관 지표 상위 제품 목록에서 가격과 성분을 비교할 수 있습니다.`,
    },
    {
      q: `${c.name}에 좋은 음식도 있나요?`,
      a: field
        ? `네. ${field.label}이(가) 많은 음식을 아래에 100g 기준으로 정리했습니다. 영양제와 함께 식단으로 보완하면 좋습니다.`
        : `네. 관련 성분이 든 음식을 함께 챙기면 좋습니다. 성분별 음식 정보는 각 성분 페이지에서 확인할 수 있습니다.`,
    },
  ]
  return (
    <Wide active="/hig" banner={{ title: <>{c.name},<br /><em>내 영양제로 충분할까?</em></>, href: '/analysis', cta: '무료 조합 분석하기' }}>
      <DataHead ld={[faqPage(faq)]} lede={c.summary} thumb={{ kind: 'concern', title: c.name, subtitle: c.summary, emoji: c.emoji }} title={`${c.emoji} ${c.name}`} trail={[{ name: '건강고민', path: '/hig' }, { name: c.name, path: `/hig/${c.slug}` }]} />
      <section className="d-card">
        <AffiliateCards keys={c.nutrients} pageType="concern" title={`${c.name} 성분이 들어간 쿠팡 제품`} />
      </section>
      <section className="d-card">
        <div className="d-sec">
          <h2>핵심 요약</h2>
          <p>
            <b>{c.name}</b> 관련 대표 성분은 {nutrientNames.join(', ')}입니다. 식약처가 인정한 기능성 원료 {ingredients.length}종과 객관 지표 상위 제품을 공개 데이터 기준으로 정리했습니다. 제품은 이 페이지 상단 카드에서 가격까지 바로 비교할 수 있습니다.
          </p>
        </div>
      </section>
      <section className="d-card">
        <div className="d-sec">
          <h2>{c.name}에 좋은 성분은 무엇인가요?</h2>
          <ul className="d-chips">
            {c.nutrients.map((s) => (
              <li key={s}>
                <Link href={`/nutrients/${s}`}>{dictBySlug(s)?.name ?? s}</Link>
              </li>
            ))}
          </ul>
          {comparable.length ? (
            <p style={{ marginTop: 12 }}>
              <small>제품을 같은 기준으로 나란히: </small>
              {comparable.map((s, index) => (
                <span key={s}>
                  {index ? ' · ' : ''}
                  <Link href={comparePath(s)}>{dictBySlug(s)?.name ?? s} 비교</Link>
                </span>
              ))}
            </p>
          ) : null}
        </div>
        <div className="d-sec">
          <h2>식약처가 인정한 {c.name} 기능성 원료는?</h2>
          {removed.map((r) => {
            const t = withdrawnNotice({ code: r.code ?? '', name: r.name, notice: r.notice, date: r.notice_date, effective: r.effective, match: r.match ?? '' })
            return (
              <p className="d-note is-withdrawn" key={r.id} role="note">
                <b>{t.title}</b> · {t.detail} 아래 목록에서 뺐어요.
              </p>
            )
          })}
          {ingredients.length ? (
            <ul className="d-list">
              {ingredients.map((i) => (
                <li key={i.id}>
                  <div>
                    <b>{i.name}</b>
                    <span className="d-list__side">{i.kind ?? ''}</span>
                    <small>
                      {i.functionality}
                      {i.daily_intake ? ` · 1일 섭취량 ${i.daily_intake}` : ''}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="d-note">이 고민과 문구가 일치하는 기능성 원료를 찾지 못했어요.</p>
          )}
        </div>
        <div className="d-sec">
          <h2>
            {c.name} 제품, 객관 지표 상위 제품은? <Link href={`/ranking/concern/${c.slug}`} style={{ fontSize: 15, fontWeight: 500 }}>전체 순위 ›</Link>
          </h2>
          {ranks.length ? (
            <ol className="d-list">
              {ranks.map((r) => (
                <li key={r.id}>
                  <Link href={productPath(r)}>
                    <b>
                      {r.rank}. {r.name}
                    </b>
                    <span className="d-list__side">{r.company}</span>
                    <small>{r.reason}</small>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="d-note">순위를 매길 제품이 아직 없어요.</p>
          )}
        </div>
        {foods.length && field ? (
          <div className="d-sec">
            <h2>{field.label}이(가) 많은 음식 (100g 기준)</h2>
            <RankBars items={foods.map((f) => ({ label: f.name, value: f.per100, href: `/foods/${encodeURIComponent(f.code)}/${encodeURIComponent(f.name.replace(/[\s/]+/g, '-'))}` }))} unit={field.unit} />
          </div>
        ) : null}
        {c.hub ? (
          <div className="d-sec">
            <h2>더 읽어보기</h2>
            <Link className="d-pill" href={c.hub}>
              {c.name} 건강 정보 모음 →
            </Link>
          </div>
        ) : null}
        <div className="d-sec">
          <h2>자주 묻는 질문</h2>
          {faq.map((item) => (
            <div key={item.q}>
              <p><b>Q. {item.q}</b></p>
              <p>A. {item.a}</p>
            </div>
          ))}
        </div>
        <SourceNote kind="supplement" sources={[SOURCES.hfIngredients, SOURCES.hfProducts, SOURCES.foodDish]} />
      </section>
    </Wide>
  )
}
