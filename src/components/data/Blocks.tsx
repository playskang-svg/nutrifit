import Link from 'next/link'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { JsonLd } from '@/components/JsonLd'
import { type AffiliateCard, cardsFor } from '@/lib/data/affiliate'
import { SOURCES, type SourceRef, TRUST_ORGS } from '@/lib/data/sources'
import { thumbDataUri, type ThumbInput } from '@/lib/data/thumb'
import { crumbs, graph } from '@/lib/jsonld'
import { DISCLOSURE } from '@/lib/payload'
import { NAVER_LINKS } from '@/lib/data/naver-links'

const DISCLAIMERS = {
  food: '영양성분은 같은 음식이라도 재료·조리법·제공량에 따라 달라질 수 있습니다. 표의 값은 공공 데이터베이스의 대표값이며, 1일 기준치 비율은 식품 표시기준(2,000kcal 기준)으로 계산했습니다.',
  supplement: '건강기능식품 정보는 식약처 신고·인정 사항을 옮긴 것이며 질병의 예방·치료 효과를 뜻하지 않습니다. 복용 중인 약이 있거나 임신·수유 중이면 의사·약사와 먼저 상의하세요.',
  nutrient: '섭취기준은 건강한 사람 집단을 위한 값입니다. 질환이 있거나 약을 복용 중이면 개인 기준이 다를 수 있으니 의사·약사와 상의하세요.',
  glucose: '혈당 수치는 실제 측정값이 아니라 탄수화물 구성과 문헌 GI로 계산한 추정입니다. 같은 음식도 사람·식사 순서·양에 따라 반응이 크게 다르며, 진단·치료 판단에 쓰지 마세요.',
  exercise: '소모 칼로리는 MET(대사당량) 표준값으로 계산한 추정치입니다. 체성분·숙련도·환경에 따라 실제 소모량은 달라집니다.',
  analysis: '분석 결과는 입력한 정보와 공개 기준으로 계산한 참고 자료이며 의료 상담을 대신하지 않습니다. 복용약·질환이 있으면 반드시 의사·약사와 상의하세요.',
  general: '이 페이지는 일반적인 건강 정보이며 진단이나 치료를 대신하지 않습니다.',
} as const

// The line under every data screen: which institution, which dataset, as of when (+ a disclaimer).
export function SourceNote({ sources, kind = 'general', extra }: { sources: SourceRef[]; kind?: keyof typeof DISCLAIMERS; extra?: string }) {
  const seen = new Set<string>()
  const list = sources.filter((s) => (seen.has(s.dataset) ? false : seen.add(s.dataset)))
  return (
    <aside aria-label="데이터 출처" className="d-source">
      {/* inner panel: on the /nutrients phone layout it is the 390x390 full-bleed panel (reference ad slot size) */}
      <div className="d-source__in">
        <p className="d-source__title">📚 데이터 출처</p>
        <ul>
          {list.map((s) => (
            <li key={s.dataset}>
              <b>{s.org}</b> · {s.url ? <a href={s.url} rel="noopener" target="_blank">{s.dataset}</a> : s.dataset}
              {s.date ? <span className="d-source__date"> · 기준 {s.date}</span> : null}
              {s.license ? <span className="d-source__date"> · {s.license}</span> : null}
            </li>
          ))}
        </ul>
        {extra ? <p>{extra}</p> : null}
        <p className="d-source__note">{DISCLAIMERS[kind]}</p>
      </div>
    </aside>
  )
}

export function TrustStrip({ compact }: { compact?: boolean }) {
  return (
    <section aria-label="데이터 출처 기관" className={compact ? 'd-trust is-compact' : 'd-trust'}>
      <p className="d-trust__title">공신력 있는 기관의 데이터만 씁니다</p>
      <ul>
        {TRUST_ORGS.map((org) => (
          <li key={org.name}>
            <a href={org.url} rel="noopener" target="_blank">
              <b>{org.name}</b>
              <span>{org.what}</span>
            </a>
          </li>
        ))}
      </ul>
      <Link className="d-trust__more" href="/sources">
        데이터 출처·기준일 전체 보기 →
      </Link>
    </section>
  )
}

// Search words for a shop card: the name before its first comma (pack size like ", 60정"),
// without the brand prefix, so it matches how the product is named in the 식약처 data.
export function cardQuery(card: Pick<AffiliateCard, 'name' | 'brand'>): string {
  let q = (card.name.split(',')[0] ?? card.name).trim()
  const brand = card.brand && card.brand !== '-' ? card.brand.trim() : ''
  if (brand && q.startsWith(brand) && q.length > brand.length + 1) q = q.slice(brand.length).trim()
  return q
}

