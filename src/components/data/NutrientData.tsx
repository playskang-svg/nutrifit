import Link from 'next/link'

import { AffiliateCards, SourceNote } from '@/components/data/Blocks'
import { BGroupBlock } from '@/components/data/BGroup'
import { IntakeScale, RankBars } from '@/components/data/Charts'
import { BG_SLUG, bGroupIngredients, bMemberOf } from '@/lib/data/bgroup'
import { comparePath, compareSpec, matchSlugsOf, topicParticle } from '@/lib/data/compare'
import { declaredRowsFor, declaredVerdict, STATUS } from '@/lib/data/declared'
import { foodTop } from '@/lib/data/foods'
import { fmt } from '@/lib/data/format'
import { imageForName } from '@/lib/data/affiliate'
import { productThumbDataUri } from '@/lib/data/thumb'
import { countProductsWithNutrient, ingredientsForNutrient, nutrientCandidates, productHasNutrient, productPath, productsByIds } from '@/lib/data/products'
import { dictBySlug, kdriAdultTable, kdriFor, kdriLifeRows, nutrientRef } from '@/lib/data/refs'
import { SOURCES } from '@/lib/data/sources'

const n = (v: number | number[] | null | undefined) => (v == null ? null : Array.isArray(v) ? Math.max(...v) : v)

