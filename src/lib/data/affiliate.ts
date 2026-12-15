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
// normalized name (brand prefixes, brackets, promo words, pack sizes ignored).
// Prefers exact/containment match; falls back to high-overlap token match within the same brand
// so a different product's photo is never shown. Null when nothing matches.
const cleanBrand = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(주\)|주식회사|㈜|유한회사|영농조합법인|농업회사법인/g, '')
    .replace(/[\s·・,()[\]/+-]/g, '')

const stripShopNoise = (s: string) =>
  (s.split(',')[0] ?? s)
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+\s*(정|캡슐|포|개|병|박스|입|팩|병|통|스틱|구미|젤리|일분|개월분?|개월|주분|ml|mg|mcg|g|kg|iu|cfu|억)\b/gi, ' ')
    .replace(/\d+(정|캡슐|포|개|병|박스|입|팩|통|스틱|구미|젤리|일분|개월분?|개월|ml|mg|mcg|g|kg|iu|억)/gi, ' ')
    .replace(/(정품|대용량|무료배송|공식|본사|직영|최신|리뉴얼|기획|세트|단품|1\+1|2\+1|3\+1)/g, ' ')
    .trim()

const squashName = (s: string) => s.toLowerCase().replace(/[\s·・,()[\]/+-]/g, '')

const tokenize = (s: string): string[] =>
  stripShopNoise(s)
    .toLowerCase()
    .replace(/[·・,()[\]/+_-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)

type IndexedCard = {
  image: string
  head: string
  brandSquash: string
  noBrand: string
  tokens: string[]
}

const INDEXED_CARDS: IndexedCard[] = Object.values(CARDS)
  .flat()
  .filter((c) => c.image)
  .map((card) => {
    const cleaned = stripShopNoise(card.name)
    const head = squashName(cleaned)
    const brandSquash = card.brand ? cleanBrand(card.brand) : ''
    const noBrand = brandSquash && head.startsWith(brandSquash) ? head.slice(brandSquash.length) : head
    return {
      image: card.image,
      head,
      brandSquash,
      noBrand: noBrand.length >= 4 ? noBrand : head,
      tokens: tokenize(card.name),
    }
  })

export function imageForName(name: string, company?: string | null): string | null {
  const cleanedTarget = stripShopNoise(name)
  const target = squashName(cleanedTarget)
  if (target.length < 3) return null
  const comp = company ? cleanBrand(company) : ''
  const targetNoBrand = comp && target.startsWith(comp) && target.length - comp.length >= 3 ? target.slice(comp.length) : target
  const targetTokens = tokenize(name)

  let best: { image: string; score: number } | null = null

  for (const card of INDEXED_CARDS) {
    if (card.head.length < 3) continue
    const brandMatches =
      Boolean(comp && card.brandSquash && (comp.includes(card.brandSquash) || card.brandSquash.includes(comp))) ||
      Boolean(comp && card.head.startsWith(comp)) ||
      Boolean(card.brandSquash && target.startsWith(card.brandSquash))

    // 1. Direct normalized containment match (with or without brand prefix).
    const candidates = [card.head, card.noBrand]
    const targets = targetNoBrand !== target ? [target, targetNoBrand] : [target]
    let matchedLen = 0
    for (const c of candidates) {
      if (c.length < 4) continue
      for (const t of targets) {
        if (t.length < 4) continue
        if (t === c) {
          matchedLen = Math.max(matchedLen, c.length + 100)
        } else if (t.includes(c) || c.includes(t)) {
          const shorter = Math.min(t.length, c.length)
          const longer = Math.max(t.length, c.length)
          if (shorter / longer >= 0.55) {
            matchedLen = Math.max(matchedLen, shorter + (brandMatches ? 20 : 0))
          }
        }
      }
    }
    if (matchedLen > 0) {
      const score = 1000 + matchedLen
      if (!best || score > best.score) best = { image: card.image, score }
      continue
    }

    // 2. High-overlap token match when brand/company matches (handles reordered words/pack labels).
    if (brandMatches && targetTokens.length >= 2 && card.tokens.length >= 2) {
      const cardSet = new Set(card.tokens)
      const shared = targetTokens.filter((t) => cardSet.has(t) || card.tokens.some((ct) => ct.length >= 3 && (ct.includes(t) || t.includes(ct))))
      const ratio = shared.length / Math.max(targetTokens.length, 1)
      if (shared.length >= 2 && ratio >= 0.75) {
        const score = 500 + shared.length * 30 + Math.round(ratio * 100)
        if (!best || score > best.score) best = { image: card.image, score }
      }
    }
  }
  return best?.image ?? null
}
