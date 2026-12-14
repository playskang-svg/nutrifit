// 성분 허브의 제품 비교 화면은 이 10개 성분에 먼저 만듭니다(검색 수요와 신고 제품 수가 큰 순서).
// measures: 제품 신고서(기준규격)의 표시 성분을 어떤 이름·단위로 비교할지. 섭취기준(KDRIs)이 없는 성분은
// key를 비워 두고 표시 함량만 비교합니다(권장량 대비 %를 만들어 내지 않기 위해서).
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
]

// 받침에 따라 '을/를'을 골라 문장이 어색해지지 않게 합니다(비타민C를 / 비타민B군을).
export const objectParticle = (word: string) => {
  const code = word.trim().slice(-1).charCodeAt(0)
  if (!(code >= 0xac00 && code <= 0xd7a3)) return '를'
  return (code - 0xac00) % 28 === 0 ? '를' : '을'
}

export const compareSpec = (slug: string): CompareSpec | null => COMPARE.find((spec) => spec.slug === slug) ?? null

export const comparePath = (slug: string) => `/nutrients/${slug}/compare`

// 한 성분을 비교할 때 제품 신고서에서 찾을 표시 성분 slug 목록.
export const matchSlugsOf = (spec: CompareSpec) => [...new Set(spec.measures.flatMap((measure) => measure.slugs))]
