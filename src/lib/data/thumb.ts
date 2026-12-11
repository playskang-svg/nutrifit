// Data-driven thumbnails as SVG strings: cheap to build in the Worker (no image library), cached at the edge.
// PNG copies for og:image are rendered at build time by scripts/data/og-png.mjs from the same function.

export type ThumbKind = 'food' | 'product' | 'nutrient' | 'concern' | 'ranking' | 'exercise' | 'glucose' | 'column' | 'tool' | 'recipe'
export type ThumbInput = {
  kind: ThumbKind
  title: string
  subtitle?: string
  emoji?: string
  stats?: { label: string; value: string }[]
  bars?: { label: string; pct: number }[] // 0..100
  badge?: string
}

const PALETTE: Record<ThumbKind, [string, string, string]> = {
  food: ['#fff4e6', '#f08c00', '#7a3e00'],
  product: ['#e7f5ff', '#1971c2', '#0b3d6e'],
  nutrient: ['#e6fcf5', '#0d7377', '#06393b'],
  concern: ['#f3f0ff', '#6741d9', '#2f1a73'],
  ranking: ['#fff9db', '#e67700', '#663300'],
  exercise: ['#ebfbee', '#2f9e44', '#123d1b'],
  glucose: ['#fff0f6', '#c2255c', '#5c0f2c'],
  column: ['#f1f3f5', '#495057', '#212529'],
  tool: ['#e3fafc', '#0c8599', '#053b44'],
  recipe: ['#fff4e6', '#d9480f', '#5c1d04'],
}
const LABEL: Record<ThumbKind, string> = {
  food: '음식 영양정보',
  product: '건강기능식품',
  nutrient: '영양성분 사전',
  concern: '건강고민',
  ranking: '객관 지표 랭킹',
  exercise: '운동 칼로리',
  glucose: '혈당 부담(추정)',
  column: '칼럼',
  tool: '계산기',
  recipe: '레시피',
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Rough width of Korean text at font-size 1: Hangul ≈ 1em, Latin/digits ≈ 0.6em.
const width = (s: string) => [...s].reduce((w, ch) => w + (/[가-힣ㄱ-ㅎ\u3000-\u9fff]/.test(ch) ? 1 : 0.6), 0)
function wrap(text: string, max: number, lines: number) {
  const words = text.split(/\s+/)
  const out: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (width(next) > max && cur) {
      out.push(cur)
      cur = w
    } else cur = next
  }
  if (cur) out.push(cur)
  if (out.length > lines) {
    const kept = out.slice(0, lines)
    kept[lines - 1] = `${kept[lines - 1].replace(/.{1}$/, '')}…`
    return kept
  }
  return out
}

export function thumbSvg(input: ThumbInput, w = 1200, h = 630) {
  const [bg, accent, ink] = PALETTE[input.kind]
  const title = wrap(input.title, 15, 2)
  const titleSize = title.some((l) => width(l) > 12) ? 64 : 72
  const stats = (input.stats ?? []).slice(0, 4)
  const bars = (input.bars ?? []).slice(0, 4)
  const statsSvg = stats
    .map((s, i) => {
      const x = 64 + i * 270
      return `<g transform="translate(${x},430)"><rect width="250" height="130" rx="20" fill="#fff" opacity="0.92"/><text x="24" y="48" font-size="26" fill="${ink}" opacity="0.75">${esc(s.label)}</text><text x="24" y="104" font-size="44" font-weight="800" fill="${accent}">${esc(s.value)}</text></g>`
    })
    .join('')
  const barsSvg = bars
    .map((b, i) => {
      const y = 400 + i * 50
      const pct = Math.max(2, Math.min(100, b.pct))
      return `<g transform="translate(64,${y})"><text x="0" y="28" font-size="26" fill="${ink}">${esc(b.label)}</text><rect x="210" y="8" width="880" height="26" rx="13" fill="#fff"/><rect x="210" y="8" width="${(880 * pct) / 100}" height="26" rx="13" fill="${accent}"/><text x="1100" y="30" font-size="24" text-anchor="end" fill="${ink}">${Math.round(b.pct)}%</text></g>`
    })
    .join('')
  const titleSvg = title
    .map((line, i) => `<text x="64" y="${200 + i * (titleSize + 14)}" font-size="${titleSize}" font-weight="800" fill="${ink}">${esc(line)}</text>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 1200 630" font-family="Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif">
<rect width="1200" height="630" fill="${bg}"/>
<circle cx="1080" cy="120" r="210" fill="${accent}" opacity="0.10"/>
<circle cx="1150" cy="560" r="140" fill="${accent}" opacity="0.08"/>
<rect x="64" y="56" rx="22" height="44" width="${Math.round(width(LABEL[input.kind]) * 26 + 40)}" fill="${accent}"/>
<text x="84" y="87" font-size="26" font-weight="700" fill="#fff">${esc(LABEL[input.kind])}</text>
${input.emoji ? `<text x="1050" y="210" font-size="150" text-anchor="middle">${esc(input.emoji)}</text>` : ''}
${titleSvg}
${input.subtitle ? `<text x="64" y="${200 + title.length * (titleSize + 14) + 10}" font-size="32" fill="${ink}" opacity="0.8">${esc(input.subtitle.slice(0, 40))}</text>` : ''}
${statsSvg}${barsSvg}
<text x="1136" y="604" font-size="24" text-anchor="end" fill="${ink}" opacity="0.7">nutrifit.kr · 공공데이터 기반</text>
</svg>`
}

export const thumbDataUri = (input: ThumbInput, w?: number, h?: number) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(thumbSvg(input, w, h))}`
