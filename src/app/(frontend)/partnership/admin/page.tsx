import { headers } from 'next/headers'
import Link from 'next/link'

import { all } from '@/lib/data/db'
import { typeOf } from '@/lib/partnership'
import { getClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const metadata = { title: '제휴 문의 목록', robots: { index: false, follow: false } }

type Row = { id: number; type: string; company: string; contact_name: string; email: string; phone: string | null; budget: string | null; schedule: string | null; answers: string | null; message: string; status: string; created_at: string }

// Payload 관리자로 로그인한 사용자만 본다.
export default async function PartnershipAdmin() {
  const payload = await getClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user)
    return (
      <div className="d-detail">
        <section className="d-card">
          <h1 style={{ fontSize: 24 }}>관리자만 볼 수 있어요</h1>
          <Link className="d-btn" href="/admin/login?redirect=%2Fpartnership%2Fadmin">
            관리자 로그인
          </Link>
        </section>
      </div>
    )
  const rows = await all<Row>('SELECT * FROM partnership_inquiries ORDER BY created_at DESC LIMIT 200')
  return (
    <div className="d-detail" style={{ maxWidth: 1200 }}>
      <section className="d-card">
        <h1 style={{ fontSize: 24, margin: '0 0 16px' }}>제휴 문의 {rows.length}건</h1>
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>접수</th>
                <th>유형</th>
                <th>회사·담당자</th>
                <th>연락</th>
                <th>예산·일정</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.created_at.slice(0, 16).replace('T', ' ')}</td>
                  <td>{typeOf(r.type).label}</td>
                  <td>
                    {r.company}
                    <br />
                    {r.contact_name}
                  </td>
                  <td>
                    <a href={`mailto:${r.email}`}>{r.email}</a>
                    <br />
                    {r.phone}
                  </td>
                  <td>
                    {r.budget ?? '-'}
                    <br />
                    {r.schedule}
                  </td>
                  <td style={{ whiteSpace: 'pre-line', maxWidth: 420 }}>
                    {r.answers && r.answers !== '{}' ? `${Object.entries(JSON.parse(r.answers) as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join(' · ')}\n` : ''}
                    {r.message}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
