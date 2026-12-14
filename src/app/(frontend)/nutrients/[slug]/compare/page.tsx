import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { FaqList } from '@/components/FaqList'
import { AffiliateCards, DataHead, SourceNote } from '@/components/data/Blocks'
import { Wide } from '@/components/data/Wide'
import { comparePath, compareSpec, type CompareSpec } from '@/lib/data/compare'
import { declaredFor, declaredVerdict, STATUS } from '@/lib/data/declared'
import { clampText, fmt, ymd } from '@/lib/data/format'
import { priceView } from '@/lib/data/price'
import { deeplinkFor, nutrientCandidates, productPath, productsByIds, splitCautions, splitClaims, type Product } from '@/lib/data/products'
import { findOne } from '@/lib/queries'
import { SOURCES } from '@/lib/data/sources'
import { faqPage } from '@/lib/jsonld'
import { DISCLOSURE, MEDICAL_NOTE, SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'
import type { Nutrient } from '@/payload-types'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string }> }

const hasAmount = (product: Product, spec: CompareSpec) => spec.measures.some((measure) => declaredFor(product, measure)?.daily != null)

// 비교 대상: 요청한 제품(2개 이상, 성분을 표시한 것) → 없으면 공개 지표 순위에서 서로 다른 브랜드로 3개.
async function chooseProducts(spec: CompareSpec, requested: string[]) {
  if (requested.length >= 2) {
    const asked = (await productsByIds(requested.slice(0, 3))).filter((product) => hasAmount(product, spec))
    if (asked.length >= 2) return { products: asked, alternatives: [] as Product[], fromQuery: true }
  }
  const candidates = await nutrientCandidates(spec.lists, 28)
  const usable = (await productsByIds(candidates.map((row) => row.id))).filter((product) => hasAmount(product, spec))
  const chosen: Product[] = []
  const companies = new Set<string>()
  for (const product of usable) {
    if (chosen.length >= 3) break
    const company = product.company ?? ''
    if (company && companies.has(company)) continue
    if (company) companies.add(company)
    chosen.push(product)
  }
  for (const product of usable) {
    if (chosen.length >= 3) break
    if (!chosen.includes(product)) chosen.push(product)
  }
  // 같은 이름의 다른 신고 건은 한 번만 보여 줍니다(칩 목록이 겹쳐 보이지 않도록).
  const names = new Set(chosen.map((product) => product.name))
  const alternatives = usable.filter((product) => {
    if (chosen.includes(product) || names.has(product.name)) return false
    names.add(product.name)
    return true
  })
  return { products: chosen, alternatives: alternatives.slice(0, 6), fromQuery: false }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const spec = compareSpec((await params).slug)
  if (!spec) return pageMeta({ title: '성분 비교', description: '', path: '/nutrients' })
  return pageMeta({
    title: `${spec.label} 영양제 비교 — 1일 함량·섭취기준 대비·주의사항`,
    description: `식약처 신고 정보에 ${spec.label}을(를) 적은 제품 3개를 1일 함량, 2025 한국인 영양소 섭취기준 대비, 원재료, 주의사항, 가격 확인일로 나란히 비교했어요. 로그인 없이 무료로 확인하세요.`,
    path: comparePath(spec.slug),
  })
}

