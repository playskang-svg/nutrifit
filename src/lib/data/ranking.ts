import concernsJson from '@/data/concerns.json'

import { dictBySlug } from './refs'

// Ranking list ids (rankings.list) ↔ readable labels and URLs. No popularity data: lists are built from
// public criteria only (기능성 종수, 1일 함량 표기, 성인 권장량 충족, 위해 이력 없음, 신고 연도).
const CONCERNS = concernsJson as { slug: string; name: string; emoji: string }[]
const SEXAGE: Record<string, string> = { 'M-25': '20대 남성', 'M-35': '30대 남성', 'M-45': '40대 남성', 'M-55': '50대 남성', 'M-70': '60대 이상 남성', 'F-25': '20대 여성', 'F-35': '30대 여성', 'F-45': '40대 여성', 'F-55': '50대 여성', 'F-70': '60대 이상 여성' }

export const RANK_TABS = [
  { kind: 'all', label: '전체', href: '/ranking' },
  { kind: 'sexage', label: '성별·연령', href: '/ranking/sexage/F-25' },
  { kind: 'nutrient', label: '성분별', href: '/ranking/nutrient/arginine' },
  { kind: 'concern', label: '건강고민별', href: '/ranking/concern/anemia' },
  { kind: 'life', label: '임신·수유', href: '/ranking/life/lactating' },
]

export function listLabel(list: string) {
  const [kind, key] = list.split(':')
  if (kind === 'all') return '전체'
  if (kind === 'sexage') return SEXAGE[key] ?? key
  if (kind === 'concern') return CONCERNS.find((c) => c.slug === key)?.name ?? key
  if (kind === 'nutrient') return dictBySlug(key)?.name ?? key
  if (kind === 'life') return key === 'pregnant' ? '임신 중' : '수유 중'
  return list
}
export const listPath = (list: string) => (list === 'all' ? '/ranking' : `/ranking/${list.replace(':', '/')}`)
export const listsOfKind = (kind: string, all: string[]) => all.filter((l) => l.startsWith(`${kind}:`))

export const RANK_CRITERIA = [
  '식약처에 기능성이 인정된 원료를 몇 가지 담았는지(기능성 종수)',
  '1일 섭취량 기준 함량을 제품 정보에 숫자로 적었는지(표기 성분 수)',
  '표기 함량이 2025 한국인 영양소 섭취기준 성인 권장량(또는 충분섭취량)을 얼마나 채우는지(최대 100%)',
  '상한섭취량을 넘는 성분이 없는지, 식약처 위해·회수 이력이 없는지(있으면 제외)',
  '최근 신고 제품 우선(같은 점수일 때)',
]
