import { cookies } from 'next/headers'

import { first, run } from '@/lib/data/db'

// Member sessions for nutrifit-data (not Payload users). Cookie: nf_session = base64url(payload).hmac, httpOnly, 30 days.
export const SESSION_COOKIE = 'nf_session'
const MAX_AGE = 60 * 60 * 24 * 30
const enc = new TextEncoder()

async function envValue(name: string): Promise<string> {
  if (process.env[name]) return process.env[name] as string
  try {
    const mod = (await import('@payload-config')) as unknown as { cloudflareEnv?: Record<string, unknown> }
    const v = mod.cloudflareEnv?.[name]
    return typeof v === 'string' ? v : ''
  } catch {
    return ''
  }
}
export const authEnv = envValue

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function hmac(data: string) {
  const secret = (await envValue('SESSION_SECRET')) || (await envValue('PAYLOAD_SECRET'))
  if (!secret) throw new Error('SESSION_SECRET missing')
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))))
}

export async function signSession(memberId: number) {
  const body = b64url(enc.encode(JSON.stringify({ m: memberId, e: Math.floor(Date.now() / 1000) + MAX_AGE })))
  return `${body}.${await hmac(body)}`
}

export async function readSession(token: string | undefined | null): Promise<number | null> {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  try {
    if ((await hmac(body)) !== sig) return null
    const data = JSON.parse(new TextDecoder().decode(fromB64url(body))) as { m: number; e: number }
    return data.e > Date.now() / 1000 ? data.m : null
  } catch {
    return null
  }
}

export const sessionCookie = (value: string, maxAge = MAX_AGE) =>
  `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`

export type Member = { id: number; email: string | null; nickname: string | null; provider: string }

export async function currentMember(): Promise<Member | null> {
  const id = await readSession((await cookies()).get(SESSION_COOKIE)?.value)
  if (!id) return null
  return first<Member>('SELECT id, email, nickname, provider FROM members WHERE id = ? AND deleted_at IS NULL', id)
}

// PBKDF2-SHA256, 100k iterations (Workers cap), 16-byte salt: "pbkdf2$100000$salt$hash".
export async function hashPassword(password: string, saltB64?: string, iterations = 100_000) {
  const salt = saltB64 ? fromB64url(saltB64) : crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
  return `pbkdf2$${iterations}$${b64url(salt)}$${b64url(new Uint8Array(bits))}`
}
export async function verifyPassword(password: string, stored: string | null) {
  if (!stored) return false
  const [, iter, salt] = stored.split('$')
  const again = await hashPassword(password, salt, Number(iter))
  // constant-time compare
  if (again.length !== stored.length) return false
  let diff = 0
  for (let i = 0; i < again.length; i++) diff |= again.charCodeAt(i) ^ stored.charCodeAt(i)
  return diff === 0
}

// Upsert a member from a provider identity; never deletes.
export async function upsertMember(provider: string, providerId: string, email: string | null, nickname: string | null, pwHash: string | null = null) {
  const now = new Date().toISOString()
  await run(
    `INSERT INTO members (provider, provider_id, email, nickname, pw_hash, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(provider, provider_id) DO UPDATE SET last_login_at = excluded.last_login_at, nickname = COALESCE(members.nickname, excluded.nickname)`,
    provider,
    providerId,
    email,
    nickname,
    pwHash,
    now,
    now,
  )
  return first<Member & { deleted_at: string | null }>('SELECT id, email, nickname, provider, deleted_at FROM members WHERE provider = ? AND provider_id = ?', provider, providerId)
}
