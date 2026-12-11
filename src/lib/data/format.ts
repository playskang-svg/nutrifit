export const fmt = (v: number | null | undefined, digits = 1) => {
  if (v == null || !Number.isFinite(v)) return '-'
  const abs = Math.abs(v)
  const d = abs >= 100 ? 0 : abs >= 10 ? Math.min(digits, 1) : abs >= 1 ? digits : Math.max(digits, 2)
  return Number(v.toFixed(d)).toLocaleString('ko-KR')
}
export const won = (v: number | null | undefined) => (v == null ? '' : `${v.toLocaleString('ko-KR')}원`)
export const ymd = (v: string | null | undefined) => {
  if (!v) return ''
  const s = String(v).replace(/\D/g, '')
  return s.length >= 8 ? `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6, 8)}` : String(v)
}
export const year = () => new Date(Date.now() + 9 * 3600_000).getUTCFullYear()
export const clampText = (s: string | null | undefined, n: number) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1)}…` : t
}
