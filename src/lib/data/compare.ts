// 성분 허브의 제품 비교 화면은 이 10개 성분에 먼저 만듭니다(검색 수요와 신고 제품 수가 큰 순서).// measures: 제품 신고서(기준규격)의 표시 성분을 어떤 이름·단위로 비교할지. 섭취기준(KDRIs)이 없는 성분은
// key를 비워 두고 표시 함량만 비교합니다(권장량 대비 %를 만들어 내지 않기 위해서).
import { claimLines } from './declared'
import { nutrientSlugsIn } from './nutrient-match'

export type Measure = {
  // refs.json(KDRIs 2025) 키. 이 값이 있을 때만 권장량·상한 대비 판정을 붙입니다.
  key: string | null
  label: string
  // product.ingredients.declared[].slug — 제품이 이 성분을 표시했는지 판단하는 값.
  slugs: string[]
}

export type CompareSpec = {
  slug: string
  label: string
  headline: string
  lede: string
  measures: Measure[]
  // rankings.list 후보. 첫 목록을 우선 쓰고, 비어 있으면 다음 목록에서 채웁니다.
  lists: string[]
  // 표 아래 한 줄: 이 성분을 볼 때 특히 함께 확인할 것. 수치는 표에서만 보여 줍니다.
  note: string
}

