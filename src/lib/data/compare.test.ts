import { describe, expect, it } from 'vitest'

import { compareTargetFor, type ComparePickInput } from './compare'

const product = (name: string, functionality: string | null, declared: [string | null, number | null][], raw: string | null = null): ComparePickInput => ({
  name,
  functionality,
  raw_materials: raw,
  ingredients: { declared: declared.map(([slug, daily]) => ({ slug, key: null as string | null, daily })) },
})

// 실제 신고서 모양(2026-12-14 라이브 제품 3개 + B군·종합비타민 변형)으로 고른 대표 성분을 확인합니다.
describe('product detail comparison target', () => {
  it('sends a 코큐텐 product to the Q10 comparison, not to vitamin C', () => {
    const p = product(
      '광동 코큐텐 ACE',
      '[코엔자임Q10] 항산화, 높은 혈압 감소에 도움을 줄 수 있음\n[비타민C] 결합조직 형성과 기능유지에 필요\n[셀레늄] 유해산소로부터 세포를 보호하는데 필요',
      [
        ['coq10', 100],
        ['vitamin-c', 30],
        ['selenium', 20],
      ],
      '코엔자임Q10, 비타민C, 산화아연',
    )
    expect(compareTargetFor(p)?.slug).toBe('coq10')
  })

  it('uses the 제품명 when the 기능성 문구 has no 원료명', () => {
    const p = product('닥터아람 혈행+코엔자임Q10', '(1) 기능성 내용 : 항산화·높은 혈압 감소에 도움을 줄 수 있음\n(1) 체내 에너지 생성에 필요', [
      ['coq10', 100],
      ['niacin', 7.5],
      ['chromium', 15],
    ])
    expect(compareTargetFor(p)?.slug).toBe('coq10')
  })

  it('keeps a milk thistle product on milk thistle even with B vitamins alongside', () => {
    const p = product('밀크씨슬 실리마린 130', '[밀크씨슬추출물] 간 건강에 도움을 줄 수 있음\n[비타민B1] 탄수화물과 에너지 대사에 필요', [
      ['milk-thistle', 130],
      ['vitamin-b1', 1.2],
    ])
    expect(compareTargetFor(p)?.slug).toBe('milk-thistle')
  })

  it('still picks vitamin C for a vitamin C product', () => {
    const p = product('고려은단 비타민C 1000', '[비타민C] 결합조직 형성과 기능유지에 필요', [
      ['vitamin-c', 1000],
      ['zinc', 5],
    ])
    expect(compareTargetFor(p)?.slug).toBe('vitamin-c')
  })

  it('does not send a B12-only product to the B1 comparison', () => {
    const p = product('메가도스 비타민B12 2000', '[비타민B12] 정상적인 엽산 대사에 필요', [['vitamin-b12', 2000]])
    expect(compareTargetFor(p)?.slug).not.toBe('vitamin-b1')
    expect(compareTargetFor(p)).toBeNull()
  })

  it('sends a B-complex product to the B group comparison', () => {
    const p = product('액티브 비타민B 컴플렉스', '[비타민B1] 탄수화물과 에너지 대사\n[비타민B12] 정상적인 엽산 대사', [
      ['vitamin-b1', 1.2],
      ['vitamin-b2', 1.4],
      ['vitamin-b6', 1.5],
      ['vitamin-b12', 2.4],
    ])
    expect(compareTargetFor(p)?.slug).toBe('vitamin-b-complex')
  })

  it('follows the first 기능성 원료 for an all-in-one product', () => {
    const p = product('2030 에너지 올인원', '[밀크씨슬추출물] (1)간 건강에 도움을 줄 수 있음\n[칼슘] (1)뼈와 치아 형성에 필요', [
      ['calcium', 252],
      ['magnesium', 94.4],
      ['vitamin-c', 120],
      ['vitamin-d', 10],
      ['zinc', 8],
    ], '밀크씨슬추출물, 산화마그네슘, 탄산칼슘, 비타민C, 산화아연')
    expect(compareTargetFor(p)?.slug).toBe('milk-thistle')
  })

  it('links nothing when no compare 화면 has that 성분', () => {
    const p = product('루테인 지아잔틴', '[마리골드꽃추출물] 황반색소밀도 유지', [['lutein', 20]])
    expect(compareTargetFor(p)?.slug).toBe('lutein')
    expect(compareTargetFor(product('아무 영양제', null, []))).toBeNull()
  })
})
