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

// 1:1 square product visual card for 식약처 신고 products without a matched retail photo.
// Picks a color palette by primary nutrient/name keyword and renders a clean dosage-form vector bottle/capsule/stick.
export type ProductThumbInput = {
  name: string
  company?: string | null
  shape?: string | null
  meta?: string | null
}

type ProductTheme = { bg: string; bg2: string; accent: string; ink: string; cap: string; label: string }

const PRODUCT_THEMES: { match: RegExp; theme: ProductTheme }[] = [
  { match: /오메가|알티지|rtg|크릴|epa|dha|혈행/i, theme: { bg: '#fff8eb', bg2: '#fdecc8', accent: '#d97706', ink: '#6b3410', cap: '#b45309', label: '오메가3 · 혈행' } },
  { match: /유산균|프로바이오틱스|락토|비피더스|포스트바이오틱스|장건강/i, theme: { bg: '#e6fcf5', bg2: '#c3fae8', accent: '#0d9488', ink: '#064e3b', cap: '#0f766e', label: '프로바이오틱스' } },
  { match: /비타민\s*c|비타민c|아스코르브/i, theme: { bg: '#fff4e6', bg2: '#ffe8cc', accent: '#ea580c', ink: '#7c2d12', cap: '#c2410c', label: '비타민C' } },
  { match: /루테인|지아잔틴|아스타잔틴|빌베리|눈건강/i, theme: { bg: '#eef2ff', bg2: '#e0e7ff', accent: '#4f46e5', ink: '#1e1b4b', cap: '#4338ca', label: '눈 건강' } },
  { match: /마그네슘|테아닌|수면|멜라토닌|신경/i, theme: { bg: '#ecfdf5', bg2: '#d1fae5', accent: '#059669', ink: '#064e3b', cap: '#047857', label: '미네랄 · 휴식' } },
  { match: /콜라겐|히알루론|비오틴|글루타치온|피부|엘라스틴/i, theme: { bg: '#fff1f2', bg2: '#ffe4e6', accent: '#e11d48', ink: '#881337', cap: '#be123c', label: '이너뷰티' } },
  { match: /홍삼|인삼|녹용|면역|프로폴리스|아연/i, theme: { bg: '#fef2f2', bg2: '#fee2e2', accent: '#b91c1c', ink: '#7f1d1d', cap: '#991b1b', label: '면역 · 활력' } },
  { match: /비타민\s*d|비타민d|칼슘|관절|콘드로이친|msm|보스웰리아/i, theme: { bg: '#fefce8', bg2: '#fef08a', accent: '#ca8a04', ink: '#713f12', cap: '#a16207', label: '뼈 · 관절' } },
  { match: /밀크씨슬|실리마린|간건강|코엔자임|coq10|쏘팔메토/i, theme: { bg: '#f0fdf4', bg2: '#dcfce7', accent: '#15803d', ink: '#14532d', cap: '#166534', label: '기능성 케어' } },
  { match: /비타민\s*b|비타민b|멀티비타민|종합비타민|엽산|철분|단백질|아르기닌/i, theme: { bg: '#eff6ff', bg2: '#dbeafe', accent: '#2563eb', ink: '#1e3a8a', cap: '#1d4ed8', label: '데일리 영양' } },
]

const DEFAULT_THEME: ProductTheme = { bg: '#f1f5f9', bg2: '#e2e8f0', accent: '#1971c2', ink: '#0f172a', cap: '#1e40af', label: '건강기능식품' }

function themeForProduct(input: ProductThumbInput): ProductTheme {
  const hay = `${input.name} ${input.meta ?? ''}`
  return PRODUCT_THEMES.find((t) => t.match.test(hay))?.theme ?? DEFAULT_THEME
}

function shapeKind(shape: string | null | undefined): 'stick' | 'liquid' | 'capsule' | 'bottle' {
  const s = shape ?? ''
  if (/분말|과립|스틱|환/.test(s)) return 'stick'
  if (/액상|음료|시럽|겔|젤리|구미/.test(s)) return 'liquid'
  if (/연질|캡슐/.test(s)) return 'capsule'
  return 'bottle'
}

function shortShape(shape: string | null | undefined): string {
  const s = shape ?? ''
  if (/연질/.test(s)) return '연질캡슐'
  if (/경질|캡슐/.test(s)) return '캡슐'
  if (/정제|정/.test(s)) return '정제'
  if (/분말|가루/.test(s)) return '분말'
  if (/액상/.test(s)) return '액상'
  if (/젤리|구미/.test(s)) return '젤리'
  if (/환/.test(s)) return '환'
  return '건강기능식품'
}

