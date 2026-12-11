'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import { judge, kdriForRef, toKeyUnit } from '@/lib/data/score.mjs'

type Declared = { label: string; slug: string | null; key: string | null; amount: number; unit: string; daily: number | null }
type Prod = { id: string; name: string; company: string | null; risk: boolean; intake: string | null; declared: Declared[] }
type Ref = { nameKo: string; unit: string; kdri: unknown[]; interactions: { drug: string; gistKo: string; source: string; url: string }[]; cautions: string[] }

const CONCERNS = ['피로', '눈 건강', '장 건강', '면역', '뼈·관절', '피부', '혈압·혈당', '수면·스트레스', '간 건강', '체중 관리']
const STATES = ['흡연', '잦은 음주', '규칙적 운동', '채식 위주', '야근·교대근무', '해당 없음']
const MEDS: { label: string; words: string[] }[] = [
  { label: '항응고제(와파린 등)', words: ['warfarin', 'anticoagul', '와파린', '항응고'] },
  { label: '혈압약', words: ['antihypertens', 'blood pressure', 'ace inhibitor', '혈압', '이뇨'] },
  { label: '당뇨약', words: ['diabet', 'metformin', '당뇨', '혈당'] },
  { label: '갑상선약', words: ['levothyroxine', 'thyroid', '갑상선'] },
  { label: '항생제', words: ['antibiotic', 'quinolone', 'tetracycline', '항생'] },
  { label: '위산억제제', words: ['proton pump', 'ppi', 'h2', '위산'] },
  { label: '피임약·호르몬제', words: ['contracept', 'estrogen', '피임', '호르몬'] },
  { label: '항암 치료 중', words: ['chemotherapy', 'radiation', '항암'] },
]
const STEPS = ['나이', '성별', '임신·수유', '건강고민', '생활 습관', '복용 중인 약', '영양제 담기', '하루 섭취량']
const STATUS: Record<string, { label: string; tone: string }> = { low: { label: '부족', tone: 'is-warn' }, ok: { label: '최적', tone: 'is-ok' }, near: { label: '상한 근접', tone: 'is-warn' }, over: { label: '주의(상한 초과)', tone: 'is-bad' }, unknown: { label: '기준 없음', tone: 'is-gray' } }
const TIMING: [RegExp, string][] = [
  [/^vit(A|D|E|K)_|omega|epa|dha/i, '기름에 녹는 성분이라 식사 직후(지방이 있는 식사)에 먹으면 흡수가 좋아요.'],
  [/^iron/, '철은 공복이 흡수가 좋지만 속이 불편하면 식후로. 칼슘·커피·차와는 2시간 띄우세요.'],
  [/^calcium/, '칼슘은 한 번에 500mg 이하로 나눠 식후에. 철·아연과는 시간을 띄우세요.'],
  [/^magnesium/, '마그네슘은 저녁 식후에 먹는 경우가 많아요. 설사가 나면 양을 줄이세요.'],
  [/^(vitB|thiamin|riboflavin|niacin|vitC|folate)/i, '수용성 비타민은 아침·점심 식후에 나눠 먹으면 좋아요.'],
]

