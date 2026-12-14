import { won, ymd } from './format'

// Coupang prices are collected snapshots, not live values. Past this age the number is only a reference.
export const PRICE_FRESH_DAYS = 35

export type PriceView = { price: number | null; at: string | null; stale: boolean; text: string }

const ageDays = (issuedAt: string | null | undefined): number | null => {
  if (!issuedAt) return null
  const time = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(issuedAt) ? `${issuedAt}T00:00:00+09:00` : issuedAt)
  if (!Number.isFinite(time)) return null
  return Math.floor((Date.now() - time) / 86_400_000)
}

// A card may only present a price as current while the snapshot is fresh; older ones read '참고용'.
export function priceView(price: number | null | undefined, issuedAt: string | null | undefined): PriceView {
  const days = ageDays(issuedAt)
  const at = issuedAt ? ymd(issuedAt) : null
  if (price == null) return { price: null, at, stale: true, text: '판매 화면에서 확인' }
  if (days == null || days > PRICE_FRESH_DAYS) {
    return { price, at, stale: true, text: at ? `참고용 ${won(price)} · ${at} 확인, 지금 가격은 판매 화면에서` : `참고용 ${won(price)} · 지금 가격은 판매 화면에서` }
  }
  return { price, at, stale: false, text: at ? `${won(price)} · ${at} 확인` : won(price) }
}
