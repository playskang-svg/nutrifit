'use client'

import { useState } from 'react'

import type { InquiryType } from '@/lib/partnership'

export function PartnershipForm({ type }: { type: InquiryType }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  if (state === 'done')
    return (
      <div className="p-first">
        <b>문의가 접수됐어요</b>
        <p style={{ margin: 0, color: 'var(--muted)' }}>남겨 주신 이메일로 영업일 기준 3일 안에 답변드릴게요.</p>
      </div>
    )
  return (
    <form
      className="d-form"
      onSubmit={async (event) => {
        event.preventDefault()
        setState('sending')
        const data = Object.fromEntries(new FormData(event.currentTarget).entries())
        try {
          const res = await fetch('/partnership/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, type: type.value }) })
          const body = (await res.json().catch(() => ({}))) as { error?: string }
          if (!res.ok) throw new Error(body.error ?? '접수하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
          setState('done')
        } catch (error) {
          setMessage((error as Error).message)
          setState('error')
        }
      }}
    >
      <label>
        회사(기관)명 *
        <input autoComplete="organization" maxLength={80} name="company" required />
      </label>
      <div className="d-grid2">
        <label>
          담당자 이름 *
          <input autoComplete="name" maxLength={40} name="contact_name" required />
        </label>
        <label>
          연락처
          <input autoComplete="tel" inputMode="tel" maxLength={30} name="phone" />
        </label>
      </div>
      <label>
        이메일 *
        <input autoComplete="email" maxLength={120} name="email" required type="email" />
      </label>
      {type.questions.map((q) =>
        q.options ? (
          <label key={q.name}>
            {q.label}
            <select defaultValue="" name={`q_${q.name}`}>
              <option disabled value="">
                선택해 주세요
              </option>
              {q.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ) : (
          <label key={q.name}>
            {q.label}
            <input maxLength={120} name={`q_${q.name}`} />
          </label>
        ),
      )}
      <div className="d-grid2">
        <label>
          예산
          <select defaultValue="" name="budget">
            <option value="">미정</option>
            <option>100만 원 미만</option>
            <option>100~500만 원</option>
            <option>500~2,000만 원</option>
            <option>2,000만 원 이상</option>
          </select>
        </label>
        <label>
          희망 일정
          <input maxLength={60} name="schedule" placeholder="예: 2027년 1월 시작" />
        </label>
      </div>
      <label>
        문의 내용 *
        <textarea maxLength={3000} name="message" required rows={7} />
      </label>
      <label aria-hidden="true" className="d-hp">
        웹사이트
        <input autoComplete="off" name="website" tabIndex={-1} />
      </label>
      <label className="d-check">
        <input name="agree" required type="checkbox" value="1" />
        <span>
          (필수) 개인정보 수집·이용에 동의합니다. 수집 항목: 회사명, 담당자 이름, 이메일, 연락처 / 목적: 제휴 문의 답변 / 보유 기간: 문의 처리 후 1년
        </span>
      </label>
      {state === 'error' ? (
        <p className="d-alert" role="alert">
          {message}
        </p>
      ) : null}
      <button className="d-btn" disabled={state === 'sending'} type="submit">
        {state === 'sending' ? '보내는 중…' : '문의 보내기'}
      </button>
    </form>
  )
}
