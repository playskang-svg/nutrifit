import { redirect } from 'next/navigation'

import { LoginForm } from '@/components/LoginForm'
import { authEnv } from '@/lib/auth'
import { pageMeta } from '@/lib/seo'

const LOGIN_ENABLED = false

export const dynamic = 'force-dynamic'
export const metadata = { ...pageMeta({ title: '로그인', description: '카카오·네이버·이메일로 로그인하고 내 영양제와 식단을 저장하세요.', path: '/login' }), robots: { index: false, follow: true } }

const ERRORS: Record<string, string> = {
  'kakao-soon': '카카오 로그인은 준비 중이에요. 이메일로 먼저 가입해 주세요.',
  'naver-soon': '네이버 로그인은 준비 중이에요. 이메일로 먼저 가입해 주세요.',
  state: '로그인 요청이 만료됐어요. 다시 시도해 주세요.',
  denied: '로그인을 취소했어요.',
  oauth: '로그인 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.',
  closed: '탈퇴한 계정이에요.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  // Login is off: every feature works without an account. Old links land on the home page.
  if (!LOGIN_ENABLED) redirect('/')
  const { next, error } = await searchParams
  const [kakao, naver] = await Promise.all([authEnv('KAKAO_REST_KEY'), authEnv('NAVER_CLIENT_ID')])
  const n = next && next.startsWith('/') && !next.startsWith('//') ? next : '/my'
  return (
    <div className="d-detail" style={{ maxWidth: 480 }}>
      <section className="d-card" style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>뉴트리핏 시작하기</h1>
        <p className="d-sec__lead" style={{ margin: '0 0 24px' }}>
          내 영양제·분석 리포트·식단을 저장할 수 있어요.
        </p>
        {error && ERRORS[error] ? (
          <p className="d-alert" role="alert">
            {ERRORS[error]}
          </p>
        ) : null}
        <div className="d-form">
          <a className="d-btn" href={`/auth/kakao?next=${encodeURIComponent(n)}`} style={{ background: '#FEE500', color: '#191919' }}>
            카카오로 시작하기{kakao ? '' : ' (준비 중)'}
          </a>
          <a className="d-btn" href={`/auth/naver?next=${encodeURIComponent(n)}`} style={{ background: '#03C75A' }}>
            네이버로 시작하기{naver ? '' : ' (준비 중)'}
          </a>
        </div>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '28px 0' }} />
        <LoginForm next={n} />
      </section>
    </div>
  )
}
