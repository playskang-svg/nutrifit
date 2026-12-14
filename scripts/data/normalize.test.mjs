import { describe, expect, it } from 'vitest'

import { detectIngredients, dictForLabel, normalizeProduct, parseDeclared } from './normalize.mjs'

// 사전은 긴 이름이 이겨야 합니다: "비타민B12"가 "비타민B1"로 먼저 풀리면 B12 제품이 티아민 기준으로 판정·집계됩니다.
describe('ingredient name matching', () => {
  it('resolves B vitamins to their own entry, spacing variants included', () => {
    expect(dictForLabel('비타민B1')?.slug).toBe('vitamin-b1')
    expect(dictForLabel('비타민 B1')?.slug).toBe('vitamin-b1')
    expect(dictForLabel('비타민B2')?.slug).toBe('vitamin-b2')
    expect(dictForLabel('비타민B6')?.slug).toBe('vitamin-b6')
    expect(dictForLabel('비타민B12')?.slug).toBe('vitamin-b12')
    expect(dictForLabel('비타민 B12')?.slug).toBe('vitamin-b12')
    expect(dictForLabel('시아노코발라민')?.slug).toBe('vitamin-b12')
    expect(dictForLabel('티아민질산염')?.slug).toBe('vitamin-b1')
    expect(dictForLabel('정체불명')).toBeNull()
  })

  it('reads a B12 label as B12, not as thiamin', () => {
    const rows = parseDeclared('1) 비타민B12: 표시량(22 μg/1일 섭취량)의 80~180%', '1일 1회, 1회 1정')
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ label: '비타민B12', slug: 'vitamin-b12', key: 'vitB12_ug', daily: 22, basis: 'day' })
  })

  it('keeps both when a B-complex declares B1 and B12', () => {
    const rows = parseDeclared('1) 비타민B1: 1.2mg/1일 섭취량\n2) 비타민B2: 1.4mg/1일 섭취량\n3) 비타민B6: 1.5mg/1일 섭취량\n4) 비타민B12: 2.4μg/1일 섭취량', '1일 1회 1정')
    expect(rows.map((r) => r.slug)).toEqual(['vitamin-b1', 'vitamin-b2', 'vitamin-b6', 'vitamin-b12'])
    expect(rows.map((r) => r.key)).toEqual(['thiamin_mg', 'riboflavin_mg', 'vitB6_mg', 'vitB12_ug'])
  })

  it('does not tag a B12-only product with vitamin-b1', () => {
    const slugs = detectIngredients('[비타민B12] 정상적인 엽산 대사에 필요', '시아노코발라민, 결정셀룰로스')
    expect(slugs).toContain('vitamin-b12')
    expect(slugs).not.toContain('vitamin-b1')
  })

  it('counts B1 when thiamin is really there', () => {
    expect(detectIngredients('[비타민B1] 탄수화물과 에너지 대사에 필요', '벤포티아민')).toEqual(['vitamin-b1'])
    const both = detectIngredients('[비타민B1] 탄수화물과 에너지 대사에 필요\n[비타민B12] 정상적인 엽산 대사에 필요', '비타민B12혼합제제')
    expect(both).toContain('vitamin-b1')
    expect(both).toContain('vitamin-b12')
  })

  it('leaves other nutrients as they were', () => {
    expect(detectIngredients('비타민D3혼합제제')).toEqual(['vitamin-d'])
    expect(detectIngredients('마리골드꽃추출물(루테인)')).toEqual(['lutein'])
    expect(detectIngredients('EPA 및 DHA 함유 유지(정제어유)')).toEqual(['omega-3'])
    expect(detectIngredients('프락토올리고당')).toEqual(['prebiotics'])
    expect(detectIngredients('산화아연')).toEqual(['zinc'])
  })

  it('reads the sample fixture products end to end', async () => {
    const { items } = (await import('./fixtures/hf-products.sample.json', { with: { type: 'json' } })).default
    const byName = new Map(items.map((item) => [item.PRDLST_NM, normalizeProduct(item)]))
    expect(byName.get('[샘플] 데일리 비타민D 칼슘').ingredients.slugs).toEqual(expect.arrayContaining(['calcium', 'vitamin-d']))
    expect(byName.get('[샘플] 루테인 지아잔틴 아이케어').ingredients.slugs).toEqual(expect.arrayContaining(['lutein', 'vitamin-a']))
    expect(byName.get('[샘플] 알티지 오메가3 1000').ingredients.slugs).toEqual(expect.arrayContaining(['omega-3', 'vitamin-e']))
    expect(byName.get('[샘플] 장건강 프로바이오틱스').ingredients.slugs).toEqual(expect.arrayContaining(['probiotics', 'zinc']))
    for (const product of byName.values()) expect(product.ingredients.slugs).not.toContain('vitamin-b1')
    expect(byName.get('[샘플] 데일리 비타민D 칼슘').ingredients.declared.map((d) => d.slug)).toEqual(['calcium', 'vitamin-d'])
  })
})
