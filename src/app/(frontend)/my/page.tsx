import Link from 'next/link'
import { redirect } from 'next/navigation'

import { DietLog } from '@/components/DietLog'
import { currentMember } from '@/lib/auth'
import { all } from '@/lib/data/db'
import { productPath } from '@/lib/data/products'

export const dynamic = 'force-dynamic'
export const metadata = { title: '내 건강 기록', robots: { index: false, follow: false } }

type Item = { id: number; kind: string; ref: string | null; title: string | null; data: string | null; day: string | null; created_at: string }

export default async function MyPage() {
  const member = await currentMember()
  if (!member) redirect('/login?next=/my')
  const items = await all<Item>('SELECT id, kind, ref, title, data, day, created_at FROM member_items WHERE member_id = ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 300', member.id)
  const of = (k: string) => items.filter((i) => i.kind === k)
  return (
    <div className="d-detail">
      <section className="d-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1 style={{ fontSize: 26, margin: 0 }}>{member.nickname ?? '회원'}님의 건강 기록</h1>
          <a className="d-pill" href="/auth/logout">
            로그아웃
          </a>
        </div>
      </section>
      <section className="d-card" id="supplements">
        <h2>내 영양제 {of('supplement').length}개</h2>
        {of('supplement').length ? (
          <ul className="d-list">
            {of('supplement').map((i) => (
              <li key={i.id}>
                <Link href={i.ref ? productPath({ id: i.ref, name: i.title ?? '' }) : '/products'}>
                  <b>{i.title}</b>
                  <small>{i.created_at.slice(0, 10)} 저장</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="d-note">
            제품 상세나 <Link href="/analysis">조합 분석</Link>에서 영양제를 담으면 여기에 모여요.
          </p>
        )}
      </section>
      <section className="d-card" id="reports">
        <h2>저장한 분석 리포트 {of('report').length}개</h2>
        <ul className="d-list">
          {of('report').map((i) => (
            <li key={i.id}>
              <Link href={`/analysis?report=${i.id}`}>
                <b>{i.title}</b>
                <small>{i.created_at.slice(0, 10)}</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="d-card" id="diet">
        <h2>식단 기록</h2>
        <DietLog initial={of('diet').map((i) => ({ id: i.id, title: i.title ?? '', day: i.day ?? '', data: i.data ? (JSON.parse(i.data) as { meal: string; kcal: number; carb: number; protein: number; fat: number }) : null }))} />
      </section>
    </div>
  )
}
