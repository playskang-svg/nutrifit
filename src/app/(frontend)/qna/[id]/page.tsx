import Link from 'next/link'
import { notFound } from 'next/navigation'

import { SourceNote } from '@/components/data/Blocks'
import { Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { first, todayKst } from '@/lib/data/db'
import { SOURCES } from '@/lib/data/sources'
import { crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ id: string }> }
type Q = { id: number; topic: string | null; title: string; body: string | null; answer: string | null; answered_by: string | null; answered_at: string | null; created_at: string }

const load = (id: string) =>
  first<Q>("SELECT id, topic, title, body, answer, answered_by, answered_at, created_at FROM questions WHERE id = ? AND status = 'answered' AND (publish_at IS NULL OR publish_at <= ?)", Number(id) || 0, todayKst())

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  const q = await load(id)
  if (!q) return { title: '건강 Q&A', robots: { index: false } }
  return pageMeta({ title: q.title, description: (q.answer ?? '').replace(/\s+/g, ' ').slice(0, 150), path: `/qna/${q.id}` })
}

export default async function QnaDetail({ params }: Props) {
  const q = await load((await params).id)
  if (!q) notFound()
  const qa = {
    '@type': 'QAPage',
    mainEntity: {
      '@type': 'Question',
      name: q.title,
      text: q.body ?? q.title,
      dateCreated: q.created_at,
      answerCount: 1,
      acceptedAnswer: { '@type': 'Answer', text: q.answer ?? '', dateCreated: q.answered_at, url: `${SITE_URL}/qna/${q.id}`, author: { '@type': 'Organization', name: '뉴트리핏 편집팀' } },
    },
  }
  return (
    <Wide active="/qna">
      <JsonLd data={graph(crumbs([{ name: '건강 Q&A', path: '/qna' }, { name: q.title, path: `/qna/${q.id}` }]), qa)} />
      <article className="d-card">
        <p className="d-eyebrow">
          <Link href="/qna">건강 Q&A</Link> · {q.topic}
        </p>
        <h1 style={{ fontSize: 26, margin: '6px 0 16px' }}>Q. {q.title}</h1>
        <p style={{ whiteSpace: 'pre-wrap' }}>{q.body}</p>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '24px 0' }} />
        <h2>A. 답변</h2>
        <div style={{ whiteSpace: 'pre-wrap' }}>{q.answer}</div>
        <p className="d-note">
          답변 {String(q.answered_at ?? '').slice(0, 10)} · {q.answered_by ?? '뉴트리핏 편집팀'} · 일반 정보이며 진료·처방을 대신하지 않아요.
        </p>
      </article>
      <SourceNote kind="general" sources={[SOURCES.kdri, SOURCES.hfIngredients]} />
    </Wide>
  )
}
