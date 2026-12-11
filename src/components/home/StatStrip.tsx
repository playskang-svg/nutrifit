// Desktop strip of five public-data cards under the intro (850x150, cards 224/110/110/230/104 wide, 126 high, 8 apart),
// drawn as one SVG so the cards keep their mini graphics at the reference sizes. Edges fade out like the reference strip.
// Every number is our live count; each card links to its data page.
// Mobile: the same five cards in one 375x180 drawing (cards 1-3 on the top row, 4-5 below, scale 0.7), like the reference's 375x180 strip.
export type Stat = { label: string; value: string; unit: string; href: string; note: string }

const CARDS = [
  { x: 20, w: 224 },
  { x: 252, w: 110 },
  { x: 370, w: 110 },
  { x: 488, w: 230 },
  { x: 726, w: 104 },
]

const T = { label: '#9ba1aa', value: '#2d3142', violet: '#6c2ff2', soft: '#eae7fd', teal: '#5fd3c6' }

function Head({ x, s }: { x: number; s: Stat }) {
  return (
    <>
      <text fill={T.label} fontSize="9" x={x + 10} y={30}>
        {s.label}
      </text>
      <text fill={T.value} fontSize="12.5" fontWeight="700" x={x + 10} y={48}>
        {s.value}
        <tspan fill={T.label} fontSize="9" fontWeight="500">
          {s.note ? ` ${s.unit}  |  ${s.note}` : ` ${s.unit}`}
        </tspan>
      </text>
    </>
  )
}

type CardBox = { x: number; w: number }

// Mini graphic per card, in desktop strip coordinates.
function Deco({ i, b }: { i: number; b: CardBox }) {
  if (i === 0)
    return (
      <g aria-hidden="true">
        <circle cx={b.x + 13} cy="62" fill="#c7cbd3" r="2.5" />
        <text fill={T.label} fontSize="8" x={b.x + 18} y="65">탄수화물</text>
        <circle cx={b.x + 62} cy="62" fill="#9fd6ff" r="2.5" />
        <text fill={T.label} fontSize="8" x={b.x + 67} y="65">단백질</text>
        <circle cx={b.x + 104} cy="62" fill={T.teal} r="2.5" />
        <text fill={T.label} fontSize="8" x={b.x + 109} y="65">지방</text>
        {[0, 1, 2, 3].map((k) => (
          <rect fill={['#eef0f4', '#fff8e0', '#f1edff', '#ffeeee'][k]} height="46" key={k} rx="8" width="46" x={b.x + 8 + k * 52} y="81" />
        ))}
        <path d={`M${b.x + 20} 104h22a11 9 0 0 1-22 0z`} fill="#c7cbd3" />
        <circle cx={b.x + 83} cy="104" fill="#ffd25a" r="7" />
        <text fill={T.violet} fontSize="10" fontWeight="700" textAnchor="middle" x={b.x + 135} y="108">kcal</text>
        <circle cx={b.x + 187} cy="105" fill="#ff6b6b" r="8" />
        <path d={`M${b.x + 187} 97c1-3 4-4 6-3`} fill="none" stroke="#3aa76d" strokeLinecap="round" strokeWidth="1.6" />
      </g>
    )
  if (i === 1)
    return (
      <g aria-hidden="true">
        <path d={`M${b.x + 10} 80L${b.x + 86} 98`} fill="none" stroke="#5b8def" strokeLinecap="round" strokeWidth="2" />
        <path d={`M${b.x + 10} 80L${b.x + 86} 98V112H${b.x + 10}z`} fill="#5b8def" opacity="0.15" />
        <circle cx={b.x + 86} cy="98" fill="#fff" r="3.5" stroke="#5b8def" strokeWidth="1.6" />
        <text fill={T.label} fontSize="7" x={b.x + 10} y="126">신고 정보 공개</text>
      </g>
    )
  if (i === 2)
    return (
      <g aria-hidden="true">
        <text fill={T.violet} fontSize="10" fontWeight="700" x={b.x + 10} y="110">식약처</text>
        <text fill={T.label} fontSize="7" x={b.x + 10} y="122">고시 원료</text>
        <circle cx={b.x + 84} cy="112" fill="#ffeee6" r="12" />
        <path d={`M${b.x + 78} 113c2-7 9-9 12-8-1 6-5 10-12 8z`} fill="#3aa76d" />
        <circle cx={b.x + 94} cy="122" fill={T.value} r="5" />
        <text fill="#fff" fontSize="6" fontWeight="700" textAnchor="middle" x={b.x + 94} y="124">!</text>
      </g>
    )
  if (i === 3)
    return (
      <g aria-hidden="true">
        {[72, 95, 118].map((y) => (
          <line key={y} stroke="#eef0f4" strokeWidth="1" x1={b.x + 10} x2={b.x + 200} y1={y} y2={y} />
        ))}
        <text fill="#c7cbd3" fontSize="6" x={b.x + 206} y="74">많음</text>
        <text fill="#c7cbd3" fontSize="6" x={b.x + 206} y="120">적음</text>
        <polyline
          fill="none"
          points={[10, 116, 24, 113, 38, 115, 52, 104, 60, 110, 70, 88, 80, 106, 92, 100, 104, 80, 114, 104, 126, 96, 138, 108, 150, 90, 162, 100, 176, 94, 190, 104, 200, 98]
            .map((v, k) => (k % 2 ? v : b.x + v))
            .join(' ')}
          stroke={T.teal}
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
        <circle cx={b.x + 150} cy="90" fill="#ff8a3d" r="3" />
      </g>
    )
  return (
    <g aria-hidden="true">
      <rect fill="#5d616f" height="16" rx="8" width="76" x={b.x + 10} y="84" />
      <text fill="#fff" fontSize="7.5" fontWeight="700" x={b.x + 18} y="95">출처 링크 포함</text>
      <rect fill={T.soft} height="8" rx="4" width="74" x={b.x + 10} y="112" />
      <rect fill="#b9a6f7" height="8" rx="4" width="56" x={b.x + 10} y="112" />
    </g>
  )
}

