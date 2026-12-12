import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AffiliateCards, DataHead, SourceNote } from '@/components/data/Blocks'
import { RankBars } from '@/components/data/Charts'
import { Wide } from '@/components/data/Wide'
import concernsJson from '@/data/concerns.json'
import { foodTop } from '@/lib/data/foods'
import { year } from '@/lib/data/format'
import { extraPhrase } from '@/lib/data/keywords'
import { deletedMatching, ingredientsMatching, productPath, rankingList, withdrawnNotice } from '@/lib/data/products'
import { dictBySlug, FOOD_FIELDS } from '@/lib/data/refs'
import { SOURCES } from '@/lib/data/sources'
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
  return (
    <Wide active="/hig" banner={{ title: <>{c.name},<br /><em>내 영양제로 충분할까?</em></>, href: '/analysis', cta: '무료 조합 분석하기' }}>
      <DataHead lede={c.summary} thumb={{ kind: 'concern', title: c.name, subtitle: c.summary, emoji: c.emoji }} title={`${c.emoji} ${c.name}`} trail={[{ name: '건강고민', path: '/hig' }, { name: c.name, path: `/hig/${c.slug}` }]} />
      <section className="d-card">
        <AffiliateCards keys={c.nutrients} pageType="concern" title={`${c.name} 성분이 들어간 쿠팡 제품`} />
      </section>
      <section className="d-card">
        <div className="d-sec">
          <h2>관련 성분</h2>
          <ul className="d-chips">
            {c.nutrients.map((s) => (
              <li key={s}>
                <Link href={`/nutrients/${s}`}>{dictBySlug(s)?.name ?? s}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="d-sec">
          <h2>식약처가 인정한 기능성 원료</h2>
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
            객관 지표 상위 제품 <Link href={`/ranking/concern/${c.slug}`} style={{ fontSize: 15, fontWeight: 500 }}>전체 순위 ›</Link>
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
        <SourceNote kind="supplement" sources={[SOURCES.hfIngredients, SOURCES.hfProducts, SOURCES.foodDish]} />
      </section>
    </Wide>
  )
}
