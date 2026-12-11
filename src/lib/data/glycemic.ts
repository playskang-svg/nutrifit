import giJson from '@/data/gen/gi.json'

// Glycemic "부담" estimate from composition. No CGM data: every number here is labelled 추정.
// GL = GI × 이용가능 탄수화물(g) ÷ 100 when a literature GI exists for the food name; otherwise a
// carbohydrate-load band from net carbs (탄수화물 − 식이섬유) and the sugar share.
export type GiItem = { name: string; group: string | null; gi: number | null; giClass: string | null; gl: number | null; servingG: number | null; glClass: string | null }
const GI = (giJson as unknown as { items: GiItem[] }).items.filter((g) => g.name && g.gi != null)
export const GI_SOURCE = (giJson as { source: Record<string, unknown> | null }).source
export const GI_LIST = GI

export function findGi(name: string) {
  const plain = name.replace(/\s/g, '')
  return GI.find((g) => plain === g.name.replace(/\s/g, '')) ?? GI.find((g) => plain.includes(g.name.replace(/\s/g, ''))) ?? null
}

export type GlycemicEstimate = { netCarb: number; sugarShare: number | null; gi: GiItem | null; gl: number | null; level: 'low' | 'mid' | 'high'; label: string; basis: string }

export function estimateGlycemic(name: string, carb: number | null, fiber: number | null, sugar: number | null): GlycemicEstimate | null {
  if (carb == null) return null
  const netCarb = Math.max(0, carb - (fiber ?? 0))
  const sugarShare = sugar != null && carb > 0 ? Math.min(1, sugar / carb) : null
  const gi = findGi(name)
  if (gi?.gi != null) {
    const gl = (gi.gi * netCarb) / 100
    const level = gl >= 20 ? 'high' : gl >= 11 ? 'mid' : 'low'
    return { netCarb, sugarShare, gi, gl, level, label: LABEL[level], basis: `문헌 GI ${gi.gi} × 순탄수화물 ${netCarb.toFixed(1)}g ÷ 100 = 혈당부하(GL) ${gl.toFixed(1)}` }
  }
  // Without a GI value: 1회 제공량 순탄수화물 15 g / 30 g 기준(탄수화물 교환단위 1·2단위).
  const level = netCarb >= 30 ? 'high' : netCarb >= 15 ? 'mid' : 'low'
  return { netCarb, sugarShare, gi: null, gl: null, level, label: LABEL[level], basis: `순탄수화물 ${netCarb.toFixed(1)}g 기준(15g·30g 경계, GI 문헌값 없음)` }
}

const LABEL = { low: '혈당 부담 낮음(추정)', mid: '혈당 부담 보통(추정)', high: '혈당 부담 높음(추정)' } as const
