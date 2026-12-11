#!/usr/bin/env node
// Coupang Partners link audit: every data/links.json entry must be an official psa1226 short link
// (link.coupang.com) whose redirect carries lptag=AF8819972 and lands on the same product/search.
// Usage: node scripts/check-links.mjs [--offline]   (--offline checks shape only, no network)
import fs from 'node:fs'
import path from 'node:path'

const LPTAG = 'AF8819972'
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..')
const links = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'links.json'), 'utf8'))
const offline = process.argv.includes('--offline')

export function shapeProblems(link) {
  const out = []
  if (!/^https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9]+$/.test(link.url ?? '')) out.push('공식 단축링크(link.coupang.com/a/…)가 아님')
  if (/lptag=/i.test(link.url ?? '')) out.push('URL에 lptag 직접 부착')
  if (link.lptag && link.lptag !== LPTAG) out.push(`lptag ${link.lptag} ≠ ${LPTAG}`)
  return out
}
const productId = (u) => (String(u).match(/\/vp\/products\/(\d+)/) ?? [])[1] ?? null
const searchQ = (u) => {
  try {
    return new URL(u).searchParams.get('q')
  } catch {
    return null
  }
}

export async function redirectProblems(link) {
  const res = await fetch(link.url, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 nutrifit-link-check' } })
  const loc = res.headers.get('location') ?? ''
  const out = []
  if (res.status < 300 || res.status >= 400 || !loc) return [`리다이렉트 없음(${res.status})`]
  if (!loc.includes(`lptag=${LPTAG}`)) out.push('리다이렉트에 lptag=AF8819972 없음')
  if (link.target) {
    const want = productId(link.target)
    if (want && productId(loc) !== want) out.push(`상품ID 불일치 ${productId(loc)} ≠ ${want}`)
    const q = searchQ(link.target)
    if (!want && q) {
      const got = searchQ(loc.replace('/np/search', '/np/search'))
      if (got != null && decodeURIComponent(got) !== q) out.push('검색어 불일치')
    }
  }
  return out
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/').replace(/^([A-Za-z]:)/, '/$1')}` || process.argv[1]?.endsWith('check-links.mjs')) {
  const bad = []
  for (const link of links) {
    const problems = shapeProblems(link)
    if (!offline && !problems.length) {
      try {
        problems.push(...(await redirectProblems(link)))
      } catch (error) {
        problems.push(`요청 실패: ${error.message}`)
      }
      await new Promise((r) => setTimeout(r, 150))
    }
    if (problems.length) bad.push({ slug: link.slug, problems })
  }
  console.log(JSON.stringify({ checked: links.length, mode: offline ? 'offline' : 'redirect', bad }, null, 2))
  process.exit(bad.length ? 1 : 0)
}