export function Analysis({ initialAdd }: { initialAdd?: string }) {
  const [step, setStep] = useState(0)
  const [age, setAge] = useState(35)
  const [sex, setSex] = useState<'M' | 'F'>('F')
  const [life, setLife] = useState<'pregnant' | 'lactating' | null>(null)
  const [concerns, setConcerns] = useState<string[]>([])
  const [states, setStates] = useState<string[]>([])
  const [meds, setMeds] = useState<string[]>([])
  const [cart, setCart] = useState<(Prod & { times: number })[]>([])
  const [found, setFound] = useState<Prod[]>([])
  const [refs, setRefs] = useState<Record<string, Ref> | null>(null)
  const [saved, setSaved] = useState('')
  const done = step >= STEPS.length

  useEffect(() => {
    fetch('/data/refs').then((r) => r.json() as Promise<Record<string, Ref>>).then(setRefs).catch(() => setRefs({}))
  }, [])
  useEffect(() => {
    if (!initialAdd) return
    fetch(`/data/search?type=product&q=${encodeURIComponent(initialAdd)}`)
      .then((r) => r.json() as Promise<{ items: Prod[] }>)
      .then((d) => {
        const p = d.items.find((x) => x.id === initialAdd)
        if (p) setCart([{ ...p, times: 1 }])
      })
      .catch((): void => undefined)
  }, [initialAdd])

  const report = useMemo(() => {
    if (!refs) return []
    const totals = new Map<string, { amount: number; from: string[] }>()
    for (const p of cart) {
      for (const d of p.declared) {
        if (!d.key || d.daily == null) continue
        const v = toKeyUnit(d.daily * p.times, d.unit, d.key)
        if (v == null) continue
        const t = totals.get(d.key) ?? { amount: 0, from: [] }
        t.amount += v
        t.from.push(p.name)
        totals.set(d.key, t)
      }
    }
    return [...totals.entries()].map(([key, t]) => {
      const ref = refs[key]
      const k = ref ? kdriForRef(ref, sex, age, sex === 'F' ? life : null) : null
      return { key, name: ref?.nameKo ?? key, unit: ref?.unit ?? '', ...t, j: judge(t.amount, k) }
    })
  }, [refs, cart, sex, age, life])

  const warnings = useMemo(() => {
    if (!refs) return []
    const chosen = MEDS.filter((m) => meds.includes(m.label))
    const out: { name: string; text: string; source: string; url: string }[] = []
    for (const r of report) {
      for (const it of refs[r.key]?.interactions ?? []) {
        const hay = `${it.drug} ${it.gistKo}`.toLowerCase()
        if (chosen.some((m) => m.words.some((w) => hay.includes(w.toLowerCase())))) out.push({ name: r.name, text: `${it.drug}: ${it.gistKo}`, source: it.source, url: it.url })
      }
    }
    return out
  }, [refs, report, meds])

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const chips = (opts: string[], list: string[], set: (v: string[]) => void) => (
    <div className="d-seg">
      {opts.map((o) => (
        <button aria-pressed={list.includes(o)} key={o} onClick={() => toggle(list, set, o)} type="button">
          {o}
        </button>
      ))}
    </div>
  )

  return (
    <div className="d-analysis">
      <ol aria-label="진행 단계" className="d-steps">
        {STEPS.map((s, i) => (
          <li className={i === step ? 'is-on' : i < step ? 'is-done' : undefined} key={s}>
            <button onClick={() => setStep(i)} type="button">
              {i + 1}. {s}
            </button>
          </li>
        ))}
      </ol>
      {!done ? (
        <section className="d-card">
          <h2>
            {step + 1}/{STEPS.length} · {STEPS[step]}
          </h2>
          {step === 0 ? (
            <label className="d-form">
              만 나이
              <input max={100} min={1} onChange={(e) => setAge(Number(e.target.value) || 0)} type="number" value={age} />
            </label>
          ) : null}
          {step === 1 ? (
            <div className="d-seg">
              {(['F', 'M'] as const).map((s) => (
                <button aria-pressed={sex === s} key={s} onClick={() => setSex(s)} type="button">
                  {s === 'F' ? '여성' : '남성'}
                </button>
              ))}
            </div>
          ) : null}
          {step === 2 ? (
            sex === 'F' ? (
              <div className="d-seg">
                {([null, 'pregnant', 'lactating'] as const).map((l) => (
                  <button aria-pressed={life === l} key={String(l)} onClick={() => setLife(l)} type="button">
                    {l === null ? '해당 없음' : l === 'pregnant' ? '임신 중' : '수유 중'}
                  </button>
                ))}
              </div>
            ) : (
              <p className="d-note">남성은 이 단계를 건너뛰어요.</p>
            )
          ) : null}
          {step === 3 ? chips(CONCERNS, concerns, setConcerns) : null}
          {step === 4 ? chips(STATES, states, setStates) : null}
          {step === 5 ? chips(MEDS.map((m) => m.label), meds, setMeds) : null}
          {step === 6 ? (
            <div className="d-form">
              <label>
                제품명·회사명으로 찾기
                <input
                  onChange={async (e) => {
                    const q = e.target.value.trim()
                    if (q.length < 2) return setFound([])
                    const res = await fetch(`/data/search?type=product&q=${encodeURIComponent(q)}`)
                    setFound(((await res.json()) as { items: Prod[] }).items)
                  }}
                  placeholder="예: 비타민D, 오메가3, 종근당"
                  type="search"
                />
              </label>
              <ul className="d-list">
                {found.map((p) => (
                  <li key={p.id}>
                    <button className="d-list__btn" onClick={() => !cart.some((c) => c.id === p.id) && setCart([...cart, { ...p, times: 1 }])} type="button">
                      <b>{p.name}</b> <small>{p.company} · 함량 표기 {p.declared.filter((d) => d.daily != null).length}종{p.risk ? ' · ⚠ 위해·회수 이력' : ''}</small>
                    </button>
                  </li>
                ))}
              </ul>
              <p>
                <b>담은 제품 {cart.length}개</b>
              </p>
              <ul className="d-chips">
                {cart.map((c) => (
                  <li key={c.id}>
                    <button className="d-chipbtn" onClick={() => setCart(cart.filter((x) => x.id !== c.id))} type="button">
                      {c.name} ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {step === 7 ? (
            <div className="d-form">
              {cart.length ? (
                cart.map((c) => (
                  <label key={c.id}>
                    {c.name} <small style={{ fontWeight: 500, color: 'var(--muted)' }}>{c.intake ?? ''}</small>
                    <select onChange={(e) => setCart(cart.map((x) => (x.id === c.id ? { ...x, times: Number(e.target.value) } : x)))} value={c.times}>
                      <option value={0.5}>표시량의 절반</option>
                      <option value={1}>표시된 1일 섭취량대로</option>
                      <option value={2}>표시량의 2배</option>
                    </select>
                  </label>
                ))
              ) : (
                <p className="d-note">담은 제품이 없어요. 이전 단계에서 제품을 담아 주세요.</p>
              )}
            </div>
          ) : null}
          <div className="d-btns">
            {step > 0 ? (
              <button className="d-btn is-gray" onClick={() => setStep(step - 1)} type="button">
                이전
              </button>
            ) : null}
            <button className="d-btn" onClick={() => setStep(step + 1)} type="button">
              {step === STEPS.length - 1 ? '리포트 보기' : '다음'}
            </button>
          </div>
        </section>
      ) : (
        <section className="d-card">
          <h2>
            <em>{sex === 'F' ? '여성' : '남성'} {age}세</em>
            {life ? ` · ${life === 'pregnant' ? '임신 중' : '수유 중'}` : ''} 영양제 조합 리포트
          </h2>
          {report.length ? (
            <div className="d-tablewrap">
              <table className="d-table">
                <thead>
                  <tr>
                    <th>성분</th>
                    <th className="num">하루 합계</th>
                    <th className="num">권장(충분)</th>
                    <th className="num">상한</th>
                    <th>판정</th>
                  </tr>
                </thead>
                <tbody>
                  {report.map((r) => (
                    <tr key={r.key}>
                      <th scope="row">{r.name}</th>
                      <td className="num">
                        {Math.round(r.amount * 100) / 100}
                        {r.unit}
                      </td>
                      <td className="num">{r.j.target ?? '-'}</td>
                      <td className="num">{r.j.ul ?? '-'}</td>
                      <td>
                        <ul className="d-badges" style={{ margin: 0 }}>
                          <li className={STATUS[r.j.status].tone}>
                            {STATUS[r.j.status].label}
                            {r.j.pct != null ? ` ${Math.round(r.j.pct)}%` : ''}
                          </li>
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="d-note">함량을 숫자로 읽을 수 있는 성분이 없어요. 다른 제품을 담아 보세요.</p>
          )}
          {warnings.length ? (
            <div className="d-sec">
              <h2>복용약과 같이 먹을 때 주의</h2>
              <ul className="d-claims is-caution">
                {warnings.map((w) => (
                  <li key={w.text}>
                    <b>{w.name}</b> · {w.text}{' '}
                    <a href={w.url} rel="noopener" target="_blank">
                      ({w.source})
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : meds.length ? (
            <p className="d-note">고른 약과 관련해 출처 문헌에 적힌 상호작용은 찾지 못했어요. 그래도 복용 전 약사와 상의하세요.</p>
          ) : null}
          <div className="d-sec">
            <h2>섭취 시간 제안</h2>
            <ul className="d-claims">
              {TIMING.filter(([re]) => report.some((r) => re.test(r.key))).map(([, text]) => (
                <li key={text}>{text}</li>
              ))}
              <li>같은 성분이 여러 제품에 겹치면 한 제품을 빼는 것부터 고려하세요.</li>
            </ul>
          </div>
          <div className="d-btns">
            <button className="d-btn is-gray" onClick={() => setStep(0)} type="button">
              처음부터 다시
            </button>
            <button
              className="d-btn"
              onClick={async () => {
                const res = await fetch('/my/api/items', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ kind: 'report', title: `${sex === 'F' ? '여성' : '남성'} ${age}세 · 제품 ${cart.length}개`, data: { age, sex, life, concerns, states, meds, cart: cart.map((c) => ({ id: c.id, name: c.name, times: c.times })), report: report.map((r) => ({ key: r.key, amount: r.amount, status: r.j.status })) } }),
                })
                setSaved(res.status === 401 ? 'login' : res.ok ? 'ok' : 'error')
              }}
              type="button"
            >
              리포트 저장
            </button>
          </div>
          {saved === 'login' ? (
            <p className="d-note">
              저장하려면 <Link href="/login?next=/analysis">로그인</Link>해 주세요.
            </p>
          ) : saved === 'ok' ? (
            <p className="d-note">
              저장했어요. <Link href="/my#reports">내 건강 기록</Link>에서 볼 수 있어요.
            </p>
          ) : null}
        </section>
      )}
    </div>
  )
}