export const COMPARE: CompareSpec[] = [
  {
    slug: 'vitamin-c',
    label: '비타민C',
    headline: '비타민C 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민C를 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 2025 한국인 영양소 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'vitC_mg', label: '비타민C', slugs: ['vitamin-c'] }],
    lists: ['nutrient:vitamin-c'],
    note: '신장질환이 있거나 신장결석을 앓은 적이 있으면 고함량 제품을 시작하기 전에 의사와 상의하세요.',
  },
  {
    slug: 'vitamin-d',
    label: '비타민D',
    headline: '비타민D 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민D를 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량(μg과 IU), 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'vitD_ug', label: '비타민D', slugs: ['vitamin-d'] }],
    lists: ['nutrient:vitamin-d'],
    note: '지용성 비타민이라 고함량을 오래 먹을 때는 상한섭취량을 함께 확인하세요.',
  },
  {
    slug: 'zinc',
    label: '아연',
    headline: '아연 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 아연을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'zinc_mg', label: '아연', slugs: ['zinc'] }],
    lists: ['nutrient:zinc'],
    note: '아연은 구리와 흡수에서 서로 영향을 줘서, 고함량을 오래 먹을 때는 구리 함량도 함께 보세요.',
  },
  {
    slug: 'omega-3',
    label: '오메가3',
    headline: '오메가3 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 오메가3(EPA·DHA)를 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량을 같은 단위로 바꿔 섭취기준 대비, 원재료, 주의사항, 가격 확인일과 함께 놓았습니다.',
    measures: [{ key: 'epa_dha_mg', label: 'EPA+DHA', slugs: ['omega-3'] }],
    lists: ['nutrient:omega-3'],
    note: 'EPA·DHA 합계로 표시하는 제품이 많고 g·mg 표기가 섞여 있어, 표에서는 같은 단위로 환산해 비교했어요. 항응고제를 먹고 있다면 함량을 의사·약사와 확인하세요.',
  },
  {
    slug: 'magnesium',
    label: '마그네슘',
    headline: '마그네슘 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 마그네슘을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'magnesium_mg', label: '마그네슘', slugs: ['magnesium'] }],
    lists: ['nutrient:magnesium'],
    note: '원료 형태(산화·구연산·글리시네이트 등)에 따라 표시 함량과 흡수 특성이 달라요. 표에는 제품이 표시한 1일 함량만 담았습니다.',
  },
  {
    slug: 'iron',
    label: '철분',
    headline: '철분 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 철을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'iron_mg', label: '철', slugs: ['iron'] }],
    lists: ['nutrient:iron'],
    note: '철 결핍은 혈액검사로 확인하는 것이 먼저예요. 위장 장애가 흔하니 고함량 제품은 나눠 먹는지, 상한섭취량을 넘지 않는지 확인하세요.',
  },
  {
    slug: 'folate',
    label: '엽산',
    headline: '엽산 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 엽산을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'folate_ugDFE', label: '엽산', slugs: ['folate'] }],
    lists: ['nutrient:folate'],
    note: '엽산 상한섭취량은 보충제·강화식품으로 먹는 합성 엽산에 적용돼요. 가임기 여성은 보충제 섭취 기준이 따로 있으니 진료 중이면 의사와 상의하세요.',
  },
  {
    slug: 'vitamin-b-complex',
    label: '비타민B군',
    headline: '비타민B군 제품 3개, B 성분끼리 나란히',
    lede: '비타민B군은 한 제품에 여러 B 성분이 함께 들어 있어요. 신고 정보에 B 성분을 많이 표시한 제품 3개를 골라 B1·B2·B6·B12·나이아신·엽산의 1일 함량과 섭취기준 대비를 같은 표에 놓았습니다.',
    measures: [
      { key: 'thiamin_mg', label: '비타민B1', slugs: ['vitamin-b1'] },
      { key: 'riboflavin_mg', label: '비타민B2', slugs: ['vitamin-b2'] },
      { key: 'vitB6_mg', label: '비타민B6', slugs: ['vitamin-b6'] },
      { key: 'vitB12_ug', label: '비타민B12', slugs: ['vitamin-b12'] },
      { key: 'niacin_mg', label: '나이아신', slugs: ['niacin'] },
      { key: 'folate_ugDFE', label: '엽산', slugs: ['folate'] },
    ],
    lists: ['nutrient:vitamin-b6', 'nutrient:vitamin-b12', 'nutrient:vitamin-b1', 'nutrient:vitamin-b2'],
    note: 'B 성분마다 기준과 상한이 달라서, 제품이 표시한 성분만 표에 담았어요. 상한이 있는 B6·나이아신·엽산은 상한 대비도 함께 보세요.',
  },
  {
    slug: 'calcium',
    label: '칼슘',
    headline: '칼슘 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 칼슘을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 섭취기준 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'calcium_mg', label: '칼슘', slugs: ['calcium'] }],
    lists: ['nutrient:calcium'],
    note: '한 번에 흡수되는 칼슘 양에는 한계가 있어 나눠 먹는 제품이 많아요. 표의 1일 함량은 하루 총량이에요.',
  },
  {
    slug: 'lutein',
    label: '루테인',
    headline: '루테인 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 루테인을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 제품이 표시한 1일 함량과 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: null, label: '루테인', slugs: ['lutein'] }],
    lists: ['nutrient:lutein'],
    note: '루테인은 한국인 영양소 섭취기준(KDRIs)에 섭취기준이 없어 권장량 대비 %를 표시하지 않아요. 식약처가 인정한 기능성 문구와 표시 함량만 비교합니다.',
  },
  {
    slug: 'probiotics',
    label: '유산균',
    headline: '유산균 제품 3개, 같은 기준으로 나란히',
    lede: '유산균은 한국인 영양소 섭취기준(KDRIs)에 섭취기준이 없어 권장량 대비 %를 표시하지 않아요. 신고 정보에 유산균 수(CFU)를 숫자로 적은 제품 가운데 공개 지표 점수가 높은 3개를 골라, 1일 균 수와 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: null, label: '유산균 수(CFU)', slugs: ['probiotics'] }],
    lists: ['nutrient:probiotics'],
    note: '표의 숫자는 제품이 표시한 하루 총 균 수예요. 균주(프로바이오틱스 종류)와 보관 조건이 다르면 같은 균 수라도 의미가 달라지니, 균주명과 섭취 방법을 함께 보세요.',
  },
  {
    slug: 'biotin',
    label: '비오틴',
    headline: '비오틴 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비오틴을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량(μg·mg), 2025 한국인 영양소 섭취기준 충분섭취량 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'biotin_ug', label: '비오틴', slugs: ['biotin'] }],
    lists: ['nutrient:biotin'],
    note: '비오틴은 상한섭취량이 정해지지 않았어요. 다만 하루 수천 μg을 먹으면 갑상선·심장 관련 혈액검사 값이 실제와 다르게 나올 수 있다고 알려져 있어, 검사 전에는 복용 중인 함량을 의료진에게 알리는 게 좋습니다.',
  },
  {
    slug: 'vitamin-b6',
    label: '비타민B6',
    headline: '비타민B6 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민B6을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 2025 한국인 영양소 섭취기준 권장·상한 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'vitB6_mg', label: '비타민B6', slugs: ['vitamin-b6'] }],
    lists: ['nutrient:vitamin-b6'],
    note: '비타민B6는 성인 상한섭취량이 하루 50mg이에요. 고함량을 오래 먹을 때 손발 저림·따끔거림이 보고돼 고시도 이런 증상이 생기면 섭취를 멈추고 전문가와 상담하도록 정하고 있습니다.',
  },
  {
    slug: 'vitamin-b1',
    label: '비타민B1',
    headline: '비타민B1 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민B1을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 2025 한국인 영양소 섭취기준 권장섭취량 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'thiamin_mg', label: '비타민B1', slugs: ['vitamin-b1'] }],
    lists: ['nutrient:vitamin-b1'],
    note: '벤포티아민·푸르설티아민 같은 유도체로 적은 제품은 라벨 함량이 티아민으로 환산한 값과 다를 수 있어요. 표에는 제품이 표시한 1일 함량을 그대로 담았습니다.',
  },
  {
    slug: 'selenium',
    label: '셀레늄',
    headline: '셀레늄 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 셀레늄을 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량, 2025 한국인 영양소 섭취기준 권장·상한 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'selenium_ug', label: '셀레늄', slugs: ['selenium'] }],
    lists: ['nutrient:selenium'],
    note: '셀레늄 상한섭취량은 성인 하루 400μg이에요. 여러 제품을 함께 먹는다면 라벨의 셀레늄·셀렌 표기를 모두 더해 이 선을 넘지 않는지 확인하세요.',
  },
  {
    slug: 'coq10',
    label: '코엔자임Q10',
    headline: '코엔자임Q10 제품 3개, 같은 기준으로 나란히',
    lede: '코엔자임Q10은 섭취기준이 없어 권장량 대비 %를 만들지 않았어요. 신고 정보에 코엔자임Q10을 숫자로 적은 제품 가운데 공개 지표 점수가 높은 3개를 골라, 1일 함량과 원재료, 주의사항, 가격 확인일을 놓았습니다.',
    measures: [{ key: null, label: '코엔자임Q10', slugs: ['coq10'] }],
    lists: ['nutrient:coq10'],
    note: '식약처 고시 기능성은 하루 90~100mg 범위에서 인정돼요. 항응고제나 혈압약을 먹고 있다면 함량을 의사·약사와 먼저 확인하세요.',
  },
  {
    slug: 'milk-thistle',
    label: '밀크씨슬',
    headline: '밀크씨슬 제품 3개, 같은 기준으로 나란히',
    lede: '밀크씨슬은 실리마린으로 표시하는 제품이 많아 표의 성분 이름도 실리마린으로 맞췄어요. 섭취기준이 없어 권장량 대비 %는 표시하지 않고, 1일 실리마린 함량과 원재료, 주의사항, 가격 확인일만 비교합니다.',
    measures: [{ key: null, label: '실리마린', slugs: ['milk-thistle'] }],
    lists: ['nutrient:milk-thistle'],
    note: '고시 기능성은 실리마린 하루 130mg을 기준으로 인정돼요. 추출물로만 적고 실리마린 함량을 숫자로 표시하지 않은 제품은 표에 값이 없어 비교에서 빠집니다.',
  },
  {
    slug: 'red-ginseng',
    label: '홍삼',
    headline: '홍삼 제품 3개, 같은 기준으로 나란히',
    lede: '홍삼은 진세노사이드 Rg1·Rb1·Rg3의 합으로 표시하는 제품이 많아 표의 성분 이름도 그 합으로 맞췄어요. 섭취기준이 없어 권장량 대비 %는 표시하지 않고 1일 함량과 원재료, 주의사항, 가격 확인일을 비교합니다.',
    measures: [{ key: null, label: '진세노사이드(Rg1+Rb1+Rg3)', slugs: ['red-ginseng'] }],
    lists: ['nutrient:red-ginseng'],
    note: '고시는 진세노사이드 합으로 기능성별 하루 섭취량을 정해요. 농축액처럼 진세노사이드 함량을 숫자로 적지 않은 제품은 비교에서 빠지고, 항응고제·당뇨약을 먹는다면 의사와 상의하세요.',
  },
  {
    slug: 'vitamin-a',
    label: '비타민A',
    headline: '비타민A 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민A를 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량(μg RAE), 2025 한국인 영양소 섭취기준 권장·상한 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'vitA_ugRAE', label: '비타민A', slugs: ['vitamin-a'] }],
    lists: ['nutrient:vitamin-a'],
    note: '상한섭취량(성인 3,000μg RAE)은 레티놀 기준이에요. β-카로틴만 든 제품은 계산이 달라지고, 흡연자는 고용량 β-카로틴 보충제를 피하도록 권고돼요.',
  },
  {
    slug: 'vitamin-e',
    label: '비타민E',
    headline: '비타민E 영양제 3개, 같은 기준으로 나란히',
    lede: '신고 정보에 비타민E를 적은 제품 가운데 공개 지표 점수가 높은 3개를 골랐어요. 1일 함량(mg α-TE), 2025 한국인 영양소 섭취기준 충분섭취량·상한 대비, 원재료, 주의사항, 가격 확인일을 한 화면에 놓았습니다.',
    measures: [{ key: 'vitE_mgATE', label: '비타민E', slugs: ['vitamin-e'] }],
    lists: ['nutrient:vitamin-e'],
    note: '비타민E는 α-TE(알파-토코페롤 환산) 값으로 비교해요. 천연(d-)과 합성(dl-)은 같은 IU라도 mg α-TE가 달라 라벨의 mg α-TE를 보세요. 항응고제를 먹는다면 고함량 전에 의사와 상의하세요.',
  },
]

