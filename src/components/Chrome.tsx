'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

// Our mascot (뉴트리핏 '핏이'): a capsule with a face. Drawn here, no external assets.
export function Mascot({ size = 36 }: { size?: number }) {
  return (
    <svg aria-hidden="true" height={size} viewBox="0 0 40 40" width={size}>
      <circle cx="20" cy="20" fill="#fff" r="19" stroke="#EAE7FD" strokeWidth="2" />
      <rect fill="#8760F4" height="26" rx="8" transform="rotate(-35 20 20)" width="16" x="12" y="7" />
      <path d="M12 20h16" stroke="#FFEA8D" strokeWidth="3" transform="rotate(-35 20 20)" />
      <circle cx="16.5" cy="22" fill="#101219" r="1.8" />
      <circle cx="23.5" cy="18" fill="#101219" r="1.8" />
      <path d="M17 27c2 1.3 4.6.6 6-1.2" fill="none" stroke="#101219" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  )
}

// Bottom purple band (rises after scrolling) + floating '질문하기' + back-to-top.
export function SiteChrome() {
  // Reference behaviour: the desktop band rises on the first scroll and then stays; back-to-top hides at the very top.
  const [shown, setShown] = useState(false)
  const [atTop, setAtTop] = useState(true)
  const pathname = usePathname() || '/'
  // GA4 affiliate_click for every Coupang card/button (a[data-aff]); 90-day click events were too few to judge.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const a = (event.target as HTMLElement | null)?.closest?.('a[data-aff]') as HTMLAnchorElement | null
      if (!a) return
      const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
      gtag?.('event', 'affiliate_click', {
        link_slug: a.dataset.aff,
        page_type: a.dataset.affPage,
        position: Number(a.dataset.affPos) || 0,
        product_id: a.dataset.affProduct || undefined,
        transport_type: 'beacon',
      })
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      // phones: header 104 -> 57 while scrolled (logo slides up, search moves next to the menu), like the reference
      document.documentElement.classList.toggle('nf-scrolled', y > 0)
      setAtTop(y <= 0)
      if (y > 0) setShown(true)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const hideBand = pathname.startsWith('/analysis') || pathname.startsWith('/partnership') || pathname.startsWith('/login')
  const band = !hideBand
  return (
    <>
      <div aria-hidden={!band} className={`nf-band${band ? ' is-on' : ''}${shown ? ' is-scrolled' : ''}`}>
        <div aria-hidden="true" className="nf-band__fade" />
      <div className="nf-band__in">
          <div className="nf-band__txt">공식 섭취기준으로 내 영양제 점검</div>
          <Link className="nf-band__cta" href="/analysis" tabIndex={band ? 0 : -1}>
            영양제 조합 분석하기
          </Link>
          <Link aria-label="조합 분석 바로가기" className="nf-band__qr" href="/analysis" tabIndex={band ? 0 : -1}>
            <Mascot size={44} />
          </Link>
        </div>
      </div>
      <Link className={`nf-ask${band ? ' is-up' : ''}${shown ? ' is-scrolled' : ''}`} href="/qna#ask">
        <Mascot />
        <span>질문하기</span>
      </Link>
      {!atTop ? (
        <button aria-label="맨 위로" className={band ? 'nf-top is-up' : 'nf-top'} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} type="button">
          <svg aria-hidden="true" height="50" viewBox="0 0 50 50" width="50">
            <circle cx="25" cy="25" fill="#fff" r="24.5" stroke="#9ba1aa" strokeWidth="1" />
            <path d="M20.5 27l4.5-4.5 4.5 4.5" fill="none" stroke="#535968" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
          </svg>
        </button>
      ) : null}
    </>
  )
}
