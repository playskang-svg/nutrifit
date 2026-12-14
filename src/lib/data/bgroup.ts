// 비타민B군은 성분 하나가 아니라 8가지 B 성분을 묶은 이름이라 성분 사전(nutrient-dict)에 key가 없습니다.
// 그래서 B군 허브(/nutrients/vitamin-b-complex)는 성분별 2025 KDRIs와 식약처 고시 기능성을 이 목록으로 모아 보여 줍니다.
// 수치는 refs.json(2025 한국인 영양소 섭취기준)만 쓰고, 문구는 hf_ingredients(식약처 고시 원료정보)만 옮깁니다.
import { all } from './db'
import { deletedIngredients, type HfIngredient } from './products'

export type BMember = {
  // 성분 허브 slug
  slug: string
  // refs.json(KDRIs 2025) 키
  key: string
  label: string
  // hf_ingredients 원료명에 이 조각이 들어 있으면 그 성분으로 봅니다. 긴 조각이 이깁니다(비타민 B12 > 비타민 B1).
  patterns: string[]
}

export const BG_SLUG = 'vitamin-b-complex'

export const B_MEMBERS: BMember[] = [
  { slug: 'vitamin-b1', key: 'thiamin_mg', label: '비타민B1(티아민)', patterns: ['비타민 B1', '비타민B1', '티아민'] },
  { slug: 'vitamin-b2', key: 'riboflavin_mg', label: '비타민B2(리보플라빈)', patterns: ['비타민 B2', '비타민B2', '리보플라빈'] },
  { slug: 'niacin', key: 'niacin_mg', label: '나이아신', patterns: ['나이아신', '니코틴산'] },
  { slug: 'pantothenic-acid', key: 'pantothenic_mg', label: '판토텐산', patterns: ['판토텐산'] },
  { slug: 'vitamin-b6', key: 'vitB6_mg', label: '비타민B6', patterns: ['비타민 B6', '비타민B6', '피리독신'] },
  { slug: 'biotin', key: 'biotin_ug', label: '비오틴', patterns: ['비오틴'] },
  { slug: 'folate', key: 'folate_ugDFE', label: '엽산', patterns: ['엽산'] },
  { slug: 'vitamin-b12', key: 'vitB12_ug', label: '비타민B12', patterns: ['비타민 B12', '비타민B12', '코발라민'] },
]

export const bMemberOf = (slug: string) => B_MEMBERS.find((member) => member.slug === slug) ?? null

// 원료명을 B 성분 하나로 붙입니다. "비타민 B12"가 "비타민 B1"에도 걸리므로 가장 긴 조각을 고릅니다.
const memberByName = (name: string | null | undefined) => {
  const text = String(name ?? '')
  let best: { member: BMember; length: number } | null = null
  for (const member of B_MEMBERS) {
    for (const pattern of member.patterns) {
      if (text.includes(pattern) && (!best || pattern.length > best.length)) best = { member, length: pattern.length }
    }
  }
  return best?.member ?? null
}

// 원료 표 전체를 한 번 읽어 성분별로 나누므로, Worker 인스턴스마다 12시간 캐시를 둡니다.
const CACHE_TTL = 12 * 3600_000
let cache: { at: number; value: Map<string, HfIngredient> } | null = null

// B 성분 8가지의 고시 원료 1건씩. 원료명으로 성분을 정하기 때문에 DB의 nutrient_slug 값이 어긋나 있어도 제자리에 놓입니다.
export async function bGroupIngredients() {
  if (cache && Date.now() - cache.at < CACHE_TTL) return cache.value
  const [rows, gone] = await Promise.all([all<HfIngredient>('SELECT * FROM hf_ingredients'), deletedIngredients()])
  const removed = new Set(gone.map((change) => change.id))
  const picked = new Map<string, HfIngredient>()
  for (const row of rows) {
    if (removed.has(row.id)) continue
    const member = memberByName(row.name)
    if (!member) continue
    const kept = picked.get(member.slug)
    // 같은 성분에 여러 건이 있으면 이름이 가장 짧은(대표) 고시형 원료를 남깁니다.
    if (!kept || String(row.name ?? '').length < String(kept.name ?? '').length) picked.set(member.slug, row)
  }
  if (picked.size) cache = { at: Date.now(), value: picked }
  return picked
}
