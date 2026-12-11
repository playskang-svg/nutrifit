'use client'

import Link from 'next/link'
import type React from 'react'
import { useEffect, useState } from 'react'

export type HeroSlide = { kicker: string; title: string; accent: string; href: string; art: 'analysis' | 'products' | 'foods' }
export type Feature = { icon: string; line1: string; pre?: string; accent: string; accentFirst?: boolean; desc: string; href: string; art: 'analysis' | 'foods' | 'glucose' | 'workout' | 'products' | 'ranking' | 'qna' }

// Hero illustration, 408x272. Drawn shapes only.
function HeroArt({ kind }: { kind: HeroSlide['art'] }) {
  const bars = kind === 'foods' ? [62, 38, 24] : kind === 'products' ? [80, 54, 36] : [92, 68, 44]
  return (
    <svg aria-hidden="true" className="h-hero__art" height="272" viewBox="0 0 408 272" width="408">
      <circle cx="300" cy="150" fill="#EAE7FD" r="118" />
      <rect fill="#fff" height="196" rx="22" width="176" x="190" y="52" />
      <rect fill="#6C2FF2" height="40" rx="12" width="140" x="208" y="70" />
      <text fill="#fff" fontFamily="Pretendard Variable, sans-serif" fontSize="15" fontWeight="700" x="222" y="96">
        {kind === 'foods' ? '김치찌개 1인분' : kind === 'products' ? '비타민D 제품' : '내 영양제 조합'}
      </text>
      {bars.map((w, i) => (
        <g key={i}>
          <rect fill="#F4F6FA" height="14" rx="7" width="140" x="208" y={128 + i * 34} />
          <rect fill={['#8760F4', '#2BB3A3', '#FFB547'][i]} height="14" rx="7" width={w} x="208" y={128 + i * 34} />
        </g>
      ))}
      <circle cx="120" cy="118" fill="#FFEA8D" r="44" />
      <rect fill="#8760F4" height="64" rx="18" transform="rotate(-35 120 118)" width="36" x="102" y="86" />
      <path d="M102 118h36" stroke="#fff" strokeWidth="5" transform="rotate(-35 120 118)" />
    </svg>
  )
}

export function HomeHero({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(1)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    // No autoplay while the pointer or focus is on the banner, or when reduced motion is requested.
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setActive((a) => (a + 1) % slides.length), 6000)
    return () => window.clearInterval(id)
  }, [slides.length, paused])
  return (
    <section
      aria-label="주요 안내"
      className="h-hero"
      onBlur={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="h-hero__track" style={{ transform: `translateX(calc(${-active} * (100% + 20px)))` }}>
        {slides.map((s, i) => (
          <div aria-hidden={i !== active} className="h-hero__slide" key={s.title}>
            <Link className="h-hero__in" href={s.href} tabIndex={i === active ? 0 : -1}>
              <div className="h-hero__text">
                <div className="h-hero__kicker">{s.kicker}</div>
                <div className="h-hero__title">{s.title}</div>
                <div className="h-hero__accent">{s.accent}</div>
              </div>
              <HeroArt kind={s.art} />
            </Link>
          </div>
        ))}
      </div>
      <div className="h-hero__dots">
        {slides.map((s, i) => (
          <button aria-label={`${i + 1}번째 안내`} aria-pressed={i === active} key={s.title} onClick={() => setActive(i)} type="button" />
        ))}
      </div>
    </section>
  )
}

// Feature phone mock, 332x518.
function PhoneArt({ kind }: { kind: Feature['art'] }) {
  const title = { analysis: '조합 리포트', foods: '음식 영양성분', glucose: '혈당 부담 추정', workout: '운동 칼로리', products: '제품 신고 정보', ranking: '기준별 순위', qna: '건강 질문' }[kind]
  return (
    <svg aria-hidden="true" className="h-feat__art" height="518" viewBox="0 0 332 518" width="332">
      <rect fill="#101219" height="518" rx="44" width="332" />
      <rect fill="#F8F8FA" height="494" rx="34" width="308" x="12" y="12" />
      <rect fill="#6C2FF2" height="96" rx="0" width="308" x="12" y="40" />
      <text fill="#fff" fontFamily="Pretendard Variable, sans-serif" fontSize="20" fontWeight="800" x="36" y="96">
        {title}
      </text>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect fill="#fff" height="72" rx="16" width="268" x="32" y={156 + i * 86} />
          <circle cx="66" cy={192 + i * 86} fill={['#EAE7FD', '#DDF5F2', '#FFF3D6', '#FDE7EF'][i]} r="18" />
          <rect fill="#E6E9ED" height="10" rx="5" width="150" x="96" y={178 + i * 86} />
          <rect fill={['#8760F4', '#2BB3A3', '#FFB547', '#D6336C'][i]} height="10" rx="5" width={[120, 90, 140, 60][i]} x="96" y={198 + i * 86} />
        </g>
      ))}
    </svg>
  )
}

export function FeatureSlider({ items }: { items: Feature[] }) {
  const [active, setActive] = useState(2)
  return (
    <section aria-label="뉴트리핏 기능" className="h-feat">
      <div className="h-feat__track" style={{ ['--i' as string]: active } as React.CSSProperties}>
        {items.map((f, i) => (
          <div aria-hidden={i !== active} className={`h-feat__slide h-feat__slide--${i % 2 ? 'b' : 'a'}`} key={f.accent}>
            <div className="h-feat__col">
              <svg aria-hidden="true" className="h-feat__icon" height="47" viewBox="0 0 47 47" width="47">
                <rect fill="#F4F2FF" height="47" rx="14" width="47" />
                <text dominantBaseline="central" fontSize="24" textAnchor="middle" x="23.5" y="25">
                  {f.icon}
                </text>
              </svg>
              <Link className="h-feat__title" href={f.href} tabIndex={i === active ? 0 : -1}>
                {f.accentFirst ? (
                  <>
                    <span className="h-feat__hl">{f.accent}</span>
                    <br />
                    {f.line1}
                  </>
                ) : (
                  <>
                    {f.line1}
                    <br />
                    {f.pre ? <span className="h-feat__pre">{f.pre}</span> : null}
                    <span className="h-feat__hl">{f.accent}</span>
                  </>
                )}
              </Link>
              <span className="h-feat__desc">{f.desc}</span>
            </div>
            <PhoneArt kind={f.art} />
          </div>
        ))}
      </div>
      <div className="h-feat__dots">
        {items.map((f, i) => (
          <button aria-label={`${f.accent} 보기`} aria-pressed={i === active} key={f.accent} onClick={() => setActive(i)} type="button" />
        ))}
      </div>
    </section>
  )
}
