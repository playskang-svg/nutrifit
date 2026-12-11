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