// 끝 글자를 한국어로 읽었을 때의 받침으로 '을/를'을 고릅니다(비타민C를 / 비타민B군을 / 비타민B6을 / 코엔자임Q10을).
// 숫자로 끝나는 이름은 그 숫자를 읽는 소리(1 일, 6 육, 10 십)로 판단합니다.
const DIGIT_KO = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
const hasFinal = (char: string) => {
  const code = char.charCodeAt(0)
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0
}
export const objectParticle = (word: string) => {
  // "비타민B1(티아민)"처럼 괄호로 끝나면 괄호 안 마지막 글자로 판단합니다.
  const last = word.trim().replace(/[\s)\]}>"'”’]+$/, '').slice(-1)
  if (/^[0-9]$/.test(last)) return hasFinal(DIGIT_KO[Number(last)]) ? '을' : '를'
  return hasFinal(last) ? '을' : '를'
}

export const topicParticle = (word: string) => (objectParticle(word) === '을' ? '은' : '는')

export const compareSpec = (slug: string): CompareSpec | null => COMPARE.find((spec) => spec.slug === slug) ?? null

export const comparePath = (slug: string) => `/nutrients/${slug}/compare`

// 한 성분을 비교할 때 제품 신고서에서 찾을 표시 성분 slug 목록.
export const matchSlugsOf = (spec: CompareSpec) => [...new Set(spec.measures.flatMap((measure) => measure.slugs))]

