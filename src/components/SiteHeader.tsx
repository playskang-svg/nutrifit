'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { MENU_TREE, SEARCH_TARGETS, type SearchTarget } from '@/lib/menu'

type Item = { id?: string | null; label: string; url: string }

const targetFor = (path: string): SearchTarget =>
  path.startsWith('/food-gallery') ? 'glucose' : path.startsWith('/foods') || path.startsWith('/workout') ? 'food' : path.startsWith('/columns') || path.startsWith('/health') || path.startsWith('/qna') ? 'column' : 'supplement'

const TALK = (
  <svg aria-hidden="true" height="24" viewBox="0 0 24 24" width="24">
    <path d="M12 4C6.9 4 3 7.1 3 11c0 2.5 1.6 4.6 4 5.9l-1 3.6 4.1-2.7c.6.1 1.2.1 1.9.1 5.1 0 9-3.1 9-7s-3.9-7-9-7z" fill="#191919" />
  </svg>
)
const LENS = (
  <svg aria-hidden="true" height="17" viewBox="0 0 24 24" width="17">
    <circle cx="11" cy="11" fill="none" r="7" stroke="currentColor" strokeWidth="2" />
    <path d="M16.5 16.5L21 21" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
  </svg>
)

// Word mark (84x22 in the header, 107x28 in the footer). Our own drawing.
export function Wordmark({ width = 84, height = 22, color = '#101219' }: { width?: number; height?: number; color?: string }) {
  return (
    <svg aria-hidden="true" height={height} viewBox="0 0 84 22" width={width}>
      <rect fill="#6C2FF2" height="22" rx="6" width="22" />
      <path d="M6 15.5V7l5 5.5L16 7v8.5" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
      <circle cx="17.5" cy="4.6" fill="#FFEA8D" r="2" />
      <text fill={color} fontFamily="Pretendard Variable, Pretendard, sans-serif" fontSize="16.5" fontWeight="800" letterSpacing="-0.6" x="26" y="16.5">
        뉴트리핏
      </text>
    </svg>
  )
}

