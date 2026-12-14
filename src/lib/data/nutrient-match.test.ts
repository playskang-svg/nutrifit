import { describe, expect, it } from 'vitest'

import { nutrientCountWhere, nutrientSlugsIn, shadowPatterns } from './nutrient-match'

describe('nutrient name matching', () => {
  it('does not let a longer name fall back to a shorter one', () => {
    expect(nutrientSlugsIn('비타민B12 22μg', '시아노코발라민')).toEqual(['vitamin-b12'])
    expect(nutrientSlugsIn('비타민 B12')).toEqual(['vitamin-b12'])
    expect(nutrientSlugsIn('비타민B1 1.2mg')).toEqual(['vitamin-b1'])
  })

  it('keeps both when a B-complex really has both', () => {
    const slugs = nutrientSlugsIn('[비타민B1] 탄수화물과 에너지 대사\n[비타민B12] 정상적인 엽산 대사')
    expect(slugs).toContain('vitamin-b1')
    expect(slugs).toContain('vitamin-b12')
  })

  it('leaves the other 성분 alone', () => {
    expect(nutrientSlugsIn('비타민D3혼합제제')).toEqual(['vitamin-d'])
    expect(nutrientSlugsIn('마리골드꽃추출물(루테인)')).toEqual(['lutein'])
    expect(nutrientSlugsIn('EPA 및 DHA 함유 유지')).toEqual(['omega-3'])
    expect(nutrientSlugsIn('산화아연, 프락토올리고당')).toEqual(['zinc', 'prebiotics'])
  })

  it('knows which names hide vitamin-b1', () => {
    expect(shadowPatterns('vitamin-b1').sort()).toEqual(['비타민 B12', '비타민B12'])
    expect(shadowPatterns('vitamin-b12')).toEqual([])
    expect(shadowPatterns('vitamin-c')).toEqual([])
  })

  it('counts B12 products out of the B1 count, on a real SQLite table', async () => {
    const sqlite = await import('node:sqlite').catch((): null => null)
    if (!sqlite) return // Node without node:sqlite skips the DB part; the string rules above still run.
    const db = new sqlite.DatabaseSync(':memory:')
    db.exec(`CREATE TABLE products (id TEXT PRIMARY KEY, is_material INTEGER, publish_at TEXT, functionality TEXT, raw_materials TEXT, standard TEXT, intake TEXT, ingredients TEXT)`)
    const insert = db.prepare('INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    const row = (id: string, functionality: string, standard: string, slugs: string[], extra: { material?: number; publish?: string } = {}): void => {
      insert.run(
        id,
        extra.material ?? 0,
        extra.publish ?? null,
        functionality,
        '',
        standard,
        '1일 1회, 1회 1정',
        JSON.stringify({ slugs, declared: [] }),
      )
    }
    row('b12-only', '[비타민B12] 정상적인 엽산 대사에 필요', '1) 비타민B12: 표시량(22 μg/1일 섭취량)의 80~180%', ['vitamin-b1', 'vitamin-b12'])
    row('b-complex', '[비타민B1] 탄수화물과 에너지 대사\n[비타민B12] 정상적인 엽산 대사', '1) 비타민B1: 1.2mg/1일 섭취량\n2) 비타민B12: 2.4μg/1일 섭취량', ['vitamin-b1', 'vitamin-b12'])
    row('b1-only', '[비타민B1] 탄수화물과 에너지 대사', '1) 티아민: 1.2mg/1일 섭취량', ['vitamin-b1'])
    row('b12-material', '[비타민B12] 정상적인 엽산 대사', '1) 비타민B12: 22 μg/1일 섭취량', ['vitamin-b1', 'vitamin-b12'], { material: 1 })
    row('b12-future', '[비타민B12] 정상적인 엽산 대사', '1) 비타민B12: 22 μg/1일 섭취량', ['vitamin-b1', 'vitamin-b12'], { publish: '2999-01-01' })

    const count = (slugs: string[]): number => {
      const where = nutrientCountWhere(slugs)
      const sql = `SELECT count(*) AS n FROM products WHERE is_material = 0 AND (publish_at IS NULL OR publish_at <= ?) AND ${where.sql}`
      return Number((db.prepare(sql).get('2026-12-14', ...where.params) as { n: number }).n)
    }
    expect(count(['vitamin-b1'])).toBe(2)
    expect(count(['vitamin-b12'])).toBe(2)
    expect(count(['vitamin-c'])).toBe(0)
    db.close()
  })
})
