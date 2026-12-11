// Read access to the 'nutrifit-data' D1 database (binding DATA). The CMS database stays untouched.
// During `next build` (SKIP_REMOTE_BINDINGS) there is no database: callers get null and render an empty state.

type Value = string | number | null

let cached: D1Database | null | undefined

export async function dataDb(): Promise<D1Database | null> {
  if (cached !== undefined) return cached
  if (process.env.SKIP_REMOTE_BINDINGS) return null
  try {
    const mod = (await import('@payload-config')) as unknown as { cloudflareEnv?: { DATA?: D1Database } }
    cached = mod.cloudflareEnv?.DATA ?? null
  } catch {
    cached = null
  }
  return cached
}

export async function all<T>(sql: string, ...params: Value[]): Promise<T[]> {
  const db = await dataDb()
  if (!db) return []
  try {
    const res = await db.prepare(sql).bind(...params).all<T>()
    return res.results ?? []
  } catch (error) {
    console.error(JSON.stringify({ level: 'error', msg: 'data query failed', sql: sql.slice(0, 120), error: String(error) }))
    return []
  }
}

export async function first<T>(sql: string, ...params: Value[]): Promise<T | null> {
  const rows = await all<T>(sql, ...params)
  return rows[0] ?? null
}

export async function run(sql: string, ...params: Value[]): Promise<{ ok: boolean; id?: number }> {
  const db = await dataDb()
  if (!db) return { ok: false }
  const res = await db.prepare(sql).bind(...params).run()
  return { ok: res.success, id: Number(res.meta?.last_row_id ?? 0) || undefined }
}

// Pages scheduled for later (publish_at in the future) stay hidden until that day (KST).
export const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
