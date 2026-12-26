import Link from 'next/link'

import { Wordmark } from '@/components/SiteHeader'
import { TRUST_ORGS } from '@/lib/data/sources'

type Item = { id?: string | null; label: string; url: string }

// Fixed order for the first five (their widths line up with the reference row); CMS items follow.
const FOOT_NAV: Item[] = [
  { label: '소개', url: '/about' },
  { label: '이용약관', url: '/terms' },
  { label: '개인정보처리방침', url: '/privacy' },
  { label: '제휴 문의', url: '/partnership' },
  { label: '편집 기준', url: '/editorial' },
  { label: '문의', url: '/contact' },
]

// Dark footer (450px on desktop): word mark, five links, info lines, copyright lines.
// Trust organisations are text links to the real datasets (no logos).
export function SiteFooter({ items }: { items: Item[] }) {
  const links = [...FOOT_NAV, ...items.filter((i) => !FOOT_NAV.some((f) => f.url === i.url))].slice(0, 8)
  const orgs = TRUST_ORGS.slice(0, 6)
  return (
    <footer className="site-footer">
      <div className="nf-foot">
        <Link aria-label="뉴트리핏 홈" className="nf-foot__logo" href="/">
          <Wordmark color="#ffffff" height={28} width={107} />
        </Link>
        <div className="nf-foot__body">
          <nav aria-label="하단 메뉴" className="nf-foot__nav">
            {links.map((item) => (
              <Link href={item.url} key={item.id ?? item.url}>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="nf-foot__info">
            <p>
              <span>뉴트리핏 (nutrifit.kr) · 개인 운영 · 협업문의: <a href="mailto:contact@adbles.com">contact@adbles.com</a></span>
            </p>
            <p>
              <span>영양 성분과 건강 정보를 식약처·한국영양학회 등 공식 자료로 정리합니다.</span>
            </p>
            <p>
              <span className="nf-foot__k1">신뢰 기관 데이터 출처</span>
              <span>
                {orgs.map((o, i) => (
                  <span key={o.name}>
                    {i ? ' · ' : ''}
                    <a href={o.url} rel="noopener" target="_blank">
                      {o.name}
                    </a>
                  </span>
                ))}
              </span>
            </p>
            <p>
              <span>이 사이트의 글은 진단이나 치료를 대신하지 않습니다. 복용 중인 약이 있으면 약사와 상의하세요.</span>
            </p>
            <p>
              <span className="nf-foot__k2">
                <Link href="/sources">데이터 출처·기준일</Link> · <Link href="/safety">위해·회수 정보</Link> ·
              </span>
              <span>
                <Link href="/partnership">제휴 문의</Link> · <Link href="/qna">건강 질문</Link> · 제품 가격과 구성은 판매 화면에서 다시 확인해 주세요.
              </span>
            </p>
            <p>
              <span>
                <Link href="/body">몸 고민별 영양 정보</Link> · <Link href="/symptoms">증상 찾기</Link> ·{' '}
                <Link href="/life">생애주기별 영양 정보</Link> · <Link href="/nutrients/popular">인기 영양 성분 100</Link> ·{' '}
                <Link href="/foods/top10">자주 먹는 인기 음식 Top10</Link> · <Link href="/products/brand">브랜드별 영양제</Link>
              </span>
            </p>
            <p>
              <span>쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받을 수 있습니다.</span>
            </p>
          </div>
          <div className="nf-foot__copy">
            <p>
              <span>© {new Date().getFullYear()} nutrifit.kr. All rights reserved.</span>
            </p>
            <p>
              <span>공공데이터는 각 기관의 이용 조건에 따라 출처를 밝혀 사용하며, 이 사이트 데이터의 무단 수집·재배포를 금지합니다.</span>
            </p>
            <p>
              <span>각 화면 아래의 출처·기준일 표기를 함께 확인해 주세요.</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
