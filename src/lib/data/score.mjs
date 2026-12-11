// Shared by the Worker (TypeScript imports) and scripts/data/build-data.mjs. Plain JS so both can load it.

const num = (v) => (v == null ? null : Array.isArray(v) ? Math.max(...v) : v)

/** KDRI values for one person from a refs.json nutrient entry. sex: 'M'|'F', life: 'pregnant'|'lactating'|null */
export function kdriForRef(ref, sex, age, life = null) {
  if (!ref?.kdri?.length) return null
  const sexKo = sex === 'M' ? '남자' : '여자'
  const base = ref.kdri.find((g) => !g.life && (g.sex === sexKo || g.sex === '공통') && g.unit === 'year' && (g.from ?? 0) <= age && (g.to == null || age <= g.to))
  if (!base) return null
  const out = { EAR: num(base.EAR), RNI: num(base.RNI), AI: num(base.AI), UL: num(base.UL), CDRR: num(base.CDRR) }
  if (life && sex === 'F') {
    const row = ref.kdri.find((g) => g.life === (life === 'pregnant' ? '임신' : '수유'))
    if (row) {
      for (const field of ['EAR', 'RNI', 'AI', 'UL', 'CDRR']) {
        const v = num(row[field])
        if (v == null) continue
        out[field] = row.inc?.includes(field) ? (out[field] ?? 0) + v : v
      }
    }
  }
  return out
}

// Label units → the KDRI unit of the nutrient key (μg vs mg, IU for vitamin D/E).
export function toKeyUnit(amount, unit, key) {
  if (amount == null) return null
  const u = String(unit ?? '').replace(/\s/g, '')
  const target = key.endsWith('_ug') || key.endsWith('_ugRAE') || key.endsWith('_ugDFE') ? 'ug' : key.endsWith('_g') ? 'g' : 'mg'
  if (u === 'IU') {
    if (key === 'vitD_ug') return amount * 0.025
    if (key === 'vitE_mgATE') return amount * 0.67
    if (key === 'vitA_ugRAE') return amount * 0.3
    return null
  }
  const base = u.startsWith('μg') ? 'ug' : u.startsWith('mg') ? 'mg' : u === 'g' ? 'g' : null
  if (!base) return null
  const factor = { ug: 1e-3, mg: 1, g: 1000 }
  return (amount * factor[base]) / factor[target]
}

/**
 * Judge one daily total against KDRI: 'low' (< EAR or < 75% of AI), 'ok', 'high' (> RNI×… no: > UL is 'over').
 * Returns { status, pct, target, ul }.
 */
export function judge(total, k) {
  if (!k) return { status: 'unknown', pct: null, target: null, ul: null }
  const target = k.RNI ?? k.AI ?? null
  const ul = k.UL ?? null
  const pct = target ? (total / target) * 100 : null
  let status = 'ok'
  if (ul != null && total > ul) status = 'over'
  else if (ul != null && total > ul * 0.8) status = 'near'
  else if (k.EAR != null ? total < k.EAR : pct != null && pct < 75) status = 'low'
  return { status, pct, target, ul }
}

/** Fit of one product's declared daily amounts for a person (0..1), and whether anything passes the UL. */
export function productFit(declared, refs, sex, age) {
  const scores = []
  let over = false
  for (const d of declared ?? []) {
    if (!d.key || d.daily == null) continue
    const k = kdriForRef(refs[d.key], sex, age)
    if (!k) continue
    const amount = toKeyUnit(d.daily, d.unit, d.key)
    if (amount == null) continue
    const target = k.RNI ?? k.AI
    if (k.UL != null && amount > k.UL) over = true
    if (target) scores.push(Math.min(amount / target, 1))
  }
  return { fit: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0, keyed: scores.length, over }
}