// Header (72px): drawer with the full menu tree, search with a target switch (💊/🍽/📝/🩸), quick links, login.
export function SiteHeader({ items, siteName }: { items: Item[]; siteName: string }) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>('영양제')
  const pathname = usePathname() || '/'
  const [target, setTarget] = useState<SearchTarget>(() => targetFor(pathname))
  const [pick, setPick] = useState(false)
  const [me, setMe] = useState<{ nickname: string } | null>(null)
  const router = useRouter()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => setTarget(targetFor(pathname)), [pathname])
  useEffect(() => {
    fetch('/auth/me', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { member?: { nickname: string } | null } | null) => setMe(data?.member ?? null))
      .catch(() => setMe(null))
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  const current = SEARCH_TARGETS.find((t) => t.value === target) ?? SEARCH_TARGETS[0]
  const loginHref = `/login?next=${encodeURIComponent(pathname)}`

  return (
    <header className="site-header nf-header">
      <div className="nf-header__inner">
        <button aria-controls="nf-drawer" aria-expanded={open} aria-label="전체 메뉴 열기" className="nf-burger" onClick={() => setOpen(true)} type="button">
          <svg aria-hidden="true" className="nf-burger__icon" height="21" viewBox="0 0 27 21" width="27">
            <path d="M1.5 1.5h24M1.5 10.5h24M1.5 19.5h24" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3" />
          </svg>
        </button>
        <Link aria-label={`${siteName} 홈`} className="nf-logo nf-logo--side" href="/">
          <svg aria-hidden="true" height="28" viewBox="0 0 32 32" width="28">
            <rect fill="#6C2FF2" height="32" rx="9" width="32" />
            <path d="M9 22V10l7 8 7-8v12" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
            <circle cx="25" cy="7" fill="#FFEA8D" r="3" />
          </svg>
          <span>{siteName}</span>
        </Link>
        <Link aria-label={`${siteName} 홈`} className="nf-logo--center" href="/" tabIndex={-1}>
          <Wordmark />
        </Link>
        <div className="nf-search">
        <form
          className="nf-search__box"
          onSubmit={(event) => {
            event.preventDefault()
            const q = String(new FormData(event.currentTarget).get('q') ?? '').trim()
            router.push(q ? `${current.path}?q=${encodeURIComponent(q)}` : current.path)
          }}
          role="search"
        >
          <div className="nf-search__target">
            <button aria-expanded={pick} aria-label={`검색 대상: ${current.label}`} onClick={() => setPick((v) => !v)} type="button">
              <span aria-hidden="true">{current.emoji}</span>
              <i aria-hidden="true" />
            </button>
            {pick ? (
              <ul role="listbox">
                {SEARCH_TARGETS.map((t) => (
                  <li aria-selected={t.value === target} key={t.value} role="option">
                    <button
                      onClick={() => {
                        setTarget(t.value)
                        setPick(false)
                      }}
                      type="button"
                    >
                      {t.emoji} {t.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <label className="sr-only" htmlFor="nf-q">
            {current.placeholder}
          </label>
          <input autoComplete="off" id="nf-q" name="q" placeholder={current.placeholder} type="search" />
          <button aria-label="검색" className="nf-search__go" type="submit">
            {LENS}
          </button>
        </form>
        </div>
        <nav aria-label="바로가기" className="nf-quick">
          <Link className="nf-quick__partner" href="/partnership">
            제휴 문의
          </Link>
          <Link className="nf-quick__plain" href="/qna">
            건강 질문
          </Link>
          <Link className="nf-quick__point" href="/analysis">
            조합 분석기
          </Link>
          {me ? (
            <Link className="nf-login" href="/my">
              {TALK}
              {me.nickname || '내 정보'}
            </Link>
          ) : (
            <Link className="nf-login" href={loginHref}>
              {TALK}
              로그인
            </Link>
          )}
        </nav>
      </div>

      <div aria-hidden="true" className={open ? 'nf-backdrop is-open' : 'nf-backdrop'} onClick={() => setOpen(false)} />
      <aside aria-hidden={!open} aria-label="전체 메뉴" className={open ? 'nf-drawer is-open' : 'nf-drawer'} id="nf-drawer">
        <div className="nf-drawer__top">
          <Link className="nf-logo" href="/">
            <span>{siteName}</span>
          </Link>
          <button aria-label="메뉴 닫기" className="nf-close" onClick={() => setOpen(false)} type="button">
            ✕
          </button>
        </div>
        <div className="nf-drawer__me">
          {me ? (
            <>
              <b>{me.nickname || '회원'}님</b>
              <Link href="/my">내 영양제·식단</Link>
            </>
          ) : (
            <>
              <span>로그인하면 내 영양제와 식단을 저장할 수 있어요</span>
              <Link className="nf-login" href={loginHref}>
                {TALK}
                로그인·가입
              </Link>
            </>
          )}
        </div>
        <nav aria-label="빠른 메뉴" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '12px 16px' }}>
          <Link href="/nutrients/popular">🏆 인기 영양 성분 100</Link>
          <Link href="/hig">🩺 건강고민별 찾기</Link>
          <Link href="/analysis">🧪 영양제 조합 분석</Link>
          <Link href="/foods">🍽 음식 검색</Link>
          <Link href="/products">💊 제품 검색</Link>
          <Link href="/ranking">📊 객관 지표 랭킹</Link>
        </nav>
        <nav aria-label="전체 메뉴 목록">
          <ul className="nf-tree">
            {MENU_TREE.map((node, index) => (
              <li className={index === 0 ? 'is-cta' : undefined} key={node.label}>
                <div className="nf-tree__row">
                  <Link aria-current={pathname === node.href ? 'page' : undefined} href={node.href}>
                    {node.emoji ? <span aria-hidden="true">{node.emoji} </span> : null}
                    {node.label}
                    {node.badge ? <em>{node.badge}</em> : null}
                  </Link>
                  {node.children?.length ? (
                    <button
                      aria-expanded={expanded === node.label}
                      aria-label={`${node.label} 하위 메뉴 ${expanded === node.label ? '닫기' : '열기'}`}
                      onClick={() => setExpanded(expanded === node.label ? null : node.label)}
                      type="button"
                    >
                      {expanded === node.label ? '▲' : '▼'}
                    </button>
                  ) : null}
                </div>
                {node.children?.length && expanded === node.label ? (
                  <ul>
                    {node.children.map((child) => (
                      <li key={child.href}>
                        <Link aria-current={pathname === child.href ? 'page' : undefined} href={child.href}>
                          {child.label}
                          {child.badge ? <em>{child.badge}</em> : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
            {items.length ? (
              <li>
                <div className="nf-tree__row">
                  <span>📖 건강 정보 모음</span>
                  <button
                    aria-expanded={expanded === 'hubs'}
                    aria-label="건강 정보 모음 하위 메뉴"
                    onClick={() => setExpanded(expanded === 'hubs' ? null : 'hubs')}
                    type="button"
                  >
                    {expanded === 'hubs' ? '▲' : '▼'}
                  </button>
                </div>
                {expanded === 'hubs' ? (
                  <ul>
                    {items.map((item) => (
                      <li key={item.id ?? item.url}>
                        <Link href={item.url}>{item.label}</Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ) : null}
          </ul>
        </nav>
      </aside>
    </header>
  )
}
