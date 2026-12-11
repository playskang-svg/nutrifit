import { all, run } from '@/lib/data/db'
import { typeOf } from '@/lib/partnership'

export const dynamic = 'force-dynamic'

const clean = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// 제휴 문의 접수 → nutrifit-data.partnership_inquiries. Honeypot + 10분 3건/IP 제한.
export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return Response.json({ error: '잘못된 요청이에요.' }, { status: 400 })
  }
  if (clean(body.website, 50)) return Response.json({ ok: true }) // bot: pretend success
  const company = clean(body.company, 80)
  const contact = clean(body.contact_name, 40)
  const email = clean(body.email, 120)
  const message = String(body.message ?? '').trim().slice(0, 3000)
  if (!company || !contact || !message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Response.json({ error: '필수 항목을 확인해 주세요.' }, { status: 400 })
  if (body.agree !== '1' && body.agree !== true) return Response.json({ error: '개인정보 수집·이용 동의가 필요해요.' }, { status: 400 })
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  const ipHash = await sha256(`nutrifit-partnership:${ip}`)
  const since = new Date(Date.now() - 10 * 60_000).toISOString()
  const recent = await all<{ n: number }>('SELECT count(*) AS n FROM partnership_inquiries WHERE ip_hash = ? AND created_at > ?', ipHash, since)
  if ((recent[0]?.n ?? 0) >= 3) return Response.json({ error: '잠시 뒤 다시 보내 주세요.' }, { status: 429 })
  const type = typeOf(clean(body.type, 20))
  const answers = Object.fromEntries(type.questions.map((q) => [q.label, clean(body[`q_${q.name}`], 120)]).filter(([, v]) => v))
  const result = await run(
    `INSERT INTO partnership_inquiries (type, company, contact_name, email, phone, budget, schedule, answers, message, agree_privacy, ip_hash, user_agent, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'new', ?)`,
    type.value,
    company,
    contact,
    email,
    clean(body.phone, 30) || null,
    clean(body.budget, 40) || null,
    clean(body.schedule, 60) || null,
    JSON.stringify(answers),
    message,
    ipHash,
    clean(request.headers.get('user-agent'), 200),
    new Date().toISOString(),
  )
  if (!result.ok) return Response.json({ error: '접수하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, { status: 503 })
  return Response.json({ ok: true })
}