export type ComparePickInput = {
  name: string
  functionality: string | null
  raw_materials: string | null
  ingredients: { declared: { slug: string | null; key: string | null; daily: number | null }[] }
}

// 사전에 없는 시장 통용 이름. 제품명으로 대표 성분을 알아볼 때만 씁니다.
const NAME_ALIASES: Record<string, string[]> = { coq10: ['코큐텐'], 'omega-3': ['알티지'], collagen: ['저분자콜라겐'] }
const aliasIn = (slug: string, text: string) => (NAME_ALIASES[slug] ?? []).some((alias) => text.includes(alias))

const pickContext = (product: ComparePickInput) => ({
  name: new Set(nutrientSlugsIn(product.name)),
  claims: claimLines(product.functionality).map((line) => new Set(nutrientSlugsIn(line))),
  declaredAt: new Map(
    product.ingredients.declared.reduce<[string, number][]>((acc, row, index) => {
      if (row.slug && !acc.some(([slug]) => slug === row.slug)) acc.push([row.slug, index])
      return acc
    }, []),
  ),
  declaredWithAmount: new Set(product.ingredients.declared.filter((row) => row.slug != null && row.daily != null).map((row) => row.slug as string)),
  raw: new Set(nutrientSlugsIn(product.raw_materials)),
})

