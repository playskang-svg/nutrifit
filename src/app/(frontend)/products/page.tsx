import Link from 'next/link'

import { AffiliateCards, Chips, EmptyData, SourceNote } from '@/components/data/Blocks'
import { Hero, Tiles, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import concernsJson from '@/data/concerns.json'
import { cardsFor, imageForName, popularCards } from '@/lib/data/affiliate'
import { fmt, ymd } from '@/lib/data/format'
import { brandPath, productCount, productPath, searchProducts, topBrands } from '@/lib/data/products'
import { SOURCES } from '@/lib/data/sources'
import { collectionPage, crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'
import { productThumbDataUri } from '@/lib/data/thumb'

export const dynamic = 'force-dynamic'

const CONCERNS = concernsJson as { slug: string; name: string; emoji: string; nutrients: string[] }[]

// One representative product per health concern, so the page leads with buyable cards
// (price, collection date, Coupang button) instead of the manufacturer brand list.
const REPRESENTATIVE = CONCERNS.slice(0, 15)
  .map((c) => cardsFor(c.nutrients, 1)[0])
  .filter((card, index, all) => card && all.findIndex((other) => other?.url === card.url) === index)
  .slice(0, 8)

// Card grid first (benchmark: pillyze): 24 popular products on the first screen,
// concern tiles and the brand list below. Search results still lead when searching.
const POPULAR = popularCards(24)


// Declared nutrient amounts from the 신고 ingredients JSON, e.g. "루테인 20mg · 아연 8.5mg".
function declaredLine(ingredients: string | null | undefined): string {
  try {
    const parsed = JSON.parse(ingredients ?? '{}') as { declared?: { label: string; amount: number; unit: string }[] }
    return (parsed.declared ?? [])
      .filter((d) => d.label && d.amount)
      .slice(0, 2)
      .map((d) => `${d.label} ${d.amount}${d.unit}`)
      .join(' · ')
  } catch {
    return ''
  }
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const term = (await searchParams).q?.trim()
  return pageMeta({
    title: term ? `${term} 영양제 검색 · 식약처 신고 정보` : '영양제 제품 검색 · 건강기능식품 4만 4천여 개 식약처 신고 정보',
    description: term
      ? `${term} 건강기능식품의 기능성, 섭취량, 주의사항, 원재료, 위해·회수 이력을 식약처 신고 정보 그대로 확인하세요.`
      : '식약처에 신고된 건강기능식품의 기능성 내용, 1일 섭취량, 주의사항, 원재료와 위해·회수 이력을 제품별로 공개합니다.',
    path: '/products',
  })
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const term = (await searchParams).q?.trim() ?? ''
  const [rows, brands, count] = await Promise.all([term ? searchProducts(term, 40) : [], topBrands(20), productCount()])
  return (
    <Wide active="/products">
      <JsonLd data={graph(crumbs([{ name: '영양제 검색', path: '/products' }]), collectionPage('영양제 제품 검색', `${SITE_URL}/products`, rows.slice(0, 20).map((p) => ({ name: p.name, url: productPath(p) }))))} />
      <form action="/products" className="d-bigsearch" role="search">
        <label className="sr-only" htmlFor="prd-q">
          제품명 또는 회사명
        </label>
        <input defaultValue={term} id="prd-q" name="q" placeholder="제품명이나 회사명 (예: 비타민C 1000, 종근당)" type="search" />
        <button aria-label="검색" type="submit">
          <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24"><circle cx="11" cy="11" fill="none" r="7" stroke="#fff" strokeWidth="2.4" /><path d="M16.5 16.5L21 21" stroke="#fff" strokeLinecap="round" strokeWidth="2.4" /></svg>
        </button>
      </form>
      {term ? (
        <section className="d-card">
          <h2>
            <em>{term}</em> 검색 결과 {rows.length >= 40 ? '40건 이상' : `${rows.length}건`}
          </h2>
          {rows.length ? (
            <div className="d-aff">
              <ul>
                {rows.map((p) => {
                  const declared = declaredLine(p.ingredients)
                  const image =
                    imageForName(p.name, p.brand ?? p.company) ??
                    productThumbDataUri({ name: p.name, company: p.brand || p.company, shape: p.shape, meta: declared })
                  return (
                    <li className="d-aff__item" key={p.id}>
                      <Link className="d-aff__link" href={productPath(p)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img alt={p.name} height={240} loading="lazy" src={image} width={240} />
                        <span className="d-aff__brand">{p.brand || p.company || ''}</span>
                        <span className="d-aff__name">{p.name}</span>
                        {declared ? <span className="d-search__meta">• {declared}</span> : null}
                        <span className="d-search__meta">
                          {p.risk_count ? '⚠ 위해·회수 이력 · ' : ''}
                          {p.shape ? `${p.shape} · ` : ''}신고 {ymd(p.permit_date)}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : (
            <p className="d-empty">검색 결과가 없어요. 제품명 일부나 회사명으로 다시 찾아보세요.</p>
          )}
        </section>
      ) : null}
      {term ? null : <AffiliateCards cards={POPULAR} pageType="products-popular" title="인기 제품" />}
      <h2 className="d-h2">건강고민으로 찾기</h2>
      <Tiles items={CONCERNS.slice(0, 15).map((c) => ({ label: c.name, href: `/hig/${c.slug}`, emoji: c.emoji }))} />
      {term ? null : <AffiliateCards cards={REPRESENTATIVE} pageType="products" title="건강고민별 대표 제품" />}
      <Hero emoji="💊" text={`식약처에 신고된 건강기능식품 ${fmt(count?.c ?? 0, 0)}개의 기능성·섭취량·주의사항을 그대로 공개해요.`} title="영양제 제품 검색" tone="violet" />
      <h2 className="d-h2">신고 제품이 많은 브랜드</h2>
      {brands.length ? <Chips items={brands.map((b) => ({ label: `${b.name} ${fmt(b.cnt, 0)}`, href: brandPath(b.name) }))} /> : <EmptyData what="브랜드" />}
      <p style={{ marginTop: 16 }}>
        <Link className="d-pill" href="/products/brand">
          브랜드 전체 보기 →
        </Link>
      </p>
      <SourceNote kind="supplement" sources={[SOURCES.hfProducts, SOURCES.recall]} />
    </Wide>
  )
}
