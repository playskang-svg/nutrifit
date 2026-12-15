import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'

import { AffiliateCards, CoupangLinkBlock, SourceNote } from '@/components/data/Blocks'
import { PctBars } from '@/components/data/Charts'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { JsonLd } from '@/components/JsonLd'
import concernsJson from '@/data/concerns.json'
import { comparePath, compareTargetFor } from '@/lib/data/compare'
import { fmt, ymd } from '@/lib/data/format'
import { extraPhrase } from '@/lib/data/keywords'
import { brandPath, deeplinkFor, getProduct, productPath, productRanks, productRisks, productSlug, similarProducts, splitCautions, splitClaims, stripWithdrawnClaims, withdrawnNotice } from '@/lib/data/products'
import { listLabel, listPath } from '@/lib/data/ranking'
import { dictBySlug, nutrientRef } from '@/lib/data/refs'
import { judge, kdriForRef, toKeyUnit } from '@/lib/data/score.mjs'
import { imageForName } from '@/lib/data/affiliate'
import { SOURCES } from '@/lib/data/sources'
import { productThumbDataUri } from '@/lib/data/thumb'
import { crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const CONCERN = new Map((concernsJson as { slug: string; name: string; emoji: string }[]).map((c) => [c.slug, c]))

type Props = { params: Promise<{ id: string; slug: string }> }

export async function generateMetadata({ params }: Props) {
  const p = await getProduct(decodeURIComponent((await params).id))
  if (!p) return pageMeta({ title: '제품 정보를 찾을 수 없어요', description: '', path: '/products' })
  const extra = extraPhrase('B', p.company ?? '', p.name)
  return pageMeta({
    title: `${p.name} (${p.company}) 기능성·섭취량·주의사항${extra ? ` · ${extra}` : ''}`,
    description: `${p.company} ${p.name}의 식약처 신고 기능성, 1일 섭취량과 함량, 섭취 시 주의사항, 원재료, 위해·회수 이력을 그대로 확인하세요.`,
    path: productPath(p),
  })
}

const STATUS = { low: { label: '부족', tone: 'is-warn' }, ok: { label: '적정', tone: 'is-ok' }, near: { label: '상한 근접', tone: 'is-warn' }, over: { label: '상한 초과', tone: 'is-bad' }, unknown: { label: '기준 없음', tone: 'is-gray' } } as const

export default async function ProductDetailPage({ params }: Props) {
  const { id, slug } = await params
  const p = await getProduct(decodeURIComponent(id))
  if (!p) notFound()
  if (decodeURIComponent(slug) !== productSlug(p.name)) permanentRedirect(productPath(p))
  const [risks, ranks, similar, deeplink] = await Promise.all([productRisks(p), productRanks(p.id), similarProducts(p, 6), deeplinkFor(`product:${p.id}`)])
  const risky = risks.length > 0 || p.risk_count > 0 || (p.ingredients.blocked?.length ?? 0) > 0
  // 고시로 삭제된 기능성 원료가 들어간 제품: 안내를 맨 위에, 그 원료의 기능성 문구와 구매 링크는 빼요.
  const withdrawn = p.ingredients.withdrawn ?? []
  const noBuy = risky || withdrawn.length > 0
  const claims = splitClaims(stripWithdrawnClaims(p.functionality, withdrawn))
  const cautions = splitCautions(p.caution)
  const concerns = (p.concerns ?? '').split(',').filter(Boolean)
  // 1일 섭취량 기준 함량 vs 성인(30대 여성/남성) 권장량: 공개(필라이즈는 앱 잠금).
  const declared = p.ingredients.declared.filter((d) => d.daily != null)
  const rows = declared.map((d) => {
    const ref = d.key ? nutrientRef(d.key) : null
    const kF = ref ? kdriForRef(ref, 'F', 35) : null
    const kM = ref ? kdriForRef(ref, 'M', 35) : null
    const amount = d.key ? toKeyUnit(d.daily, d.unit, d.key) : null
    return { d, ref, f: amount != null ? judge(amount, kF) : null, m: amount != null ? judge(amount, kM) : null }
  })
  // 같은 성분 제품을 나란히 볼 수 있는 비교 화면이 있으면 함량 표 아래에 한 줄로 이어 줍니다.
  // 어떤 성분으로 이을지는 제품명·첫 기능성·1일 함량 순으로 고른 대표 성분(compareTargetFor)을 따릅니다.
  const compareTarget = compareTargetFor(p)
  const path = productPath(p)
  const trail = [{ name: '영양제', path: '/products' }, ...(p.company ? [{ name: p.company, path: brandPath(p.company) }] : []), { name: p.name, path }]
  const thumb =
    imageForName(p.name, p.brand ?? p.company) ??
    productThumbDataUri({
      name: p.name,
      company: p.brand || p.company,
      shape: p.shape,
      meta: declared.map((d) => d.label).join(' '),
    })
  return (
    <div className="d-detail">
      <JsonLd
        data={graph(crumbs(trail), {
          '@type': 'Product',
          '@id': `${SITE_URL}${path}#product`,
          name: p.name,
          brand: p.company ? { '@type': 'Brand', name: p.company } : undefined,
          category: '건강기능식품',
          description: claims.slice(0, 3).join(' / ') || undefined,
          productID: p.id,
          url: `${SITE_URL}${path}`,
        })}
      />
      <Breadcrumbs items={trail} />
      {withdrawn.map((w) => {
        const t = withdrawnNotice(w)
        return (
          <div className="d-alert is-withdrawn" key={w.code} role="note">
            <b>⚠ {t.title}</b>
            {t.detail} 이 제품에는 구매 링크를 두지 않습니다.{' '}
            <a href="https://www.mfds.go.kr/brd/m_211/view.do?seq=14973" rel="noopener" target="_blank">
              고시 원문
            </a>
          </div>
        )
      })}
      <section className="d-card">
        <div className="d-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt={p.name} className="d-top__img" height={260} src={thumb} width={260} />
          <div>
            {p.company ? (
              <Link className="d-top__brand" href={brandPath(p.company)}>
                {p.company}
              </Link>
            ) : null}
            <h1>{p.name}</h1>
            <ul className="d-badges">
              <li>{p.is_material ? '🧪 기능성 원료(제조용)' : '✅ 건강기능식품 신고'}</li>
              <li className="is-gray">신고 {ymd(p.permit_date)}</li>
              {p.shape ? <li className="is-gray">{p.shape}</li> : null}
              {risky ? <li className="is-bad">위해·회수 이력 있음</li> : <li className="is-ok">위해·회수 이력 없음</li>}
            </ul>
            <div className="d-btns">
              {!noBuy && deeplink ? (
                <CoupangLinkBlock link={deeplink} pageType="product" productId={p.id} slug={`product:${p.id}`} />
              ) : (
                <a className="d-btn" href="#detail">
                  신고 정보 보기
                </a>
              )}
              <Link className="d-btn is-gray" href="/products">
                인기 제품 보기
              </Link>
              <Link className="d-btn is-green" href={`/analysis?add=${encodeURIComponent(p.id)}`}>
                내 조합에 담아 분석
              </Link>
            </div>
            {ranks.length ? (
              <div className="d-ranklinks">
                <span>랭킹</span>
                <ul>
                  {ranks.map((r) => (
                    <li key={r.list}>
                      <Link href={listPath(r.list)}>
                        {listLabel(r.list)} <b>{r.rank}위</b> ›
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <nav className="d-pagetabs">
        <a className="is-on" href="#detail">
          상세 정보
        </a>
        <a href="#safety">위해·회수 {risks.length ? `${risks.length}건` : '없음'}</a>
      </nav>

      {risky ? (
        <div className="d-alert" role="alert">
          <b>⚠ 식약처 위해·회수 정보가 있는 제품이에요</b>
          아래 이력을 먼저 확인하세요. 이 제품에는 구매 링크를 두지 않습니다.
        </div>
      ) : null}

      <section className="d-card" id="detail">
        {p.intake ? (
          <div className="d-sec">
            <h2>섭취 방법</h2>
            <p style={{ fontSize: 17, margin: 0 }}>{p.intake}</p>
          </div>
        ) : null}
        <div className="d-sec">
          <h2>1일 섭취량 기준 함량</h2>
          {rows.length ? (
            <>
              <p className="d-sec__lead">신고서의 기준규격에서 1일 섭취량으로 환산한 값이에요. 판정은 2025 한국인 영양소 섭취기준(30대 성인) 기준입니다.</p>
              <div className="d-tablewrap">
                <table className="d-table">
                  <thead>
                    <tr>
                      <th>성분</th>
                      <th className="num">1일 함량</th>
                      <th className="num">권장(여/남)</th>
                      <th className="num">상한</th>
                      <th>판정(여/남)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ d, f, m }) => {
                      const dict = d.slug ? dictBySlug(d.slug) : null
                      return (
                        <tr key={`${d.label}-${d.unit}`}>
                          <th scope="row">{dict ? <Link href={`/nutrients/${dict.slug}`}>{d.label}</Link> : d.label}</th>
                          <td className="num">
                            {fmt(d.daily)}
                            {d.unit}
                          </td>
                          <td className="num">{f?.target != null ? `${fmt(f.target)} / ${fmt(m?.target)}` : '-'}</td>
                          <td className="num">{f?.ul != null ? fmt(f.ul) : '-'}</td>
                          <td>
                            <ul className="d-badges" style={{ margin: 0 }}>
                              {[f, m].map((j, i) => (j ? <li className={STATUS[j.status as keyof typeof STATUS].tone} key={i}>{STATUS[j.status as keyof typeof STATUS].label}{j.pct != null ? ` ${fmt(j.pct, 0)}%` : ''}</li> : null))}
                            </ul>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <PctBars refLabel="성인 여성 권장량" rows={rows.filter((r) => r.f?.pct != null).map((r) => ({ label: r.d.label, value: r.d.daily, unit: r.d.unit, pct: r.f!.pct }))} />
              {compareTarget ? (
                <p style={{ marginTop: 14 }}>
                  <Link className="d-pill" href={comparePath(compareTarget.slug)}>
                    같은 성분 제품 3개 나란히 비교 ({compareTarget.label}) →
                  </Link>
                </p>
              ) : null}
            </>
          ) : (
            <p className="d-note">이 제품은 신고 정보에서 1일 함량을 숫자로 읽을 수 있는 성분이 없어요. 아래 기준규격 원문을 확인하세요.</p>
          )}
        </div>
        {claims.length ? (
          <div className="d-sec">
            <h2>이 제품의 기능성 (식약처 신고)</h2>
            <ul className="d-claims">
              {claims.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {concerns.length ? (
              <p style={{ marginTop: 14 }}>
                {concerns.map((c) => (
                  <Link className="d-pill" href={`/hig/${c}`} key={c} style={{ marginRight: 8, marginBottom: 8 }}>
                    {CONCERN.get(c)?.emoji} {CONCERN.get(c)?.name ?? c}
                  </Link>
                ))}
              </p>
            ) : null}
          </div>
        ) : null}
        {cautions.length ? (
          <div className="d-sec">
            <h2>섭취 시 주의사항</h2>
            <ul className="d-claims is-caution">
              {cautions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="d-sec">
          <h2>신고 정보 원문</h2>
          <table className="d-table">
            <tbody>
              <tr>
                <th scope="row">품목제조신고번호</th>
                <td>{p.report_no ?? p.id}</td>
              </tr>
              <tr>
                <th scope="row">원재료</th>
                <td>{p.raw_materials ?? '-'}</td>
              </tr>
              <tr>
                <th scope="row">기준규격</th>
                <td style={{ whiteSpace: 'pre-line' }}>{p.standard ?? '-'}</td>
              </tr>
              <tr>
                <th scope="row">보관 방법</th>
                <td>{p.storage ?? '-'}</td>
              </tr>
              <tr>
                <th scope="row">소비기한</th>
                <td>{p.shelf_life ?? '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="d-sec" id="safety">
          <h2>위해·회수 이력</h2>
          {risks.length ? (
            <ul className="d-list">
              {risks.map((r) => (
                <li key={r.id}>
                  <div>
                    <b>{r.product}</b>
                    <span className="d-list__side">{ymd(r.date)}</span>
                    <small>
                      {r.kind === 'blocked_ingredient' ? '위해 원료 차단' : '회수·판매중지'} · {r.reason ?? '사유 미기재'}
                      {r.grade ? ` · ${r.grade}` : ''}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="d-note">식약처 회수·판매중지, 해외 위해 원료 차단 목록에서 이 제품(신고번호·제품명)과 일치하는 이력을 찾지 못했어요. 목록은 매일 갱신되지 않으니 구입 전 식품안전나라에서 한 번 더 확인하세요.</p>
          )}
          <Link className="d-pill" href="/safety">
            최근 위해·회수 목록 보기 →
          </Link>
        </div>
        <SourceNote kind="supplement" sources={[SOURCES.hfProducts, SOURCES.recall, SOURCES.kdri]} />
      </section>

      {similar.length ? (
        <section className="d-card">
          <h2>같은 고민의 다른 제품 (객관 지표 순)</h2>
          <ul className="d-list">
            {similar.map((s) => (
              <li key={s.id}>
                <Link href={productPath(s)}>
                  <b>{s.name}</b>
                  <span className="d-list__side">{s.rank}위</span>
                  <small>
                    {s.company} · {s.reason}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!noBuy && p.ingredients.slugs.length ? (
        <section className="d-card">
          <AffiliateCards keys={p.ingredients.slugs} pageType="product" title="같은 성분이 들어간 추천 제품" />
        </section>
      ) : null}
    </div>
  )
}
