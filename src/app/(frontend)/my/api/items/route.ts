import { currentMember } from '@/lib/auth'
import { all, run } from '@/lib/data/db'

export const dynamic = 'force-dynamic'
const KINDS = ['supplement', 'report', 'diet', 'bookmark']

export async function GET(request: Request) {
  const member = await currentMember()
  if (!member) return Response.json({ error: 'login' }, { status: 401 })
  const kind = new URL(request.url).searchParams.get('kind')
  const rows = await all('SELECT id, kind, ref, title, data, day, created_at FROM member_items WHERE member_id = ? AND deleted_at IS NULL' + (kind ? ' AND kind = ?' : '') + ' ORDER BY created_at DESC LIMIT 200', ...(kind ? [member.id, kind] : [member.id]))
  return Response.json({ items: rows }, { headers: { 'cache-control': 'no-store' } })
}

// Add: { kind, ref, title, data, day }. Remove: { remove: id } → soft delete (deleted_at).
export async function POST(request: Request) {
  const member = await currentMember()
  if (!member) return Response.json({ error: 'login' }, { status: 401 })
  const body = (await request.json().catch(() => ({}))) as { kind?: string; ref?: string; title?: string; data?: unknown; day?: string; remove?: number }
  const now = new Date().toISOString()
  if (body.remove) {
    await run('UPDATE member_items SET deleted_at = ? WHERE id = ? AND member_id = ?', now, Number(body.remove), member.id)
    return Response.json({ ok: true })
  }
  if (!body.kind || !KINDS.includes(body.kind)) return Response.json({ error: 'kind' }, { status: 400 })
  const res = await run(
    'INSERT INTO member_items (member_id, kind, ref, title, data, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    member.id,
    body.kind,
    String(body.ref ?? '').slice(0, 80) || null,
    String(body.title ?? '').slice(0, 120) || null,
    body.data == null ? null : JSON.stringify(body.data).slice(0, 20000),
    body.day ? String(body.day).slice(0, 10) : null,
    now,
  )
  return Response.json({ ok: res.ok, id: res.id })
}
