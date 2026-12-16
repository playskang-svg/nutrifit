import { existsSync } from 'node:fs'

import { expect, test } from 'vitest'

import { OG_SLUGS } from './og-slugs'
import { DEFAULT_IMAGE, ogPath } from './seo'

test('ogPath points at a share card only when the file exists in public/og', () => {
  for (const slug of OG_SLUGS) expect(existsSync(`public/og/${slug}.jpg`), slug).toBe(true)
  expect(ogPath('acne')).toBe('/og/acne.jpg')
})

test('missing share card falls back to the site image instead of a 404', () => {
  expect(ogPath('no-such-post-slug')).toBe(DEFAULT_IMAGE)
})
