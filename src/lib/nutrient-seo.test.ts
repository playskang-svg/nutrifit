import { readdirSync } from 'node:fs'

import { expect, test } from 'vitest'

import { NUTRIENT_SEO, nutrientSeo } from './nutrient-seo'

const entries = Object.entries(NUTRIENT_SEO)

test('every nutrient ships its own search title, not one shared sentence', () => {
  const titles = entries.map(([, seo]) => seo.title)
  expect(new Set(titles).size).toBe(titles.length)
  for (const [slug, { title }] of entries) {
    expect(title.length, slug).toBeLessThanOrEqual(34)
    expect(title.length, slug).toBeGreaterThan(8)
    // pageMeta adds " | 뉴트리핏", so the entry itself must not carry the site name or a pipe.
    expect(title, slug).not.toContain('|')
    expect(title, slug).not.toContain('뉴트리핏')
    expect(title.endsWith('.'), slug).toBe(false)
  }
})

test('every nutrient description is unique and carries a fact, not a template', () => {
  const descriptions = entries.map(([, seo]) => seo.description)
  expect(new Set(descriptions).size).toBe(descriptions.length)
  for (const [slug, { description }] of entries) {
    expect(description.length, slug).toBeGreaterThanOrEqual(100)
    expect(description.length, slug).toBeLessThanOrEqual(190)
    expect(description.endsWith('.'), slug).toBe(true)
    expect(description, slug).not.toContain('많이 든 음식, 먹는 시간을 2025')
  }
})

test('no two nutrients open their description with the same sentence', () => {
  const openings = entries.map(([, seo]) => seo.description.split('. ')[0])
  expect(new Set(openings).size).toBe(openings.length)
})

test('every nutrient data file has a fixed title and description', () => {
  const slugs = readdirSync('data/nutrients')
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.replace(/\.json$/, ''))
  expect(slugs.length).toBeGreaterThan(0)
  for (const slug of slugs) expect(NUTRIENT_SEO[slug], slug).toBeTruthy()
})

test('a nutrient added later still gets a title from its own name and keyword', () => {
  const seo = nutrientSeo({
    slug: 'new-nutrient',
    name: '새 성분',
    primaryKeyword: '새 성분 효능과 부작용',
    summary: '새 성분 소개예요.',
  } as Parameters<typeof nutrientSeo>[0])
  expect(seo.title).toBe('새 성분 효능과 부작용 · 권장량·상한·많이 든 음식')
  expect(seo.description).toContain('2025 한국인 영양소 섭취기준')
})
