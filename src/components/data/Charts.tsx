import Link from 'next/link'

import { fmt } from '@/lib/data/format'

// Server-rendered SVG charts: no client JS, readable without login (명세 §7: 탄단지 도넛 공개).

export function MacroDonut({ carb, protein, fat, kcal, size = 180 }: { carb: number | null; protein: number | null; fat: number | null; kcal?: number | null; size?: number }) {
  const parts = [
    { label: '탄수화물', kcal: (carb ?? 0) * 4, g: carb, color: 'var(--c-carb)' },
    { label: '단백질', kcal: (protein ?? 0) * 4, g: protein, color: 'var(--c-protein)' },
    { label: '지방', kcal: (fat ?? 0) * 9, g: fat, color: 'var(--c-fat)' },
  ]
  const total = parts.reduce((a, p) => a + p.kcal, 0)
  if (!total) return null
  const r = 70
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <figure className="d-donut">
      <svg aria-label={`탄수화물·단백질·지방 열량 비율: ${parts.map((p) => `${p.label} ${Math.round((p.kcal / total) * 100)}%`).join(', ')}`} height={size} role="img" viewBox="0 0 200 200" width={size}>
        <circle cx="100" cy="100" fill="none" r={r} stroke="var(--surface)" strokeWidth="34" />
        {parts.map((p) => {
          const len = (p.kcal / total) * c
          const el = <circle cx="100" cy="100" fill="none" key={p.label} r={r} stroke={p.color} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} strokeWidth="34" transform="rotate(-90 100 100)" />
          offset += len
          return el
        })}
        <text fontSize="30" fontWeight="800" textAnchor="middle" x="100" y="102">
          {kcal != null ? fmt(kcal, 0) : ''}
        </text>
        <text fill="var(--muted)" fontSize="15" textAnchor="middle" x="100" y="124">
          kcal
        </text>
      </svg>
      <figcaption>
        <ul className="d-legend">
          {parts.map((p) => (
            <li key={p.label}>
              <i style={{ background: p.color }} />
              {p.label} <b>{Math.round((p.kcal / total) * 100)}%</b> <small>{fmt(p.g)}g</small>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}

export type BarRow = { label: string; value: number | null; unit: string; pct: number | null; href?: string; note?: string }

// % of a reference (1일 기준치·권장량). Bars cap at 100% width; the number keeps the true percentage.
export function PctBars({ rows, refLabel = '1일 기준치' }: { rows: BarRow[]; refLabel?: string }) {
  return (
    <ul aria-label={`${refLabel} 대비 비율`} className="d-bars">
      {rows.map((row) => {
        const pct = row.pct ?? 0
        const tone = pct >= 100 ? 'is-high' : pct >= 30 ? 'is-mid' : ''
        const label = row.href ? <Link href={row.href}>{row.label}</Link> : row.label
        return (
          <li className={tone} key={row.label}>
            <span className="d-bars__label">{label}</span>
            <span className="d-bars__value">
              {fmt(row.value)}
              {row.unit}
            </span>
            <span aria-hidden="true" className="d-bars__track">
              <span className="d-bars__fill" style={{ width: `${Math.min(100, Math.max(row.pct == null ? 0 : 1.5, pct))}%` }} />
            </span>
            <span className="d-bars__pct">{row.pct == null ? '-' : `${fmt(pct, 0)}%`}</span>
          </li>
        )
      })}
    </ul>
  )
}

// Horizontal ranking bars (e.g. foods richest in a nutrient).
export function RankBars({ items, unit }: { items: { label: string; value: number; href?: string; sub?: string }[]; unit: string }) {
  const max = Math.max(...items.map((i) => i.value), 0) || 1
  return (
    <ol className="d-rank">
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`}>
          <span className="d-rank__no">{index + 1}</span>
          <span className="d-rank__label">
            {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
            {item.sub ? <small>{item.sub}</small> : null}
          </span>
          <span aria-hidden="true" className="d-rank__track">
            <span style={{ width: `${(item.value / max) * 100}%` }} />
          </span>
          <span className="d-rank__value">
            {fmt(item.value)}
            {unit}
          </span>
        </li>
      ))}
    </ol>
  )
}

// One nutrient's reference scale: 평균필요량 · 권장/충분 · 상한, with an optional "you" marker.
export function IntakeScale({ ear, target, ul, unit, value, targetLabel = '권장섭취량' }: { ear?: number | null; target?: number | null; ul?: number | null; unit: string; value?: number | null; targetLabel?: string }) {
  const top = Math.max(ul ?? 0, (target ?? 0) * 1.6, value ?? 0, ear ?? 0) || 1
  const x = (v: number) => `${Math.min(100, (v / top) * 100)}%`
  return (
    <div aria-label={`${targetLabel} ${fmt(target)}${unit}${ul ? `, 상한 ${fmt(ul)}${unit}` : ''}`} className="d-scale" role="img">
      <div className="d-scale__track">
        {target ? <span className="d-scale__ok" style={{ left: x(ear ?? target * 0.75), width: `calc(${x(ul ?? top)} - ${x(ear ?? target * 0.75)})` }} /> : null}
        {ul ? <span className="d-scale__over" style={{ left: x(ul) }} /> : null}
        {value != null ? <span className="d-scale__you" style={{ left: x(value) }} /> : null}
      </div>
      <div className="d-scale__marks">
        {ear ? (
          <span style={{ left: x(ear) }}>
            평균필요 {fmt(ear)}
            {unit}
          </span>
        ) : null}
        {target ? (
          <span className="is-target" style={{ left: x(target) }}>
            {targetLabel} {fmt(target)}
            {unit}
          </span>
        ) : null}
        {ul ? (
          <span className="is-ul" style={{ left: x(ul) }}>
            상한 {fmt(ul)}
            {unit}
          </span>
        ) : null}
      </div>
    </div>
  )
}

export function StatTiles({ items }: { items: { label: string; value: string; sub?: string; tone?: 'warn' | 'ok' }[] }) {
  return (
    <dl className="d-tiles">
      {items.map((item) => (
        <div className={item.tone ? `is-${item.tone}` : undefined} key={item.label}>
          <dt>{item.label}</dt>
          <dd>
            {item.value}
            {item.sub ? <small>{item.sub}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// Minutes bars for "같은 칼로리를 쓰려면".
export function MinuteBars({ items }: { items: { name: string; minutes: number; href: string }[] }) {
  const max = Math.max(...items.map((i) => i.minutes), 1)
  return (
    <ul className="d-minutes">
      {items.map((item) => (
        <li key={item.name}>
          <Link href={item.href}>{item.name}</Link>
          <span aria-hidden="true">
            <span style={{ width: `${(item.minutes / max) * 100}%` }} />
          </span>
          <b>{fmt(item.minutes, 0)}분</b>
        </li>
      ))}
    </ul>
  )
}