function Card({ i, s, filter }: { i: number; s: Stat; filter: string }) {
  const b = CARDS[i]
  return (
    <a aria-label={`${s.label} ${s.value}${s.unit}`} href={s.href}>
      <rect fill="#fff" filter={`url(#${filter})`} height="126" rx="10" width={b.w} x={b.x} y="12" />
      <Head s={s} x={b.x} />
      <Deco b={b} i={i} />
    </a>
  )
}

function Shadow({ id }: { id: string }) {
  return (
    <filter height="140%" id={id} width="130%" x="-15%" y="-20%">
      <feDropShadow dx="0" dy="2" floodColor="#101219" floodOpacity="0.06" stdDeviation="4" />
    </filter>
  )
}

export function StatStrip({ stats }: { stats: Stat[] }) {
  const five = stats.slice(0, 5)
  return (
    <div className="h-strip">
      <svg aria-label="뉴트리핏 공개 데이터 규모" className="h-strip__d" height="150" role="img" viewBox="0 0 850 150" width="850">
        <defs>
          <linearGradient id="hs-fade" x1="0" x2="850" y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0.02" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.2" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.8" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.98" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="hs-mask">
            <rect fill="url(#hs-fade)" height="150" width="850" />
          </mask>
          <Shadow id="hs-shadow" />
        </defs>
        <g mask="url(#hs-mask)">
          {five.map((s, i) => (
            <Card filter="hs-shadow" i={i} key={s.label} s={s} />
          ))}
        </g>
      </svg>
      <svg aria-label="뉴트리핏 공개 데이터 규모" className="h-strip__m" height="180" role="img" viewBox="0 0 375 180" width="375">
        <defs>
          <Shadow id="hsm-shadow" />
        </defs>
        {/* row 1: cards 1-3 (x 20..480) scaled 0.7, centred; row 2: cards 4-5 (x 488..830) */}
        <g transform="translate(12.5 -7.4) scale(0.7)">
          {five.slice(0, 3).map((s, i) => (
            <Card filter="hsm-shadow" i={i} key={s.label} s={s} />
          ))}
        </g>
        <g transform="translate(-273.6 82.6) scale(0.7)">
          {five.slice(3).map((s, i) => (
            <Card filter="hsm-shadow" i={i + 3} key={s.label} s={s} />
          ))}
        </g>
      </svg>
    </div>
  )
}