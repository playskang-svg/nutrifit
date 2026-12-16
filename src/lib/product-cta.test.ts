import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { expect, test } from 'vitest'

import { isPrescriptionDrugPost, isProductFreePost } from './product-cta'

test('research category is product-free regardless of title', () => {
  expect(isProductFreePost('research', { title: '종합비타민 효과', slug: 'multivitamin-evidence' })).toBe(true)
})

test.each([
  { title: '펜터민 부작용, 나비약 먹기 전 알아야 할 규칙', slug: 'phentermine-side-effects' },
  { title: '세마글루티드 비만 주사, 처방 기준과 부작용', slug: 'semaglutide-obesity-injection-guide' },
  { title: '위고비 가격과 용량', slug: 'wegovy-tip' },
  { title: '삭센다 맞는 방법', slug: 'saxenda-tip' },
  { title: '터제파타이드 효과', slug: 'tirzepatide-weight-loss-effect' },
  { title: 'GLP-1이란?', slug: 'glp-1-obesity-drug-basics' },
])('prescription / obesity drug post is product-free: $title', (post) => {
  expect(isPrescriptionDrugPost(post)).toBe(true)
  expect(isProductFreePost('choose', post)).toBe(true)
})

test.each(['symptom', 'choose', 'nutrient', 'food', 'lifestage', 'gift'])(
  'general supplement category keeps Coupang cards (%s)',
  (category) => {
    const post = { title: '비타민C 아연 같이 먹어도 될까', slug: 'vitamin-c-zinc-together' }
    expect(isPrescriptionDrugPost(post)).toBe(false)
    expect(isProductFreePost(category, post)).toBe(false)
  },
)

test('data/posts: research posts are all product-free and general posts keep their cards', () => {
  const dir = 'data/posts'
  const general = new Set(['symptom', 'choose', 'nutrient', 'food', 'lifestage', 'gift'])
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
    const post = JSON.parse(readFileSync(path.join(dir, file), 'utf8')) as { slug: string; title: string; category: string }
    if (post.category === 'research') expect(isProductFreePost(post.category, post), post.slug).toBe(true)
    if (general.has(post.category)) expect(isProductFreePost(post.category, post), post.slug).toBe(false)
  }
})
