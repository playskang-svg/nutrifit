import affiliateJson from '@/data/gen/affiliate.json'

export type AffiliateCard = { name: string; brand: string | null; image: string; price: number | null; at: string | null; url: string; slug: string; kind: string; productId: number | null }
const CARDS = affiliateJson as Record<string, AffiliateCard[]>

// Picks are keyed by the editorial nutrient slug (data/picks.json); a few keys differ from the dictionary.
const ALIAS: Record<string, string[]> = {
  'omega-3': ['omega-3', 'omega3'],
  'vitamin-b-complex': ['vitamin-b-complex', 'vitamin-b'],
  'red-ginseng': ['red-ginseng', 'ginseng'],
  folate: ['folate', 'folic-acid'],
}
export function cardsFor(keys: string[], limit = 4): AffiliateCard[] {
  const out: AffiliateCard[] = []
  const seen = new Set<string>()
  for (const key of keys) {
    for (const k of ALIAS[key] ?? [key]) {
      for (const card of CARDS[k] ?? []) {
        if (seen.has(card.url)) continue
        seen.add(card.url)
        out.push(card)
        if (out.length >= limit) return out
      }
    }
  }
  return out
}
export const affiliateKeys = () => Object.keys(CARDS)

// Home/products lead sections: interleave the best-stocked staple nutrients so the
// first screen is buyable cards (image + price + Coupang link), not a search box.
// Only cards with an image and a collected price qualify; link-less cards never render.
const POPULAR_KEYS = ['omega-3', 'probiotics', 'vitamin-c', 'lutein', 'multivitamin', 'collagen', 'magnesium', 'vitamin-d', 'milk-thistle', 'vitamin-b-complex', 'folate', 'coq10']
export function popularCards(limit = 12, exclude: ReadonlySet<string> = new Set()): AffiliateCard[] {
  const out: AffiliateCard[] = []
  const seen = new Set<string>(exclude)
  for (let round = 0; out.length < limit; round++) {
    let added = false
    for (const key of POPULAR_KEYS) {
      const card = (CARDS[key] ?? []).filter((c) => c.image && c.price)[round]
      if (!card || seen.has(card.url)) continue
      seen.add(card.url)
      out.push(card)
      added = true
      if (out.length >= limit) break
    }
    if (!added) break
  }
  return out
}

// Product photo for a 식약처 신고 product, matched against the curated affiliate cards by
// normalized name (pack size after the comma ignored). Only a name containment match counts,
// longest first, so a different product's photo is never shown. Null when nothing matches.
const squashName = (s: string) => s.toLowerCase().replace(/[\s·・,()[\]/+-]/g, '')
const ALL_CARDS = Object.values(CARDS).flat().filter((c) => c.image)
export function imageForName(name: string): string | null {
  const target = squashName(name)
  if (target.length < 4) return null
  let best: { image: string; len: number } | null = null
  for (const card of ALL_CARDS) {
    const head = squashName((card.name.split(',')[0] ?? card.name).replace(/,?\s*\d+(정|캡슐|포|개|병|박스|입)$/, ''))
    if (head.length < 4) continue
    if (target.includes(head) || head.includes(target)) {
      if (!best || head.length > best.len) best = { image: card.image, len: head.length }
    }
  }
  return best?.image ?? null
}
