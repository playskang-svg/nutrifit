import Link from 'next/link'

import { PartnershipForm } from '@/components/PartnershipForm'
import { INQUIRY_TYPES, typeOf } from '@/lib/partnership'
import { pageMeta } from '@/lib/seo'

export const metadata = { ...pageMeta({ title: '제휴 문의하기', description: '광고, 제품 등록·정보 수정, 콘텐츠, 데이터, 기업 복지, 체험단 제휴 문의 양식.', path: '/partnership/form' }), robots: { index: false, follow: true } }

export default async function PartnershipFormPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const type = typeOf((await searchParams).type)
  return (
    <div className="d-detail">
      <nav aria-label="현재 위치" className="breadcrumbs">
        <ol>
          <li>
            <Link href="/partnership">제휴 문의</Link>
          </li>
          <li>
            <span aria-current="page">{type.label}</span>
          </li>
        </ol>
      </nav>
      <section className="d-card">
        <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>{type.label} 문의</h1>
        <p className="d-sec__lead" style={{ margin: '0 0 24px' }}>
          {type.desc}. 영업일 기준 3일 안에 이메일로 답변드려요.
        </p>
        <ul className="d-chips" style={{ marginBottom: 28 }}>
          {INQUIRY_TYPES.map((t) => (
            <li key={t.value}>
              <Link aria-current={t.value === type.value ? 'page' : undefined} href={`/partnership/form?type=${t.value}`}>
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
        <PartnershipForm type={type} />
      </section>
    </div>
  )
}
