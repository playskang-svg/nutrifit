import Link from 'next/link'
import { notFound } from 'next/navigation'

import { DataHead, SourceNote } from '@/components/data/Blocks'
import { Wide } from '@/components/data/Wide'
import concernsJson from '@/data/concerns.json'
import { fmt, ymd } from '@/lib/data/format'
import { brandPath, getBrand, productPath, productsByCompany } from '@/lib/data/products'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const CONCERN_NAME = new Map((concernsJson as { slug: string; name: string }[]).map((c) => [c.slug, c.name]))

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const name = decodeURIComponent((await params).name)
  return pageMeta({ title: `${name} 영양제 제품 목록·기능성`, description: `${name}이(가) 식약처에 신고한 건강기능식품의 기능성, 섭취량, 위해·회수 이력을 한 곳에 모았어요.`, path: brandPath(name) })
}

export default async function BrandPage({ params }: { params: Promise<{ name: string }> }) {
  const name = decodeURIComponent((await params).name)
  const [brand, rows] = await Promise.all([getBrand(name), productsByCompany(name, 120)])
  if (!brand && !rows.length) notFound()
  const concerns = (brand?.concerns ?? '').split(',').filter(Boolean)
  return (
    <Wide active="/products/brand">
      <DataHead
        lede={`식약처 신고 제품 ${fmt(brand?.cnt ?? rows.length, 0)}개${concerns.length ? ` · 주요 고민: ${concerns.slice(0, 5).map((c) => CONCERN_NAME.get(c) ?? c).join(', ')}` : ''}`}
        thumb={{ kind: 'product', title: name, subtitle: `신고 제품 ${fmt(brand?.cnt ?? rows.length, 0)}개`, emoji: '🏷' }}
        title={`${name} 제품`}
        trail={[{ name: '영양제', path: '/products' }, { name: '브랜드', path: '/products/brand' }, { name, path: brandPath(name) }]}
      />
      <section className="d-card">
        <ul className="d-list">
          {rows.map((p) => (
            <li key={p.id}>
              <Link href={productPath(p)}>
                <b>{p.name}</b>
                <span className="d-list__side">{p.risk_count ? '⚠ 위해·회수 이력' : p.is_material ? '원료' : p.shape ?? ''}</span>
                <small>
                  신고 {ymd(p.permit_date)}
                  {p.concerns ? ` · ${p.concerns.split(',').slice(0, 3).map((c) => CONCERN_NAME.get(c) ?? c).join(', ')}` : ''}
                </small>
              </Link>
            </li>
          ))}
        </ul>
        <SourceNote kind="supplement" sources={[SOURCES.hfProducts]} />
      </section>
    </Wide>
  )
}
