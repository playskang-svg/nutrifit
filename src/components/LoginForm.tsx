'use client'

import { useState } from 'react'

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="d-form"
      onSubmit={async (event) => {
        event.preventDefault()
        setBusy(true)
        setError('')
        const data = Object.fromEntries(new FormData(event.currentTarget).entries())
        const res = await fetch('/auth/email', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, mode }) })
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setBusy(false)
        if (!res.ok) return setError(body.error ?? '다시 시도해 주세요.')
        window.location.href = next
      }}
      style={{ textAlign: 'left' }}
    >
      <div className="d-seg" role="tablist">
        <button aria-pressed={mode === 'login'} onClick={() => setMode('login')} type="button">
          이메일 로그인
        </button>
        <button aria-pressed={mode === 'signup'} onClick={() => setMode('signup')} type="button">
          이메일 가입
        </button>
      </div>
      {mode === 'signup' ? (
        <label>
          닉네임
          <input maxLength={20} name="nickname" />
        </label>
      ) : null}
      <label>
        이메일
        <input autoComplete="email" name="email" required type="email" />
      </label>
      <label>
        비밀번호 (8자 이상)
        <input autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} name="password" required type="password" />
      </label>
      {error ? (
        <p className="d-alert" role="alert">
          {error}
        </p>
      ) : null}
      <button className="d-btn" disabled={busy} type="submit">
        {mode === 'signup' ? '가입하고 시작하기' : '로그인'}
      </button>
    </form>
  )
}