// Public-data block appended to every /nutrients/[slug] page: KDRI 2025 표, EFSA·NIH, 많은 음식 TOP(몇 개 먹어야?),
// 식약처 기능성 원료, 상호작용, 객관 지표 상위 제품, 쿠팡 카드(이 성분이 실제 든 상품만).
export async function NutrientData({ slug }: { slug: string }) {
  const dict = dictBySlug(slug)
  const ref = dict?.key ? nutrientRef(dict.key) : null
  const key = dict?.key ?? null
  const spec = compareSpec(slug)
  // B 성분은 원료명으로 제자리를 찾습니다(B12가 B1 허브에 붙거나 B12 허브의 기능성 칸이 비는 문제를 함께 고칩니다).
  const bMember = bMemberOf(slug)
  const [foods, ingredients, candidates] = await Promise.all([
    key ? foodTop(key, 12) : [],
    bMember
      ? bGroupIngredients().then((picked) => {
          const row = picked.get(bMember.slug)
          return row ? [row] : []
        })
      : ingredientsForNutrient(slug),
    nutrientCandidates(spec?.lists ?? [`nutrient:${slug}`], 28),
  ])
  // 제품 수는 이번에 비교 화면을 만드는 10개 성분에서만 셉니다(전체 표 스캔이라 캐시와 함께 최소로).
  const matchSlugs = spec ? matchSlugsOf(spec) : [slug]
  const [rows, total] = await Promise.all([productsByIds(candidates.map((row) => row.id)), spec ? countProductsWithNutrient(matchSlugs) : Promise.resolve(null)])
  // 랭킹 목록은 저장된 slugs로 만들어져 있어 B12 제품이 B1 허브에도 올 수 있어요. 원문으로 다시 확인해 거릅니다.
  const products = rows.filter((product) => productHasNutrient(product, matchSlugs)).slice(0, 8)
  const measures = spec?.measures ?? [{ key: dict?.key ?? null, slugs: [slug] }]
  // 사전(dict)에 없는 성분(비타민B군)도 비교 화면과 제품 목록은 있어야 하므로 spec의 이름을 씁니다.
  const label = dict?.name ?? spec?.label ?? slug
  const adult = key ? kdriAdultTable(key) : []
  const life = key ? kdriLifeRows(key) : []
  const unit = ref?.unit ?? ''
  const female = key ? kdriFor(key, 'F', 35) : null
  const male = key ? kdriFor(key, 'M', 35) : null
  const target = female?.RNI ?? female?.AI ?? null
  const efsa = ref?.efsaUl?.find((e) => e.ul != null)
  if (!dict && !ingredients.length && !products.length) return null
  return (
    <div className="d-nutdata">
      {slug === BG_SLUG ? <BGroupBlock /> : null}
      {adult.length ? (
        <section className="d-card" id="kdri">
          <h2>
            <em>{dict?.name}</em> 하루 섭취기준 (2025 KDRI)
          </h2>
          {target ? (
            <>
              <p className="d-sec__lead">30대 여성 기준. 초록 구간이 평균필요량~상한 사이 적정 범위예요.</p>
              <IntakeScale ear={female?.EAR} target={target} targetLabel={female?.RNI ? '권장' : '충분'} ul={female?.UL} unit={unit} />
            </>
          ) : null}
          <div className="d-tablewrap">
            <table className="d-table">
              <thead>
                <tr>
                  <th>성별</th>
                  <th>나이</th>
                  <th className="num">평균필요량</th>
                  <th className="num">권장섭취량</th>
                  <th className="num">충분섭취량</th>
                  <th className="num">상한섭취량</th>
                </tr>
              </thead>
              <tbody>
                {adult.map((r) => (
                  <tr key={`${r.sex}-${r.age}`}>
                    <td>{r.sex}</td>
                    <td>{r.age}</td>
                    <td className="num">{r.EAR == null ? '-' : `${fmt(r.EAR)}${unit}`}</td>
                    <td className="num">{r.RNI == null ? '-' : `${fmt(r.RNI)}${unit}`}</td>
                    <td className="num">{r.AI == null ? '-' : `${fmt(r.AI)}${unit}`}</td>
                    <td className="num">{r.UL == null ? '-' : `${fmt(r.UL)}${unit}`}</td>
                  </tr>
                ))}
                {life.map((r) => (
                  <tr key={`life-${r.life}`}>
                    <td>여자</td>
                    <td>{r.life}</td>
                    <td className="num">-</td>
                    <td className="num">{n(r.RNI) == null ? '-' : `${r.inc.includes('RNI') ? '+' : ''}${fmt(n(r.RNI))}${unit}`}</td>
                    <td className="num">{n(r.AI) == null ? '-' : `${r.inc.includes('AI') ? '+' : ''}${fmt(n(r.AI))}${unit}`}</td>
                    <td className="num">{n(r.UL) == null ? '-' : `${fmt(n(r.UL))}${unit}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="d-badges" style={{ marginTop: 16 }}>
            {male?.RNI ?? male?.AI ? <li>30대 남성 {male?.RNI ? '권장' : '충분'} {fmt(male?.RNI ?? male?.AI)}{unit}</li> : null}
            {efsa ? <li>EFSA 상한 {fmt(efsa.ul)}{efsa.unit ?? ''}</li> : null}
            {ref?.dv ? <li>식약처 1일 기준치 {fmt(ref.dv.value)}{ref.dv.unit}</li> : null}
            {ref?.nihUrl ? (
              <li>
                <a href={ref.nihUrl} rel="noopener" target="_blank">
                  NIH 팩트시트 원문
                </a>
              </li>
            ) : null}
          </ul>
          <SourceNote kind="nutrient" sources={[SOURCES.kdri, SOURCES.efsa, SOURCES.nih, SOURCES.dv]} />
        </section>
      ) : null}

      {foods.length ? (
        <section className="d-card" id="foods">
          <h2>
            <em>{dict?.name}</em>이(가) 많은 음식 TOP {foods.length}
          </h2>
          <p className="d-sec__lead">100g당 함량 순위예요. 오른쪽은 1회 제공량으로 하루 권장량(30대 여성)을 채우려면 몇 번 먹어야 하는지예요.</p>
          <RankBars
            items={foods.map((f) => ({
              label: f.name,
              value: f.per100,
              href: `/foods/${encodeURIComponent(f.code)}/${encodeURIComponent(f.name.trim().replace(/[\s/]+/g, '-').replace(/[?#%]/g, ''))}`,
              sub: target && f.per_serving ? `1회(${fmt(f.serving_amt, 0)}${f.serving_unit ?? 'g'}) ${fmt(f.per_serving)}${unit} · 권장량까지 ${fmt(Math.max(target / f.per_serving, 0.1), 1)}회` : undefined,
            }))}
            unit={unit}
          />
          <SourceNote kind="food" sources={[SOURCES.foodDish, SOURCES.foodRaw, SOURCES.kdri]} />
        </section>
      ) : null}

      {ingredients.length ? (
        <section className="d-card" id="hf">
          <h2>식약처가 인정한 기능성 원료</h2>
          <ul className="d-list">
            {ingredients.map((i) => (
              <li key={i.id}>
                <div>
                  <b>{i.name}</b>
                  <span className="d-list__side">{i.kind ?? ''}</span>
                  <small>
                    {i.functionality}
                    {i.daily_intake ? ` · 1일 섭취량 ${i.daily_intake}` : ''}
                    {i.caution ? ` · 주의: ${i.caution}` : ''}
                  </small>
                </div>
              </li>
            ))}
          </ul>
          <SourceNote kind="supplement" sources={[SOURCES.hfIngredients]} />
        </section>
      ) : null}

      {ref?.interactions?.length || ref?.cautions?.length ? (
        <section className="d-card" id="interactions">
          <h2>같이 먹을 때 주의할 약·성분</h2>
          <ul className="d-claims is-caution">
            {ref.interactions.map((it) => (
              <li key={`${it.drug}-${it.source}`}>
                <b>{it.drug}</b> · {it.gistKo}{' '}
                <a href={it.url} rel="noopener" target="_blank">
                  ({it.source})
                </a>
              </li>
            ))}
            {ref.cautions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <SourceNote kind="nutrient" sources={[SOURCES.nih, SOURCES.pharm]} />
        </section>
      ) : null}

      {products.length ? (
        <section className="d-card" id="ranking">
          <h2>
            <em>{label}</em> 제품 {total ? `— 신고 ${fmt(total, 0)}개 중 ` : '— '}객관 지표 상위 {products.length}개
          </h2>
          <p className="d-sec__lead">식약처에 신고된 제품 가운데 기능성 원료 수·1일 함량 표기·섭취기준 충족률로 정렬했어요. 위해·회수 이력이 있거나 상한을 넘는 성분이 있는 제품은 빠지고, 같은 점수면 최근 신고 제품이 먼저예요. 인기·판매량·후기 순위가 아닙니다.</p>
          <div className="d-aff">
            <ol>
              {products.map((product, index) => {
                const rows = declaredRowsFor(product, measures, 2)
                const image =
                  imageForName(product.name, product.brand ?? product.company) ??
                  productThumbDataUri({ name: product.name, company: product.brand || product.company, shape: product.shape, meta: label })
                return (
                  <li className="d-aff__item d-rankcard" key={product.id}>
                    <Link className="d-aff__link" href={productPath(product)}>
                      <span className="d-rankcard__no">{index + 1}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt={product.name} height={240} loading="lazy" src={image} width={240} />
                      <span className="d-aff__brand">{product.brand || product.company || ''}</span>
                      <span className="d-aff__name">{product.name}</span>
                      <span className="d-search__meta">
                        {rows.length
                          ? rows.map((d) => {
                              const verdict = declaredVerdict(d)
                              return `${d.label} ${fmt(d.daily)}${d.unit ?? ''}${verdict ? ` (${STATUS[verdict.f.status].label}${verdict.f.pct != null ? ` ${fmt(verdict.f.pct, 0)}%` : ''})` : ''}`
                            }).join(' · ')
                          : '1일 함량을 숫자로 읽을 수 없는 제품'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
          <div className="d-btns">
            <Link className="d-btn" href={`/ranking/nutrient/${slug}`}>
              전체 순위 보기
            </Link>
            {spec ? (
              <Link className="d-btn is-green" href={comparePath(slug)}>
                제품 3개 나란히 비교
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {bMember ? (
        <section className="d-card">
          <h2>비타민B군 8가지, 한 표로 보기</h2>
          <p className="d-sec__lead">
            {bMember.label}{topicParticle(bMember.label)} 비타민B군에 들어가는 성분 중 하나예요. B 성분 8가지의 2025 섭취기준과 식약처 고시 기능성을 한 표에 모아 두었으니, B군 제품을 고를 때 함께 보세요.
          </p>
          <div className="d-btns">
            <Link className="d-btn" href={`/nutrients/${BG_SLUG}`}>
              B군 섭취기준·기능성
            </Link>
            <Link className="d-btn is-green" href={comparePath(BG_SLUG)}>
              B군 제품 3개 비교
            </Link>
          </div>
        </section>
      ) : null}

      <section className="d-card">
        <AffiliateCards keys={[slug]} pageType="nutrient" title={`${label} 성분이 들어간 추천 제품`} />
      </section>
    </div>
  )
}