export default async function ComparePage({ params, searchParams }: Props) {
  const spec = compareSpec((await params).slug)
  if (!spec) notFound()
  const requested = ((await searchParams).p ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter((value) => /^[0-9A-Za-z_-]{1,40}$/.test(value))
    .slice(0, 3)
  const [nutrient, picked] = await Promise.all([findOne('nutrients', { slug: { equals: spec.slug } }), chooseProducts(spec, requested)])
  const page = (nutrient as Nutrient | null) ?? null
  const products = picked.products
  const details = await Promise.all(
    products.map(async (product) => {
      const link = await deeplinkFor(`product:${product.id}`)
      const withdrawn = product.ingredients.withdrawn ?? []
      const risky = product.risk_count > 0 || (product.ingredients.blocked?.length ?? 0) > 0 || withdrawn.length > 0
      return { product, link, risky, price: priceView(link?.price, link?.issuedAt), cautions: splitCautions(product.caution), claims: splitClaims(product.functionality) }
    }),
  )
  const trail = [
    { name: '영양소 사전', path: '/nutrients' },
    { name: page?.name ?? spec.label, path: `/nutrients/${spec.slug}` },
    { name: '제품 비교', path: comparePath(spec.slug) },
  ]
  const faq = [
    {
      q: `어떤 제품을 골라 비교했나요?`,
      a: `식약처 신고 정보에 ${spec.label}을(를) 표시한 제품 가운데 공개 지표(기능성 원료 수·1일 함량 표기·섭취기준 충족률) 점수가 높은 제품을 골랐어요. 가능하면 서로 다른 브랜드로 맞췄고, 인기·판매량·후기 순위가 아닙니다.`,
    },
    {
      q: '함량이 높은 제품이 더 좋은 건가요?',
      a: '권장량을 크게 넘는 함량이 늘 좋은 것은 아니에요. 상한섭취량이 있는 성분은 상한 대비도 함께 봐야 하고, 다른 영양제와 겹쳐 먹으면 넘기기 쉽습니다. 내가 먹는 조합은 무료 조합 분석에서 한 번에 계산할 수 있어요.',
    },
    {
      q: '위해·회수 이력이 있는 제품도 비교하나요?',
      a: '신고 정보에 위해·회수 이력이 잡히거나 기능성 원료가 고시에서 삭제된 제품에는 구매 링크를 두지 않아요. 비교표에서는 상태만 표시하고, 구매 전 식품안전나라에서 한 번 더 확인하시길 권합니다.',
    },
  ]
  const itemList = {
    '@type': 'ItemList',
    name: `${spec.label} 영양제 비교`,
    numberOfItems: details.length,
    itemListElement: details.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.product.name, url: `${SITE_URL}${productPath(item.product)}` })),
  }
  return (
    <Wide
      active="/nutrients"
      banner={{ title: <>{spec.label},<br /><em>내 몸엔 맞을까?</em></>, href: '/analysis', cta: '무료 조합 분석하기' }}
    >
      <DataHead
        ld={[itemList, faqPage(faq)]}
        lede={spec.lede}
        thumb={{ kind: 'nutrient', title: `${spec.label} 비교`, subtitle: '1일 함량·섭취기준 대비·주의사항', emoji: '⚖️', stats: [{ label: '비교 제품', value: `${details.length}개` }] }}
        title={spec.headline}
        trail={trail}
      />
      {details.length >= 2 ? (
        <section className="d-card">
          <div className="d-sec">
            <h2>1일 섭취량 기준 함량 비교</h2>
            <p className="d-sec__lead">
              제품 신고서의 기준규격을 1일 섭취량으로 환산한 값이에요. 판정은 2025 한국인 영양소 섭취기준의 30대 성인 권장(또는 충분)섭취량·상한섭취량과 비교했습니다. 제품을 누르면 신고 원문과 원재료를 볼 수 있어요.
            </p>
            <div className="d-tablewrap">
              <table className="d-table">
                <thead>
                  <tr>
                    <th scope="col">성분</th>
                    {details.map((item) => (
                      <th key={item.product.id} scope="col" style={{ whiteSpace: 'normal' }}>
                        <Link href={productPath(item.product)}>{item.product.name}</Link>
                        <br />
                        <small style={{ fontWeight: 400 }}>{item.product.company ?? ''}</small>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {spec.measures.map((measure) => (
                    <tr key={measure.label}>
                      <th scope="row">{measure.label}</th>
                      {details.map((item) => {
                        const declared = declaredFor(item.product, measure)
                        const verdict = declaredVerdict(declared)
                        return (
                          <td className="num" key={item.product.id}>
                            {declared?.daily != null ? `${fmt(declared.daily)}${declared.unit ?? ''}` : '-'}
                            {verdict ? (
                              <ul className="d-badges" style={{ margin: '6px 0 0', justifyContent: 'flex-end' }}>
                                <li className={STATUS[verdict.f.status].tone}>
                                  {STATUS[verdict.f.status].label}
                                  {verdict.f.pct != null ? ` ${fmt(verdict.f.pct, 0)}%` : ''}
                                </li>
                              </ul>
                            ) : null}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="d-note">{spec.note}</p>
            <SourceNote kind="supplement" sources={[SOURCES.hfProducts, SOURCES.kdri, SOURCES.efsa]} />
          </div>
        </section>
      ) : (
        <section className="d-card">
          <div className="d-sec">
            <h2>아직 나란히 놓을 제품이 부족해요</h2>
            <p className="d-note">
              신고 정보에 1일 함량이 숫자로 적힌 {spec.label} 제품을 2개 이상 찾지 못했어요. 성분 페이지에서 기준과 음식, 전체 제품 순위를 먼저 확인해 보세요.
            </p>
            <div className="d-btns">
              <Link className="d-btn" href={`/nutrients/${spec.slug}`}>
                {spec.label} 성분 페이지
              </Link>
              <Link className="d-btn is-green" href="/products">
                제품 전체 보기
              </Link>
            </div>
          </div>
        </section>
      )}

      {details.length ? (
        <section className="d-card">
          <div className="d-sec">
              <h2>제품별로 따져 볼 것</h2>
            <ul className="d-grid3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {details.map((item) => (
                <li key={item.product.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 14 }}>
                  <h3 style={{ fontSize: 17, margin: '0 0 8px' }}>
                    <Link href={productPath(item.product)}>{item.product.name}</Link>
                  </h3>
                  <ul className="d-badges" style={{ margin: '0 0 10px' }}>
                    <li className="is-gray">신고 {ymd(item.product.permit_date)}</li>
                    {item.risky ? <li className="is-bad">위해·회수 이력 있음</li> : <li className="is-ok">위해·회수 이력 없음</li>}
                  </ul>
                  {item.claims.length ? (
                    <>
                      <p className="d-sec__lead" style={{ margin: '0 0 6px' }}>식약처 신고 기능성</p>
                      <ul className="d-claims">
                        {item.claims.slice(0, 3).map((claim) => (
                          <li key={claim}>{claim}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                  {item.product.intake ? (
                    <p style={{ margin: '10px 0 0', fontSize: 15 }}>
                      <b>섭취 방법</b> {item.product.intake}
                    </p>
                  ) : null}
                  {item.cautions.length ? (
                    <>
                      <p className="d-sec__lead" style={{ margin: '12px 0 6px' }}>주의사항</p>
                      <ul className="d-claims is-caution">
                        {item.cautions.slice(0, 2).map((caution) => (
                          <li key={caution}>{caution}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                  {item.product.raw_materials ? (
                    <p style={{ margin: '12px 0 0', fontSize: 15 }}>
                      <b>원재료</b> {clampText(item.product.raw_materials, 120)}
                    </p>
                  ) : null}
                  <p style={{ margin: '12px 0 0' }}>
                    <small className={item.price.stale ? 'd-source__date' : undefined}>{item.price.text}</small>
                  </p>
                  <div className="d-btns">
                    {!item.risky && item.link ? (
                      <a className="d-btn is-green" href={item.link.url} rel="sponsored nofollow noopener" target="_blank">
                        쿠팡에서 보기
                      </a>
                    ) : null}
                    <Link className="d-btn is-ghost" href={productPath(item.product)}>
                      신고 정보
                    </Link>
                  </div>
                  <p>
                    <small>{item.risky ? '위해·회수 이력이 있어 구매 링크를 두지 않습니다.' : item.link ? '' : '이 제품에는 아직 제휴 링크가 없어 가격은 판매 화면에서 확인하세요.'}</small>
                  </p>
                </li>
              ))}
            </ul>
            <p className="d-aff__notice">{DISCLOSURE}</p>
          </div>
        </section>
      ) : null}

      {picked.alternatives.length ? (
        <section className="d-card">
          <div className="d-sec">
            <h2>다른 제품으로 다시 비교</h2>
            <p className="d-sec__lead">위 목록에 없는 제품을 첫 번째와 나란히 놓아 볼 수 있어요.</p>
            <ul className="d-chips">
              {picked.alternatives.map((product) => (
                <li key={product.id}>
                  <Link href={`${comparePath(spec.slug)}?p=${details[0]?.product.id ?? product.id},${product.id}`}>{product.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="d-card">
        <div className="d-sec">
          <h2>같이 보면 좋은 곳</h2>
          <ul className="d-chips">
            <li>
              <Link href={`/nutrients/${spec.slug}`}>{spec.label} 성분 페이지</Link>
            </li>
            <li>
              <Link href={`/ranking/nutrient/${spec.slug}`}>{spec.label} 전체 순위</Link>
            </li>
            <li>
              <Link href="/analysis">내 조합 무료 분석</Link>
            </li>
            <li>
              <Link href="/nutrients">영양소 사전</Link>
            </li>
          </ul>
        </div>
      </section>

      <section className="d-card">
        <AffiliateCards keys={[spec.slug]} pageType="compare" title={`${spec.label} 성분이 들어간 쿠팡 제품`} />
        <FaqList items={faq} />
        <p className="d-note">{MEDICAL_NOTE}</p>
      </section>
    </Wide>
  )
}
