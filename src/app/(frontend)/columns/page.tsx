import Link from 'next/link'
import type { Where } from 'payload'

import { Hero, Tabs, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { collectionPage, crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { findPublishedPosts } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

// columnType가 비어 있는 기존 글은 카테고리로 분류한다(GLP1은 columnType으로만).
const COLUMN_TYPES = [
  { value: 'TIP', label: '영양 팁', categories: ['nutrient', 'food', 'lifestage'] },
  { value: 'QUESTION', label: '궁금증 해결', categories: ['symptom', 'research'] },
  { value: 'GLP1', label: 'GLP-1·체중관리', categories: [] as string[] },
  { value: 'COMPARE', label: '성분·제품 비교', categories: ['choose', 'gift'] },
] as const

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const { category } = await searchParams
  const type = COLUMN_TYPES.find((t) => t.value === category)
  return pageMeta({
    title: type ? `${type.label} 칼럼` : '영양 칼럼 · 팁, 궁금증, GLP-1, 비교',
    description: '공공 기준과 논문으로 확인한 영양제·음식 칼럼. 영양 팁, 궁금증 해결, GLP-1·체중관리, 성분·제품 비교로 나눠 봤어요.',
    path: type ? `/columns?category=${type.value}` : '/columns',
  })
}

export default async function ColumnsPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string; page?: string }> }) {
  const { category, q, page } = await searchParams
  const type = COLUMN_TYPES.find((t) => t.value === category)
  const pageNo = Math.max(1, Number(page) || 1)
  const and: Where[] = []
  if (type) {
    const or: Where[] = [{ columnType: { equals: type.value } }]
    if (type.categories.length) or.push({ and: [{ columnType: { exists: false } }, { 'category.slug': { in: [...type.categories] } }] })
    and.push({ or })
  }
  if (q?.trim()) and.push({ title: { like: q.trim() } })
  const result = await findPublishedPosts({ where: and.length ? { and } : undefined, limit: 24, page: pageNo })
  const base = type ? `/columns?category=${type.value}` : '/columns'
  return (
    <Wide active="/columns">
      <JsonLd data={graph(crumbs([{ name: '칼럼', path: '/columns' }]), collectionPage('영양 칼럼', `${SITE_URL}${base}`, result.docs.map((d) => ({ name: d.title, url: `/health/${d.slug}` }))))} />
      <Hero emoji="📝" text="식약처·한국영양학회 기준과 논문을 확인해 쓴 칼럼이에요. 글마다 참고문헌과 업데이트 날짜를 밝힙니다." title={type ? `${type.label} 칼럼` : '영양 칼럼'} tone="gray" />
      <Tabs active={base} items={[{ label: '전체', href: '/columns' }, ...COLUMN_TYPES.map((t) => ({ label: t.label, href: `/columns?category=${t.value}` }))]} />
      {q ? (
        <p>
          <b>{q}</b> 검색 결과 {result.totalDocs}건
        </p>
      ) : null}
      <section className="d-card">
        {result.docs.length ? (
          <ul className="d-list">
            {result.docs.map((d) => (
              <li key={d.id}>
                <Link href={`/health/${d.slug}`}>
                  <b>{d.title}</b>
                  <span className="d-list__side">{String(d.publishedAt ?? '').slice(0, 10).replace(/-/g, '.')}</span>
                  <small>{d.description}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="d-empty">아직 이 분류의 칼럼이 없어요.</p>
        )}
        <div className="d-btns">
          {pageNo > 1 ? (
            <Link className="d-btn is-gray" href={`${base}${base.includes('?') ? '&' : '?'}page=${pageNo - 1}`}>
              이전
            </Link>
          ) : null}
          {result.hasNextPage ? (
            <Link className="d-btn is-ghost" href={`${base}${base.includes('?') ? '&' : '?'}page=${pageNo + 1}`}>
              다음 글
            </Link>
          ) : null}
        </div>
      </section>
    </Wide>
  )
}
