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

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin)
}

// Notify the operator by email via the Workers send_email binding (QNA_MAIL),
// restricted in wrangler.jsonc to the verified destination playskang@gmail.com.
// Best-effort: a mail failure never blocks the question submission.
async function notifyOperator(topic: string, title: string, body: string) {
  try {
    const mod = (await import('@payload-config')) as unknown as {
      cloudflareEnv?: { QNA_MAIL?: { send: (msg: unknown) => Promise<void> } }
    }
    const mail = mod.cloudflareEnv?.QNA_MAIL
    if (!mail) return
    const emailSpec = 'cloudflare:' + 'email'
    const { EmailMessage } = (await import(/* webpackIgnore: true */ emailSpec)) as {
      EmailMessage: new (from: string, to: string, raw: string) => unknown
    }
    const from = 'qna@nutrifit.kr'
    const to = 'playskang@gmail.com'
    const subject = `[뉴트리핏 질문] (${topic}) ${title}`
    const text = `뉴트리핏 질문하기에 새 질문이 접수됐습니다.\n\n주제: ${topic}\n제목: ${title}\n\n${body}\n\n접수 시각: ${new Date().toISOString()}\n확인: https://nutrifit.kr/qna\n`
    const raw = [
      `From: 뉴트리핏 <${from}>`,
      `To: ${to}`,
      `Subject: =?UTF-8?B?${b64(subject)}?=`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64(text),
    ].join('\r\n')
    await mail.send(new EmailMessage(from, to, raw))
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', msg: 'qna mail failed', error: String(error) }))
  }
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
  await notifyOperator(topic, title, body)
  return back('sent=1')
}
