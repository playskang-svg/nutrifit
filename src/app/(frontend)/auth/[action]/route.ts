import { authEnv, currentMember, hashPassword, sessionCookie, signSession, upsertMember, verifyPassword } from '@/lib/auth'
import { first } from '@/lib/data/db'
import { SITE_URL } from '@/lib/payload'

export const dynamic = 'force-dynamic'

const safeNext = (v: string | null) => (v && v.startsWith('/') && !v.startsWith('//') ? v : '/my')
const origin = (request: Request) => (process.env.NODE_ENV === 'production' ? SITE_URL : new URL(request.url).origin)
const redirect = (to: string, cookie?: string) => new Response(null, { status: 302, headers: { location: to, ...(cookie ? { 'set-cookie': cookie } : {}) } })

// /auth/me · /auth/logout · /auth/kakao · /auth/naver · /auth/kakao-callback · /auth/naver-callback
export async function GET(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params
  const url = new URL(request.url)
  if (action === 'me') {
    const member = await currentMember().catch((): null => null)
    return Response.json({ member: member ? { nickname: member.nickname ?? (member.email ?? '').split('@')[0], provider: member.provider } : null }, { headers: { 'cache-control': 'no-store' } })
  }
  if (action === 'logout') return redirect('/', sessionCookie('', 0))
  if (action === 'kakao' || action === 'naver') {
    const id = await authEnv(action === 'kakao' ? 'KAKAO_REST_KEY' : 'NAVER_CLIENT_ID')
    if (!id) return redirect(`/login?error=${action}-soon`)
    const state = crypto.randomUUID()
    const cb = `${origin(request)}/auth/${action}-callback`
    const next = safeNext(url.searchParams.get('next'))
    const authorize =
      action === 'kakao'
        ? `https://kauth.kakao.com/oauth/authorize?response_type=code&client_id=${id}&redirect_uri=${encodeURIComponent(cb)}&state=${state}`
        : `https://nid.naver.com/oauth2.0/authorize?response_type=code&client_id=${id}&redirect_uri=${encodeURIComponent(cb)}&state=${state}`
    return new Response(null, { status: 302, headers: [['location', authorize], ['set-cookie', `nf_oauth=${state}|${encodeURIComponent(next)}; Path=/auth; Max-Age=600; HttpOnly; SameSite=Lax`]] })
  }
  if (action === 'kakao-callback' || action === 'naver-callback') {
    const provider = action.split('-')[0]
    const [state, nextEnc] = (request.headers.get('cookie')?.match(/nf_oauth=([^;]+)/)?.[1] ?? '').split('|')
    if (!state || state !== url.searchParams.get('state')) return redirect('/login?error=state')
    const code = url.searchParams.get('code')
    if (!code) return redirect('/login?error=denied')
    const cb = `${origin(request)}/auth/${action}`
    try {
      let profile: { id: string; email: string | null; nickname: string | null }
      if (provider === 'kakao') {
        const body = new URLSearchParams({ grant_type: 'authorization_code', client_id: await authEnv('KAKAO_REST_KEY'), redirect_uri: cb, code })
        const secret = await authEnv('KAKAO_CLIENT_SECRET')
        if (secret) body.set('client_secret', secret)
        const tok = (await (await fetch('https://kauth.kakao.com/oauth/token', { method: 'POST', body })).json()) as { access_token?: string }
        const me = (await (await fetch('https://kapi.kakao.com/v2/user/me', { headers: { authorization: `Bearer ${tok.access_token}` } })).json()) as { id: number; kakao_account?: { email?: string; profile?: { nickname?: string } } }
        profile = { id: String(me.id), email: me.kakao_account?.email ?? null, nickname: me.kakao_account?.profile?.nickname ?? null }
      } else {
        const q = new URLSearchParams({ grant_type: 'authorization_code', client_id: await authEnv('NAVER_CLIENT_ID'), client_secret: await authEnv('NAVER_CLIENT_SECRET'), code, state })
        const tok = (await (await fetch(`https://nid.naver.com/oauth2.0/token?${q}`)).json()) as { access_token?: string }
        const me = (await (await fetch('https://openapi.naver.com/v1/nid/me', { headers: { authorization: `Bearer ${tok.access_token}` } })).json()) as { response: { id: string; email?: string; nickname?: string } }
        profile = { id: me.response.id, email: me.response.email ?? null, nickname: me.response.nickname ?? null }
      }
      const member = await upsertMember(provider, profile.id, profile.email, profile.nickname)
      if (!member || member.deleted_at) return redirect('/login?error=closed')
      return redirect(safeNext(decodeURIComponent(nextEnc ?? '')), sessionCookie(await signSession(member.id)))
    } catch {
      return redirect('/login?error=oauth')
    }
  }
  return new Response('Not found', { status: 404 })
}

// /auth/email: { mode: 'signup'|'login', email, password, nickname? }
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  if ((await params).action !== 'email') return new Response('Not found', { status: 404 })
  const body = (await request.json().catch(() => ({}))) as { mode?: string; email?: string; password?: string; nickname?: string }
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || password.length < 8) return Response.json({ error: '이메일과 8자 이상 비밀번호를 확인해 주세요.' }, { status: 400 })
  const existing = await first<{ id: number; pw_hash: string | null; deleted_at: string | null }>("SELECT id, pw_hash, deleted_at FROM members WHERE provider = 'email' AND provider_id = ?", email)
  if (body.mode === 'signup') {
    if (existing) return Response.json({ error: '이미 가입된 이메일이에요. 로그인해 주세요.' }, { status: 409 })
    const member = await upsertMember('email', email, email, String(body.nickname ?? '').trim().slice(0, 20) || email.split('@')[0], await hashPassword(password))
    if (!member) return Response.json({ error: '가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, { status: 503 })
    return Response.json({ ok: true }, { headers: { 'set-cookie': sessionCookie(await signSession(member.id)) } })
  }
  if (!existing || existing.deleted_at || !(await verifyPassword(password, existing.pw_hash))) return Response.json({ error: '이메일 또는 비밀번호가 맞지 않아요.' }, { status: 401 })
  await upsertMember('email', email, email, null)
  return Response.json({ ok: true }, { headers: { 'set-cookie': sessionCookie(await signSession(existing.id)) } })
}
