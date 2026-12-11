import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tabs, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { all, todayKst } from '@/lib/data/db'
import { SOURCES } from '@/lib/data/sources'
import { crumbs, graph } from '@/lib/jsonld'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: '건강 Q&A · 영양제·음식 궁금증 묻고 답하기',
  description: '영양제 조합, 복용 시간, 음식 영양 궁금증을 남기면 공공 기준과 문헌을 확인해 답해 드려요. 답변은 출처와 함께 공개돼요.',
  path: '/qna',
})

const QNA_TOPICS = ['영양제', '음식·식단', '혈당·체중', '복용약 상호작용', '기타']
type Q = { id: number; topic: string | null; title: string; status: string; answered_at: string | null; created_at: string }

export default async function QnaPage({ searchParams }: { searchParams: Promise<{ topic?: string; sent?: string; error?: string }> }) {
  const { topic, sent, error } = await searchParams
  const t = QNA_TOPICS.includes(topic ?? '') ? (topic as string) : null
  const rows = await all<Q>(
    `SELECT id, topic, title, status, answered_at, created_at FROM questions WHERE status = 'answered' AND (publish_at IS NULL OR publish_at <= ?)${t ? ' AND topic = ?' : ''} ORDER BY answered_at DESC LIMIT 50`,
    ...(t ? [todayKst(), t] : [todayKst()]),
  )
  return (
    <Wide active="/qna" banner={{ title: <>궁금한 건<br /><em>바로 물어보세요</em></>, text: '로그인 없이도 질문할 수 있어요. 답변은 출처와 함께 공개돼요.', href: '#ask', cta: '질문하기' }}>
      <JsonLd data={graph(crumbs([{ name: '건강 Q&A', path: '/qna' }]))} />
      <Hero emoji="💬" text="영양제·음식 궁금증을 남기면 식약처·한국영양학회 기준과 문헌을 확인해 답해 드려요. 진료·처방을 대신하지는 않아요." title="건강 Q&A" tone="yellow" />
      <Tabs active={t ? `/qna?topic=${encodeURIComponent(t)}` : '/qna'} items={[{ label: '전체', href: '/qna' }, ...QNA_TOPICS.map((x) => ({ label: x, href: `/qna?topic=${encodeURIComponent(x)}` }))]} />
      <section className="d-card">
        <h2>답변이 달린 질문</h2>
        {rows.length ? (
          <ul className="d-list">
            {rows.map((q) => (
              <li key={q.id}>
                <Link href={`/qna/${q.id}`}>
                  <b>{q.title}</b>
                  <span className="d-list__side">{q.topic ?? ''}</span>
                  <small>답변 {String(q.answered_at ?? '').slice(0, 10)}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="d-empty">아직 공개된 답변이 없어요. 첫 질문을 남겨 주세요.</p>
        )}
      </section>
      <section className="d-card" id="ask">
        <h2>질문하기</h2>
        {sent ? <p className="d-note">질문을 받았어요. 답변이 공개되면 이 목록에 올라와요.</p> : null}
        {error ? (
          <p className="d-alert" role="alert">
            {error === 'rate' ? '잠시 뒤 다시 보내 주세요.' : '제목과 내용을 확인해 주세요.'}
          </p>
        ) : null}
        <form action="/qna/ask" className="d-form" method="post">
          <label>
            분야
            <select defaultValue={t ?? '영양제'} name="topic">
              {QNA_TOPICS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            제목
            <input maxLength={80} minLength={5} name="title" placeholder="예: 철분제와 칼슘제를 같이 먹어도 되나요?" required />
          </label>
          <label>
            내용
            <textarea maxLength={2000} minLength={10} name="body" placeholder="나이·성별, 먹고 있는 영양제·약을 적어 주시면 더 정확히 답할 수 있어요. 이름·연락처 같은 개인정보는 적지 마세요." required rows={6} />
          </label>
          <input aria-hidden="true" autoComplete="off" className="sr-only" name="website" tabIndex={-1} />
          <label className="d-check">
            <input name="agree" required type="checkbox" value="1" /> 질문과 답변이 개인정보 없이 공개될 수 있음에 동의해요.
          </label>
          <button className="d-btn" type="submit">
            질문 보내기
          </button>
        </form>
      </section>
      <SourceNote kind="general" sources={[SOURCES.kdri, SOURCES.hfIngredients]} />
    </Wide>
  )
}
