import type { Declared, Product } from './products'
import { splitClaims } from './products'
import { kdriFor, nutrientRef } from './refs'
import { judge, toKeyUnit } from './score.mjs'

// One declared 성분 of a product, judged against 2025 KDRIs for a 30-something adult — the same rule the
// product page uses, so a hub table and a product page never disagree.
export type Verdict = { status: 'low' | 'ok' | 'near' | 'over' | 'unknown'; pct: number | null; target: number | null; ul: number | null }

export const STATUS: Record<Verdict['status'], { label: string; tone: string }> = {
  low: { label: '부족', tone: 'is-warn' },
  ok: { label: '적정', tone: 'is-ok' },
  near: { label: '상한 근접', tone: 'is-warn' },
  over: { label: '상한 초과', tone: 'is-bad' },
  unknown: { label: '기준 없음', tone: 'is-gray' },
}

export type Measure = { key: string | null; slugs: string[] }

export const declaredFor = (product: Product, measure: Measure): Declared | null => {
  const rows = product.ingredients.declared.filter((d) => (d.slug != null && measure.slugs.includes(d.slug)) || (measure.key != null && d.key === measure.key))
  return rows.find((d) => d.daily != null) ?? rows[0] ?? null
}

export function declaredVerdict(declared: Declared | null | undefined) {
  if (!declared || declared.daily == null || !declared.key) return null
  const ref = nutrientRef(declared.key)
  if (!ref?.kdri?.length) return null
  const amount = toKeyUnit(declared.daily, declared.unit, declared.key)
  if (amount == null) return null
  return { f: judge(amount, kdriFor(declared.key, 'F', 35)) as Verdict, m: judge(amount, kdriFor(declared.key, 'M', 35)) as Verdict }
}

// 기능성 문구를 원료 단위로 묶습니다: splitClaims가 남기는 "[칼슘]" 같은 머리 조각을 다음 문장과 합칩니다.
export function claimLines(text: string | null | undefined) {
  const out: string[] = []
  for (const part of splitClaims(text)) {
    if (/^\[[^\]]+\]$/.test(part) || !out.length) {
      out.push(part)
      continue
    }
    const last = out[out.length - 1]
    if (/^\[[^\]]+\]$/.test(last)) out[out.length - 1] = `${last} ${part}`
    else out.push(part)
  }
  return out
}

// Every declared row of a product that belongs to one of the measured 성분 (비타민B군처럼 여러 개).
export function declaredRowsFor(product: Product, measures: Measure[], limit = 2) {
  const slugs = new Set(measures.flatMap((measure) => measure.slugs))
  const keys = new Set(measures.map((measure) => measure.key).filter((key): key is string => key != null))
  return product.ingredients.declared
    .filter((d) => (d.slug != null && slugs.has(d.slug)) || (d.key != null && keys.has(d.key)))
    .sort((a, b) => Number(b.daily != null) - Number(a.daily != null))
    .slice(0, limit)
}