// 제품 상세의 "같은 성분 제품 비교" 대상은 그 제품의 대표 성분으로 고릅니다.
// 제품명 > 첫 기능성 문구 > 1일 함량이 적힌 표시 성분 순으로 무게를 두어, 코엔자임Q10 제품이 부원료인 비타민C 비교로
// 가던 문제를 막습니다. 어느 신호에도 안 걸리는 법칙(예: 종합비타민)만 표시 성분 순서대로 남습니다.
export function compareTargetFor(product: ComparePickInput): CompareSpec | null {
  const ctx = pickContext(product)
  let best: { spec: CompareSpec; score: number } | null = null
  for (const spec of COMPARE) {
    const slugs = matchSlugsOf(spec)
    const has = (set: Set<string>) => slugs.some((slug) => set.has(slug))
    const inName = slugs.some((slug) => ctx.name.has(slug) || aliasIn(slug, product.name))
    // 비교를 이어 줄 근거는 제품명·표시 성분·원재료입니다. 기능성 문구만 스치는 언급("엽산 대사" 같은)은 근거로 쓰지 않습니다.
    const declaredHit = slugs.some((slug) => ctx.declaredAt.has(slug))
    if (!inName && !declaredHit && !has(ctx.raw)) continue
    // 여러 성분을 한 표에 놓는 비교(B군 6종)는 그 제품이 실제로 두 가지 이상을 표시했을 때만 의미가 있습니다.
    if (spec.measures.length > 3 && spec.measures.filter((measure) => measure.slugs.some((slug) => ctx.declaredAt.has(slug))).length < 2) continue
    let score = inName ? 100 : 0
    // 기능성 문구의 첫 원료가 그 제품이 내세우는 핵심입니다(올인원 제품도 "[밀크씨슬] 간 건강"처럼 첫 줄에 대표 성분이 옵니다).
    const claimAt = ctx.claims.findIndex(has)
    if (claimAt === 0) score += 75
    else if (claimAt > 0) score += Math.max(6, 28 - claimAt * 6)
    const declaredAt = Math.min(...slugs.map((slug) => ctx.declaredAt.get(slug) ?? Number.POSITIVE_INFINITY))
    if (Number.isFinite(declaredAt)) score += declaredAt === 0 ? 40 : Math.max(3, 30 - declaredAt * 5)
    if (has(ctx.declaredWithAmount)) score += 8
    if (has(ctx.raw)) score += 3
    if (!best || score > best.score) best = { spec, score }
  }
  return best?.spec ?? null
}