// Coupang Partners cards (primary income): filled Coupang CTA first; Naver Shopping Connect is a smaller outline button below it.
export function AffiliateCards({ keys = [], cards: given, title = '많이 찾는 제품', limit = 4, pageType = 'other' }: { keys?: string[]; cards?: AffiliateCard[]; title?: string; limit?: number; pageType?: string }) {
  const cards = given ?? cardsFor(keys, limit)
  if (!cards.length) return null
  return (
    <section aria-label={title} className="d-aff">
      <h2>{title}</h2>
      <p className="d-aff__notice">{DISCLOSURE}</p>
      <ul>
        {cards.map((card, index) => (
          <li className="d-aff__item" key={card.url}>
            <Link className="d-aff__link" href={`/products?q=${encodeURIComponent(cardQuery(card))}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt={card.name} height={240} loading="lazy" src={card.image} width={240} />
              <span className="d-aff__brand">{card.brand && card.brand !== '-' ? card.brand : '쿠팡'}</span>
              <span className="d-aff__name">{card.name.replace(/,\s*\d+개$/, '')}</span>
            </Link>
            <a className="d-aff__go" data-aff={card.slug} data-aff-page={pageType} data-aff-pos={index + 1} data-aff-product={card.productId ?? ''} href={card.url} rel="sponsored nofollow noopener" target="_blank">
              쿠팡에서 가격보기
            </a>
            {NAVER_LINKS[card.slug] ? (
              <a className="d-aff__sub" href={NAVER_LINKS[card.slug]} rel="sponsored nofollow noopener" target="_blank">
                네이버 가격비교
              </a>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="d-aff__fine">가격·구성은 판매 화면에서 바뀔 수 있습니다. 제품 선택은 위 공공 데이터(기능성·주의사항)를 먼저 확인하세요.</p>
    </section>
  )
}

// Search-to-Coupang button for pages without a curated card (deep link when issued, else hidden).
// One Coupang link by match type: product → image card (whole card is the link), search → text button, none → nothing.
// Price only with its collection date; otherwise '가격 확인하기'. Images are our local copies only.
export function CoupangLinkBlock({ link, slug, pageType, productId }: { link: { url: string; match: 'product' | 'search'; title: string | null; img: string | null; price: number | null; issuedAt: string | null } | null; slug: string; pageType: string; productId?: string }) {
  if (!link) return null
  const common = { 'data-aff': slug, 'data-aff-page': pageType, 'data-aff-pos': 1, 'data-aff-product': productId ?? '', href: link.url, rel: 'sponsored nofollow noopener', target: '_blank' }
  if (link.match === 'search') {
    return (
      <div className="d-coupang">
        <p className="d-coupang__note">{DISCLOSURE}</p>
        <a className="d-coupang__btn" {...common}>
          쿠팡 검색 결과 보기
        </a>
      </div>
    )
  }
  return (
    <div className="d-coupang">
      <p className="d-coupang__note">{DISCLOSURE}</p>
      <a className="d-coupang__card" {...common}>
        {link.img ? <img alt="" height={120} loading="lazy" src={link.img} width={120} /> : null}
        <span className="d-coupang__title">{link.title ?? '판매 상품'}</span>
                <span className="d-coupang__go">쿠팡에서 가격보기 ›</span>
      </a>
    </div>
  )
}

export function CoupangSearchButton({ url, label, slug, pageType = 'product', productId }: { url: string | null; label: string; slug?: string; pageType?: string; productId?: string }) {
  if (!url) return null
  return (
    <p className="d-coupang">
      <a className="d-coupang__btn" data-aff={slug ?? 'deeplink'} data-aff-page={pageType} data-aff-pos={1} data-aff-product={productId ?? ''} href={url} rel="sponsored nofollow noopener" target="_blank">
        🛒 {label}
      </a>
      <small>{DISCLOSURE}</small>
    </p>
  )
}

// Page top: breadcrumbs, title, lede, data thumbnail. JSON-LD BreadcrumbList is emitted with the page's nodes.
export function DataHead({
  trail,
  title,
  lede,
  thumb,
  ld = [],
  children,
}: {
  trail: { name: string; path: string }[]
  title: string
  lede?: React.ReactNode
  thumb?: ThumbInput
  ld?: (Record<string, unknown> | null)[]
  children?: React.ReactNode
}) {
  return (
    <header className="d-head">
      <JsonLd data={{ '@context': 'https://schema.org', ...graph(crumbs(trail), ...ld) }} />
      <div className="frame">
        <Breadcrumbs items={trail} />
        <div className="d-head__grid">
          <div>
            <h1>{title}</h1>
            {lede ? <p className="lede">{lede}</p> : null}
            {children}
          </div>
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt={`${title} 요약 이미지`} className="d-head__thumb" height={315} src={thumbDataUri(thumb, 600, 315)} width={600} />
          ) : null}
        </div>
      </div>
    </header>
  )
}

export function Section({ id, title, children, lead }: { id?: string; title: string; children: React.ReactNode; lead?: React.ReactNode }) {
  return (
    <section className="d-sec" id={id}>
      <h2>{title}</h2>
      {lead ? <p className="d-sec__lead">{lead}</p> : null}
      {children}
    </section>
  )
}

export function Chips({ items }: { items: { label: string; href: string; emoji?: string }[] }) {
  return (
    <ul className="d-chips">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href}>
            {item.emoji ? <span aria-hidden="true">{item.emoji} </span> : null}
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function EmptyData({ what }: { what: string }) {
  return (
    <p className="d-empty">
      {what} 데이터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요. 계속 비어 있다면 데이터 적재 전 단계입니다.
    </p>
  )
}

export { SOURCES }
