import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'

import type { AffiliateLink, Pick } from '@/payload-types'

import { PickCard, PickCta } from './PickCard'

const link = { id: 1, name: 'x', slug: 'p-6586372374', url: 'https://link.coupang.com/a/x' } as AffiliateLink
const html = (extra: Partial<Pick>) =>
  renderToStaticMarkup(<PickCard pick={{ key: 'k', kind: 'supplement', name: '제품', brand: '브랜드', link, ...extra } as Pick} />)

test('supplement badge only when isHealthFunctionalFood is true', () => {
  expect(html({ isHealthFunctionalFood: true })).toContain('건강기능식품')
  expect(html({ isHealthFunctionalFood: null })).not.toContain('pick-card__badge')
  expect(html({ isHealthFunctionalFood: false })).not.toContain('pick-card__badge')
})

test('other kinds keep their badges', () => {
  expect(html({ kind: 'quasiDrug' })).toContain('의약외품')
  expect(html({ kind: 'device' })).toContain('의료기기')
  expect(html({ kind: 'cosmetic' })).toContain('기능성화장품')
  expect(html({ kind: 'gear' })).toContain('생활용품')
  expect(html({ kind: 'food' })).toContain('>식품<')
})

test('no stale price on the card, and the Coupang button carries data-aff', () => {
  const out = html({ price: { value: 12300, unit: 'pack', collectedAt: '2026-11-05T00:00:00.000Z' }, coupangProductId: '8290322162' })
  expect(out).not.toContain('12,300원')
  expect(out).toContain('쿠팡에서 가격보기')
  expect(out).toContain('data-aff="k"')
  expect(out).toContain('data-aff-product="8290322162"')
})

test('Naver button is secondary and never renders without the Coupang CTA', () => {
  const withCoupang = html({ key: 'omega-3-1' })
  expect(withCoupang).toContain('pick-card__sub')
  expect(withCoupang.indexOf('쿠팡에서 가격보기')).toBeLessThan(withCoupang.indexOf('네이버 가격비교'))
  const orphan = html({ key: 'omega-3-1', link: 7 as unknown as AffiliateLink })
  expect(orphan).not.toContain('네이버 가격비교')
})

test('no price data, no price line', () => {
  expect(html({})).not.toContain('pick-card__price')
})

test('PickCta: Coupang primary first, Naver secondary, nothing without an issued Coupang link', () => {
  const pick = { key: 'k', kind: 'supplement', name: '제품', brand: '브랜드', link } as Pick
  const out = renderToStaticMarkup(<PickCta label="먼저 살펴볼 제품" page="post-top" pick={pick} pos={1} />)
  expect(out).toContain('pick-cta__go')
  expect(out).toContain('data-aff-page="post-top"')
  expect(out.indexOf('쿠팡에서 가격보기')).toBeLessThan(out.indexOf('네이버 가격비교'))
  const orphan = renderToStaticMarkup(
    <PickCta label="먼저 살펴볼 제품" page="post-top" pick={{ ...pick, link: 7 as unknown as AffiliateLink }} />,
  )
  expect(orphan).toBe('')
})