export function productThumbSvg(input: ProductThumbInput): string {
  const theme = themeForProduct(input)
  const kind = shapeKind(input.shape)
  const brand = (input.company ?? '').replace(/\(주\)|주식회사|㈜/g, '').trim().slice(0, 14)
  const titleLines = wrap(input.name, 11, 2)
  const formTag = shortShape(input.shape)

  const iconSvg =
    kind === 'stick'
      ? `<g transform="translate(152,44)">
          <rect x="18" y="4" width="60" height="120" rx="12" fill="#fff" stroke="${theme.accent}" stroke-width="3"/>
          <rect x="18" y="4" width="60" height="22" rx="10" fill="${theme.cap}"/>
          <rect x="28" y="40" width="40" height="54" rx="6" fill="${theme.bg2}"/>
          <circle cx="48" cy="67" r="10" fill="${theme.accent}" opacity="0.85"/>
        </g>`
      : kind === 'liquid'
        ? `<g transform="translate(152,40)">
            <rect x="34" y="6" width="28" height="18" rx="5" fill="${theme.cap}"/>
            <path d="M36 24 L60 24 L74 52 L74 124 Q74 134 64 134 L32 134 Q22 134 22 124 L22 52 Z" fill="#fff" stroke="${theme.accent}" stroke-width="3"/>
            <rect x="26" y="66" width="44" height="52" rx="6" fill="${theme.bg2}"/>
            <path d="M48 78 Q58 92 48 104 Q38 92 48 78 Z" fill="${theme.accent}"/>
          </g>`
        : kind === 'capsule'
          ? `<g transform="translate(140,42)">
              <rect x="36" y="4" width="48" height="20" rx="6" fill="${theme.cap}"/>
              <rect x="20" y="24" width="80" height="106" rx="18" fill="#fff" stroke="${theme.accent}" stroke-width="3"/>
              <rect x="28" y="46" width="64" height="62" rx="8" fill="${theme.bg2}"/>
              <g transform="translate(60,77) rotate(-32)">
                <rect x="-20" y="-9" width="40" height="18" rx="9" fill="${theme.accent}"/>
                <rect x="0" y="-9" width="20" height="18" rx="9" fill="#fff" opacity="0.55"/>
              </g>
            </g>`
          : `<g transform="translate(140,42)">
              <rect x="34" y="4" width="52" height="20" rx="6" fill="${theme.cap}"/>
              <rect x="20" y="24" width="80" height="106" rx="16" fill="#fff" stroke="${theme.accent}" stroke-width="3"/>
              <rect x="28" y="46" width="64" height="62" rx="8" fill="${theme.bg2}"/>
              <circle cx="51" cy="77" r="13" fill="${theme.accent}"/>
              <circle cx="69" cy="77" r="13" fill="#fff" stroke="${theme.accent}" stroke-width="3"/>
            </g>`

  const titleSvg = titleLines
    .map((line, i) => `<text x="200" y="${258 + i * 32}" font-size="23" font-weight="800" text-anchor="middle" fill="${theme.ink}">${esc(line)}</text>`)
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400" font-family="Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif">
<defs>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${theme.bg}"/>
    <stop offset="100%" stop-color="${theme.bg2}"/>
  </linearGradient>
</defs>
<rect width="400" height="400" rx="20" fill="url(#g)"/>
<circle cx="340" cy="64" r="76" fill="${theme.accent}" opacity="0.08"/>
<circle cx="56" cy="340" r="64" fill="${theme.accent}" opacity="0.06"/>
<rect x="24" y="22" height="28" rx="14" width="${Math.max(88, Math.round(width(theme.label) * 13 + 26))}" fill="${theme.accent}"/>
<text x="37" y="41" font-size="13" font-weight="700" fill="#fff">${esc(theme.label)}</text>
${iconSvg}
<rect x="28" y="196" width="344" height="176" rx="18" fill="#fff" opacity="0.92"/>
${brand ? `<text x="200" y="224" font-size="14" font-weight="600" text-anchor="middle" fill="${theme.accent}">${esc(brand)}</text>` : ''}
${titleSvg}
<rect x="136" y="326" width="128" height="28" rx="14" fill="${theme.bg2}"/>
<text x="200" y="345" font-size="13" font-weight="700" text-anchor="middle" fill="${theme.ink}">${esc(formTag)}</text>
</svg>`
}

export const productThumbDataUri = (input: ProductThumbInput) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(productThumbSvg(input))}`
