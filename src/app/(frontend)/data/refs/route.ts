import refsJson from '@/data/gen/refs.json'

// Slim KDRI/UL/interaction reference for the in-browser 조합 분석 (cached at the edge for a day).
type Ref = { nameKo: string; unit: string; kdri: unknown[]; interactions?: { drug: string; gistKo: string; source: string; url: string }[]; cautions?: string[] }
const refs = (refsJson as unknown as { nutrients: Record<string, Ref> }).nutrients

export function GET() {
  const out: Record<string, Ref> = {}
  for (const [key, r] of Object.entries(refs)) out[key] = { nameKo: r.nameKo, unit: r.unit, kdri: r.kdri, interactions: r.interactions ?? [], cautions: r.cautions ?? [] }
  return Response.json(out, { headers: { 'cache-control': 'public, max-age=86400' } })
}
