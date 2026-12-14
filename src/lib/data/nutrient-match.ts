// 성분 이름 매칭: 사전(nutrient-dict) 패턴을 긴 것부터 보고, 이미 더 긴 이름에 잡힌 글자 구간은 다시 잡지 않습니다.
// "비타민B12"가 "비타민B1" 패턴에 먼저 걸려 티아민으로 판정·집계되던 문제를 읽기 경로에서 막는 공통 규칙입니다.
// (scripts/data/normalize.mjs의 같은 규칙은 데이터 재빌드용이라 따로 두었습니다.)
import { NUTRIENT_DICT, type DictEntry } from './refs'

type PatternHit = { entry: DictEntry; pattern: string }

const PATTERNS: PatternHit[] = NUTRIENT_DICT.flatMap((entry) => entry.patterns.map((pattern) => ({ entry, pattern }))).sort(
  (a, b) => b.pattern.length - a.pattern.length,
)

// 텍스트에 나온 성분 slug 목록(사전 순서). 겹치는 구간은 긴 이름이 이깁니다.
export function nutrientSlugsIn(...texts: (string | null | undefined)[]): string[] {
  const text = texts.filter(Boolean).join('\n')
  if (!text) return []
  const taken: { from: number; to: number }[] = []
  const found = new Set<string>()
  for (const { entry, pattern } of PATTERNS) {
    let from = 0
    for (;;) {
      const at = text.indexOf(pattern, from)
      if (at < 0) break
      const to = at + pattern.length
      if (!taken.some((span) => at < span.to && to > span.from)) {
        found.add(entry.slug)
        taken.push({ from: at, to })
      }
      from = at + 1
    }
  }
  return NUTRIENT_DICT.filter((entry) => found.has(entry.slug)).map((entry) => entry.slug)
}

export const nutrientSlugSet = (...texts: (string | null | undefined)[]) => new Set(nutrientSlugsIn(...texts))

// 한 성분의 이름을 품고 있는 다른 성분의 더 긴 이름(비타민B1 ⊂ 비타민B12). 집계에서 가려진 제품을 빼는 데 씁니다.
export function shadowPatterns(slug: string): string[] {
  const own = NUTRIENT_DICT.find((entry) => entry.slug === slug)
  if (!own) return []
  const out = new Set<string>()
  for (const other of NUTRIENT_DICT) {
    if (other.slug === slug) continue
    for (const longer of other.patterns) {
      if (own.patterns.some((shorter) => longer !== shorter && longer.includes(shorter))) out.add(longer)
    }
  }
  return [...out]
}

// 제품 수 집계(products.ingredients.slugs)를 저장된 값에만 기대지 않기 위한 보정 조건.
// 저장된 slugs는 빌드 산출물이라 B12 제품이 B1로도 들어가 있습니다. 그래서 원문(기능성·원재료·기준규격·섭취방법)에서
// 더 긴 이름을 지우고 자기 이름이 남는 행만 셉니다. 가려진 이름이 없는 성분은 지금처럼 slugs 존재만 봅니다.
const LABEL_TEXT = "((coalesce(functionality,'') || ' ' || coalesce(raw_materials,'') || ' ' || coalesce(standard,'') || ' ' || coalesce(intake,'')))"

export function nutrientCountWhere(slugs: string[]): { sql: string; params: string[] } {
  const params: string[] = []
  const conditions: string[] = []
  for (const slug of [...new Set(slugs.filter(Boolean))]) {
    const shadow = shadowPatterns(slug)
    const own = NUTRIENT_DICT.find((entry) => entry.slug === slug)?.patterns ?? []
    if (!shadow.length) {
      conditions.push('ingredients LIKE ?')
      params.push(`%"${slug}"%`)
      continue
    }
    // SQL 문자열과 바인딩 순서를 같은 자리에서 쌓습니다(순서가 어긋나면 조용히 엉뚱한 수가 나옵니다).
    const terms: string[] = ['ingredients LIKE ?']
    params.push(`%"${slug}"%`)
    const noShadow = shadow.map((label) => {
      params.push(`%${label}%`)
      return `${LABEL_TEXT} NOT LIKE ?`
    })
    const genuine = own.map((pattern) => {
      let text = LABEL_TEXT
      for (const label of shadow) {
        text = `replace(${text}, ?, '')`
        params.push(label)
      }
      params.push(`%${pattern}%`)
      return `${text} LIKE ?`
    })
    conditions.push(`(${terms[0]} AND ((${noShadow.join(' AND ')}) OR (${genuine.join(' OR ')})))`)
  }
  return { sql: conditions.length ? `(${conditions.join(' OR ')})` : '0', params }
}
