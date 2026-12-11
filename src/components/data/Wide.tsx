import Link from 'next/link'

import { SIDE_GROUPS } from '@/lib/menu'

// 3단 와이드 레이아웃: 좌측 메뉴 240 · 본문 960 · 우측 배너 260 (1560px).
export function Wide({
  active,
  children,
  banner,
}: {
  active?: string
  children: React.ReactNode
  banner?: { title: React.ReactNode; text?: string; href: string; cta: string; art?: React.ReactNode }
}) {
  return (
    <div className="d-wide">
      <aside aria-label="카테고리 메뉴" className="d-wing-l">
        <Link className="d-wing-l__cta" href="/analysis">
          영양제 조합 무료 분석
        </Link>
        {SIDE_GROUPS.map((group) => (
          <div className="d-wing-l__group" key={group.title}>
            <p>{group.title}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link aria-current={active === item.href ? 'page' : undefined} href={item.href}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
      <div className="d-center">{children}</div>
      <aside aria-label="추천" className="d-wing-r">
        <div className="d-wing-r__sticky">
          <div className="d-banner">
            <p className="d-banner__title">{banner?.title ?? <>내 영양제 조합,<br /><em>과하지 않을까?</em></>}</p>
            <p className="d-banner__text">{banner?.text ?? '식약처 신고 함량과 2025 섭취기준으로 1분 만에 계산해요.'}</p>
            <div className="d-banner__art">{banner?.art ?? <BannerArt />}</div>
          </div>
          <Link className="d-banner__btn" href={banner?.href ?? '/analysis'}>
            {banner?.cta ?? '무료 조합 분석하기'}
          </Link>
        </div>
      </aside>
    </div>
  )
}

export function BannerArt() {
  return (
    <svg aria-hidden="true" height="110" viewBox="0 0 120 110" width="120">
      <rect fill="#8760F4" height="60" rx="18" transform="rotate(-30 50 60)" width="34" x="33" y="30" />
      <rect fill="#FFEA8D" height="30" rx="0" transform="rotate(-30 50 60)" width="34" x="33" y="60" />
      <circle cx="92" cy="36" fill="#6C2FF2" opacity=".18" r="18" />
      <circle cx="98" cy="80" fill="#A084FF" r="12" />
      <path d="M86 80l8 7 12-14" fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
    </svg>
  )
}

// Detail pages: 960px column with the breadcrumb above a white card (제품·음식·성분 상세 화면 모양).
export function DetailFrame({ children }: { children: React.ReactNode }) {
  return <div className="d-detail">{children}</div>
}

export function Card({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section className={className ? `d-card ${className}` : 'd-card'} id={id}>
      {children}
    </section>
  )
}

export function Tiles({ items }: { items: { label: string; href: string; sub?: string; emoji?: string }[] }) {
  return (
    <ul className="d-tilegrid">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href}>
            {item.emoji ? <span aria-hidden="true" className="d-tilegrid__emoji">{item.emoji}</span> : null}
            <span>{item.label}</span>
            {item.sub ? <small>{item.sub}</small> : null}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Tabs({ items, active }: { items: { label: string; href: string; tail?: string }[]; active: string }) {
  return (
    <nav aria-label="분류" className="d-tabs">
      {items.map((item) => (
        <Link aria-current={item.href === active ? 'page' : undefined} href={item.href} key={item.href}>
          {item.label}
          {item.tail ? <span> {item.tail}</span> : null}
        </Link>
      ))}
    </nav>
  )
}

export function Hero({ title, text, emoji, tone = 'yellow' }: { title: string; text?: string; emoji?: string; tone?: 'yellow' | 'violet' | 'gray' }) {
  return (
    <div className={`d-hero is-${tone}`}>
      {emoji ? (
        <svg aria-hidden="true" className="d-hero__art" height="120" viewBox="0 0 120 120" width="120">
          <circle cx="60" cy="64" fill="#fff" opacity=".55" r="52" />
          <circle cx="94" cy="22" fill="#8760F4" r="7" />
          <circle cx="22" cy="96" fill="#FFB547" r="5" />
          <text dominantBaseline="central" fontSize="62" textAnchor="middle" x="60" y="66">
            {emoji}
          </text>
        </svg>
      ) : null}
      <div className="d-hero__text">
        <h1>{title}</h1>
        {text ? <p>{text}</p> : null}
      </div>
    </div>
  )
}
