// Desktop strip of five public-data cards under the intro (850x150, cards 224/110/110/230/104 wide, 126 high, 8 apart),
// drawn as one SVG so the cards keep their mini graphics at the reference sizes. Edges fade out like the reference strip.
// Every number is our live count; each card links to its data page.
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

export function StatStrip({ stats }: { stats: Stat[] }) {
  const [a, b, c, d, e] = CARDS
  return (
    <div className="h-strip">
      <svg aria-label="뉴트리핏 공개 데이터 규모" height="150" role="img" viewBox="0 0 850 150" width="850">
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
          <filter height="140%" id="hs-shadow" width="130%" x="-15%" y="-20%">
            <feDropShadow dx="0" dy="2" floodColor="#101219" floodOpacity="0.06" stdDeviation="4" />
          </filter>
        </defs>
        <g mask="url(#hs-mask)">
          {stats.slice(0, 5).map((s, i) => (
            <a aria-label={`${s.label} ${s.value}${s.unit}`} href={s.href} key={s.label}>
              <rect fill="#fff" filter="url(#hs-shadow)" height="126" rx="10" width={CARDS[i].w} x={CARDS[i].x} y="12" />
              <Head s={s} x={CARDS[i].x} />
            </a>
          ))}
          {/* 1: four food tiles */}
          <g aria-hidden="true">
            <circle cx={a.x + 13} cy="62" fill="#c7cbd3" r="2.5" />
            <text fill={T.label} fontSize="8" x={a.x + 18} y="65">탄수화물</text>
            <circle cx={a.x + 62} cy="62" fill="#9fd6ff" r="2.5" />
            <text fill={T.label} fontSize="8" x={a.x + 67} y="65">단백질</text>
            <circle cx={a.x + 104} cy="62" fill={T.teal} r="2.5" />
            <text fill={T.label} fontSize="8" x={a.x + 109} y="65">지방</text>
            {[0, 1, 2, 3].map((k) => (
              <rect fill={['#eef0f4', '#fff8e0', '#f1edff', '#ffeeee'][k]} height="46" key={k} rx="8" width="46" x={a.x + 8 + k * 52} y="81" />
            ))}
            <path d={`M${a.x + 20} 104h22a11 9 0 0 1-22 0z`} fill="#c7cbd3" />
            <circle cx={a.x + 83} cy="104" fill="#ffd25a" r="7" />
            <text fill={T.violet} fontSize="10" fontWeight="700" textAnchor="middle" x={a.x + 135} y="108">kcal</text>
            <circle cx={a.x + 187} cy="105" fill="#ff6b6b" r="8" />
            <path d={`M${a.x + 187} 97c1-3 4-4 6-3`} fill="none" stroke="#3aa76d" strokeLinecap="round" strokeWidth="1.6" />
          </g>
          {/* 2: trend line */}
          <g aria-hidden="true">
            <path d={`M${b.x + 10} 80L${b.x + 86} 98`} fill="none" stroke="#5b8def" strokeLinecap="round" strokeWidth="2" />
            <path d={`M${b.x + 10} 80L${b.x + 86} 98V112H${b.x + 10}z`} fill="#5b8def" opacity="0.15" />
            <circle cx={b.x + 86} cy="98" fill="#fff" r="3.5" stroke="#5b8def" strokeWidth="1.6" />
            <text fill={T.label} fontSize="7" x={b.x + 10} y="126">신고 정보 공개</text>
          </g>
          {/* 3: badge */}
          <g aria-hidden="true">
            <text fill={T.violet} fontSize="10" fontWeight="700" x={c.x + 10} y="110">식약처</text>
            <text fill={T.label} fontSize="7" x={c.x + 10} y="122">고시 원료</text>
            <circle cx={c.x + 84} cy="112" fill="#ffeee6" r="12" />
            <path d={`M${c.x + 78} 113c2-7 9-9 12-8-1 6-5 10-12 8z`} fill="#3aa76d" />
            <circle cx={c.x + 94} cy="122" fill={T.value} r="5" />
            <text fill="#fff" fontSize="6" fontWeight="700" textAnchor="middle" x={c.x + 94} y="124">!</text>
          </g>
          {/* 4: sparkline */}
          <g aria-hidden="true">
            {[72, 95, 118].map((y) => (
              <line key={y} stroke="#eef0f4" strokeWidth="1" x1={d.x + 10} x2={d.x + 200} y1={y} y2={y} />
            ))}
            <text fill="#c7cbd3" fontSize="6" x={d.x + 206} y="74">많음</text>
            <text fill="#c7cbd3" fontSize="6" x={d.x + 206} y="120">적음</text>
            <polyline
              fill="none"
              points={[10, 116, 24, 113, 38, 115, 52, 104, 60, 110, 70, 88, 80, 106, 92, 100, 104, 80, 114, 104, 126, 96, 138, 108, 150, 90, 162, 100, 176, 94, 190, 104, 200, 98]
                .map((v, k) => (k % 2 ? v : d.x + v))
                .join(' ')}
              stroke={T.teal}
              strokeLinejoin="round"
              strokeWidth="1.6"
            />
            <circle cx={d.x + 150} cy="90" fill="#ff8a3d" r="3" />
          </g>
          {/* 5: progress */}
          <g aria-hidden="true">
            <rect fill="#5d616f" height="16" rx="8" width="76" x={e.x + 10} y="84" />
            <text fill="#fff" fontSize="7.5" fontWeight="700" x={e.x + 18} y="95">출처 링크 포함</text>
            <rect fill={T.soft} height="8" rx="4" width="74" x={e.x + 10} y="112" />
            <rect fill="#b9a6f7" height="8" rx="4" width="56" x={e.x + 10} y="112" />
          </g>
        </g>
      </svg>
    </div>
  )
}
