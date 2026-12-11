import keywordsJson from '@/data/gen/keywords.json'

// Search phrases from keywords.csv (네이버 검색량 기준) for titles/descriptions: 'A' 음식, 'B' 제품, 'C' 성분, 'D' 고민, 'F' 랭킹.
const KW = keywordsJson as Record<string, string[]>
export const keywordsFor = (type: 'A' | 'B' | 'C' | 'D' | 'E' | 'F', entity: string) => KW[`${type}:${entity}`] ?? []
// One extra phrase not already contained in the title, for the meta title tail.
export function extraPhrase(type: 'A' | 'B' | 'C' | 'D' | 'E' | 'F', entity: string, title: string) {
  return keywordsFor(type, entity).find((k) => !title.replace(/\s/g, '').includes(k.replace(/\s/g, ''))) ?? null
}
