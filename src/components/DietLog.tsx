'use client'

import { useState } from 'react'

type Entry = { id: number; title: string; day: string; data: { meal: string; kcal: number; carb: number; protein: number; fat: number } | null }
type Found = { code: string; name: string; serving: string; kcal: number; carb: number; protein: number; fat: number }
const MEALS = ['아침', '점심', '저녁', '간식']
const today = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)

// 식단 기록: 음식 검색 → 끼니 선택 → 저장(member_items kind=diet), 끼니별·하루 합계.
export function DietLog({ initial }: { initial: Entry[] }) {
  const [entries, setEntries] = useState(initial)
  const [day, setDay] = useState(today())
  const [meal, setMeal] = useState('점심')
  const [found, setFound] = useState<Found[]>([])
  const list = entries.filter((e) => e.day === day)
  const sum = (rows: Entry[], k: 'kcal' | 'carb' | 'protein' | 'fat') => Math.round(rows.reduce((a, e) => a + (e.data?.[k] ?? 0), 0) * 10) / 10
  return (
    <div className="d-form">
      <div className="d-grid2">
        <label>
          날짜
          <input onChange={(e) => setDay(e.target.value)} type="date" value={day} />
        </label>
        <label>
          끼니
          <select onChange={(e) => setMeal(e.target.value)} value={meal}>
            {MEALS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        음식 검색
        <input
          onChange={async (e) => {
            const q = e.target.value.trim()
            if (q.length < 1) return setFound([])
            const res = await fetch(`/data/search?type=food&q=${encodeURIComponent(q)}`)
            setFound(((await res.json()) as { items: Found[] }).items)
          }}
          placeholder="예: 김밥"
          type="search"
        />
      </label>
      {found.length ? (
        <ul className="d-list">
          {found.map((f) => (
            <li key={f.code}>
              <button
                className="d-list__btn"
                onClick={async () => {
                  const data = { meal, kcal: f.kcal, carb: f.carb, protein: f.protein, fat: f.fat }
                  const res = await fetch('/my/api/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'diet', ref: f.code, title: f.name, day, data }) })
                  const body = (await res.json()) as { id?: number }
                  setEntries([{ id: body.id ?? Date.now(), title: f.name, day, data }, ...entries])
                  setFound([])
                }}
                type="button"
              >
                <b>{f.name}</b> <small>{f.serving} · {f.kcal}kcal · 탄 {f.carb}g · 단 {f.protein}g · 지 {f.fat}g</small>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <dl className="d-tiles">
        <div>
          <dt>{day} 합계</dt>
          <dd>
            {sum(list, 'kcal')}
            <small>kcal</small>
          </dd>
        </div>
        <div>
          <dt>탄수화물</dt>
          <dd>
            {sum(list, 'carb')}
            <small>g</small>
          </dd>
        </div>
        <div>
          <dt>단백질</dt>
          <dd>
            {sum(list, 'protein')}
            <small>g</small>
          </dd>
        </div>
        <div>
          <dt>지방</dt>
          <dd>
            {sum(list, 'fat')}
            <small>g</small>
          </dd>
        </div>
      </dl>
      {MEALS.map((m) => {
        const rows = list.filter((e) => e.data?.meal === m)
        if (!rows.length) return null
        return (
          <div key={m}>
            <b>
              {m} · {sum(rows, 'kcal')}kcal
            </b>
            <ul className="d-list">
              {rows.map((e) => (
                <li key={e.id}>
                  <div>
                    <span>{e.title}</span>
                    <button
                      className="d-list__side"
                      onClick={async () => {
                        await fetch('/my/api/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ remove: e.id }) })
                        setEntries(entries.filter((x) => x.id !== e.id))
                      }}
                      type="button"
                    >
                      삭제
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
