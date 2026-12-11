'use client'

import { useMemo, useState } from 'react'

type Ex = { slug: string; name: string; category: string; met: { light: number; moderate: number; vigorous: number } }

// MET calculator, runs in the browser: kcal = MET × 3.5 × kg × min ÷ 200.
export function WorkoutCalc({ items, initial }: { items: Ex[]; initial?: string }) {
  const [slug, setSlug] = useState(initial ?? items[0]?.slug)
  const [kg, setKg] = useState(60)
  const [min, setMin] = useState(30)
  const [level, setLevel] = useState<'light' | 'moderate' | 'vigorous'>('moderate')
  const ex = items.find((e) => e.slug === slug) ?? items[0]
  const kcal = useMemo(() => (ex ? (ex.met[level] * 3.5 * kg * min) / 200 : 0), [ex, level, kg, min])
  return (
    <div className="d-form">
      <div className="d-grid2">
        <label>
          운동
          <select onChange={(e) => setSlug(e.target.value)} value={slug}>
            {items.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.category} · {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          강도
          <select onChange={(e) => setLevel(e.target.value as typeof level)} value={level}>
            <option value="light">가볍게 (MET {ex?.met.light})</option>
            <option value="moderate">보통 (MET {ex?.met.moderate})</option>
            <option value="vigorous">힘차게 (MET {ex?.met.vigorous})</option>
          </select>
        </label>
        <label>
          체중(kg)
          <input inputMode="decimal" max={200} min={20} onChange={(e) => setKg(Number(e.target.value) || 0)} type="number" value={kg} />
        </label>
        <label>
          시간(분)
          <input inputMode="numeric" max={600} min={1} onChange={(e) => setMin(Number(e.target.value) || 0)} type="number" value={min} />
        </label>
      </div>
      <dl className="d-tiles">
        <div className="is-ok">
          <dt>소모 칼로리(추정)</dt>
          <dd>
            {Math.round(kcal).toLocaleString('ko-KR')}
            <small>kcal</small>
          </dd>
        </div>
        <div>
          <dt>밥 한 공기(약 300kcal) 기준</dt>
          <dd>
            {(kcal / 300).toFixed(1)}
            <small>공기</small>
          </dd>
        </div>
      </dl>
    </div>
  )
}
