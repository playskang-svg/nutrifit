import { PICK_KINDS } from '@/collections/Picks'
import { retina } from '@/lib/images'
import type { AffiliateLink, Pick } from '@/payload-types'

import { AffiliateAnchor } from './AffiliateAnchor'
import { NAVER_LINKS } from '@/lib/data/naver-links'

// Price only with its collection date, same wording as the data-page cards (Blocks.tsx).
// No per-day price: pack size and serving days are not structured fields, so it cannot be derived.
export function PickPrice({ price }: { price: Pick['price'] }): null {
  void price
  return null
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
        <strong className="pick-card__name">{pick.name.replace(/,\s*\d+개$/, '')}</strong>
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
          쿠팡에서 가격보기
        </AffiliateAnchor>
        {typeof pick.link === 'object' && NAVER_LINKS[pick.link.slug] ? (
          <a className="pick-card__sub" href={NAVER_LINKS[pick.link.slug]} rel="sponsored nofollow noopener" target="_blank">
            네이버 가격비교
          </a>
        ) : null}
      </div>
    </article>
  )
}

// Compact placement for the top / middle / just-before-the-conclusion of an article:
// one product, Coupang as the filled primary button, Naver as the smaller outline
// button under it. Renders nothing without an issued Coupang link, and the Naver
// button never appears on its own.
export function PickCta({
  pick,
  label,
  page,
  pos = 1,
}: {
  pick?: Pick | null
  label: string
  page: string
  pos?: number
}) {
  if (!pick || typeof pick.link !== 'object' || !pick.link.url) return null
  const naver = NAVER_LINKS[pick.link.slug]
  return (
    <aside aria-label={label} className="pick-cta">
      {pick.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt="" height={400} loading="lazy" src={pick.image} srcSet={retina(pick.image)} width={400} />
      ) : null}
      <div className="pick-cta__body">
        <span className="pick-cta__label">{label}</span>
        <strong className="pick-cta__name">{pick.name.replace(/,\s*\d+개$/, '')}</strong>
        <div className="pick-cta__btns">
          <AffiliateAnchor
            aff={{ slug: pick.key, page, pos, product: pick.coupangProductId ?? '' }}
            className="pick-cta__go"
            link={pick.link}
          >
            쿠팡에서 가격보기
          </AffiliateAnchor>
          {naver ? (
            <a className="pick-cta__sub" href={naver} rel="sponsored nofollow noopener" target="_blank">
              네이버 가격비교
            </a>
          ) : null}
        </div>
      </div>
    </aside>
  )
}

// `{{pick:search-<nutrient>}}`: a plain button to the Coupang search link, or nothing until that link exists.
export function PickSearch({ link, name }: { link?: AffiliateLink; name: string }) {
  if (!link) return null
  return (
    <AffiliateAnchor aff={{ slug: link.slug, page: 'pick-search', pos: 1 }} className="pick-search" link={link}>
      쿠팡에서 {name} 보기
    </AffiliateAnchor>
  )
}
