#!/usr/bin/env node
// Lists Coupang deep-link requests for the parent to issue in one batch (API: 6 s spacing, shared account).
// Only products with no risk history; search-type deep links by exact product name so the click lands on that name.
// Output: C:\Window_DEV\data\nutrifit-sources\coupang-requests.json (no keys, no network).
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const ROOT = process.cwd()
const dir = path.join(ROOT, '.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject')
const file = fs.readdirSync(dir).find((f) => f.startsWith('14f9e16') && f.endsWith('.sqlite'))
const db = new DatabaseSync(path.join(dir, file), { readOnly: true })
const have = new Set(db.prepare('SELECT key FROM deeplinks').all().map((r) => r.key))
const rows = db
  .prepare(
    `SELECT p.id, p.name, p.company, min(r.rank) AS best FROM rankings r JOIN products p ON p.id = r.product_id
     WHERE p.risk_count = 0 AND p.is_material = 0 GROUP BY p.id ORDER BY best, p.id`,
  )
  .all()
const out = rows
  .filter((r) => !have.has(`product:${r.id}`))
  .map((r) => ({
    key: `product:${r.id}`,
    kind: 'search',
    query: `${r.company ? `${r.company} ` : ''}${r.name}`.replace(/\s+/g, ' ').trim(),
    url: `https://www.coupang.com/np/search?q=${encodeURIComponent(`${r.company ? `${r.company} ` : ''}${r.name}`.trim())}`,
    page: `/products/${r.id}`,
    reason: `공개 기준 정렬(기능성 원료 수·함량) 목록 ${r.best}번째, 위해 이력 없음`,
  }))
const target = 'C:/Window_DEV/data/nutrifit-sources/coupang-requests.json'
fs.writeFileSync(target, JSON.stringify({ generated: new Date().toISOString(), lptag: 'AF8819972', note: '부모가 쿠팡 딥링크 API로 일괄 발급 후 결과를 mfds/out/deeplinks.json [{key,url,target,match,title,img,price,productId}]로 두면 build-data가 coupang_links 테이블로 적재한다(match=product 카드, search 텍스트 버튼, 그 외 버튼 없음).', count: out.length, items: out }, null, 1))
console.log(`requests ${out.length} → ${target}`)
