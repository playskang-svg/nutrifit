import { PICK_KINDS } from '@/collections/Picks'
import { retina } from '@/lib/images'
import type { AffiliateLink, Pick } from '@/payload-types'

import { AffiliateAnchor } from './AffiliateAnchor'
import { NAVER_LINKS } from '@/lib/data/naver-links'

// Price only with its collection date, same wording as the data-page cards (Blocks.tsx).
// No per-day price: pack size and serving days are not structured fields, so it cannot be derived.
export function PickPrice({ price }: { price: Pick['price'] }) {
  if (!price?.value) return null
  const at = price.collectedAt ? String(price.collectedAt).slice(5, 10).replace('-', '.') : null
  return (
    <span className="pick-card__price">
      {price.unit === 'day' ? '하루 ' : ''}
      {price.value.toLocaleString('ko-KR')}원
      {at ? <small> · {at} 기준, 변동될 수 있어요</small> : <small> · 변동될 수 있어요</small>}
    </span>
  )
}

export function PickCard({ pick, pos = 1, page = 'pick' }: { pick: Pick; pos?: number; page?: string }) {
  // 건강기능식품 is a label claim: only shown when the label is confirmed (R30).
  const badge =
    pick.kind === 'supplement' && pick.isHealthFunctionalFood !== true
      ? undefined
      : PICK_KINDS.find((kind) => kind.value === pick.kind)?.label
  return (
    <article className="pick-card">
      {pick.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={pick.name} height={400} loading="lazy" src={pick.image} srcSet={retina(pick.image)} width={400} />
      ) : null}
      <div className="pick-card__body">
        {badge ? <span className="pick-card__badge">{badge}</span> : null}
        <strong className="pick-card__name">{pick.name}</strong>
        {pick.brand && pick.brand !== '-' ? <small className="pick-card__brand">{pick.brand}</small> : null}
        {pick.kind === 'supplement' && pick.perServing?.length ? (
          <table className="pick-card__serving">
            <caption>1회 섭취량당</caption>
            <tbody>
              {pick.perServing.map((row, index) => (
                <tr key={index}>
                  <th scope="row">{row.name}</th>
                  <td>
                    {row.amount}
                    {row.unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {pick.reason ? <p className="pick-card__reason">{pick.reason}</p> : null}
        {pick.caution ? <p className="pick-card__caution">{pick.caution}</p> : null}
        <PickPrice price={pick.price} />
        <AffiliateAnchor
          aff={{ slug: pick.key, page, pos, product: pick.coupangProductId ?? '' }}
          className="pick-card__go"
          link={pick.link}
        >
          할인 가격보기
        </AffiliateAnchor>
        {NAVER_LINKS[pick.key] ? (
          <a className="pick-card__go" href={NAVER_LINKS[pick.key]} rel="sponsored nofollow noopener" target="_blank">
            네이버 가격비교
          </a>
        ) : null}
      </div>
    </article>
  )
}

// `{{pick:search-<nutrient>}}`: a plain button to the Coupang search link, or nothing until that link exists.
export function PickSearch({ link, name }: { link?: AffiliateLink; name: string }) {
  if (!link) return null
  return (
    <AffiliateAnchor aff={{ slug: link.slug, page: 'pick-search', pos: 1 }} className="pick-search" link={link}>
      {name} 특가 보기
    </AffiliateAnchor>
  )
}
