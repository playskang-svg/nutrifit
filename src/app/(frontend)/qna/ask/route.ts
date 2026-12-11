import { currentMember } from '@/lib/auth'
import { first, run } from '@/lib/data/db'

export const dynamic = 'force-dynamic'

const TOPICS = ['영양제', '음식·식단', '혈당·체중', '복용약 상호작용', '기타']
const back = (q: string) => new Response(null, { status: 303, headers: { location: `/qna?${q}#ask` } })

async function ipHash(request: Request) {
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'local'
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`qna:${ip}`))
  return Array.from(new Uint8Array(buf).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
}

// INSERT only. Honeypot field "website"; at most 3 questions per IP per 10 minutes (profile column keeps the hash).
export async function POST(request: Request) {
  const form = await request.formData()
  if (String(form.get('website') ?? '')) return back('sent=1')
  const title = String(form.get('title') ?? '').trim().slice(0, 80)
  const body = String(form.get('body') ?? '').trim().slice(0, 2000)
  const topic = TOPICS.includes(String(form.get('topic'))) ? String(form.get('topic')) : '기타'
  if (title.length < 5 || body.length < 10 || form.get('agree') !== '1') return back('error=input')
  const hash = await ipHash(request)
  const since = new Date(Date.now() - 10 * 60_000).toISOString()
  const recent = await first<{ n: number }>('SELECT count(*) AS n FROM questions WHERE profile = ? AND created_at > ?', `ip:${hash}`, since)
  if ((recent?.n ?? 0) >= 3) return back('error=rate')
  const member = await currentMember().catch((): null => null)
  await run('INSERT INTO questions (member_id, topic, title, body, profile, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', member?.id ?? null, topic, title, body, `ip:${hash}`, 'received', new Date().toISOString())
  return back('sent=1')
}
