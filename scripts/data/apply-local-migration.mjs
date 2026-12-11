import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
const dir = path.join(process.cwd(), '.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject')
const file = fs.readdirSync(dir).find((f) => f.startsWith('14f9e16') && f.endsWith('.sqlite'))
const db = new DatabaseSync(path.join(dir, file))
for (const f of process.argv.slice(2)) { db.exec(fs.readFileSync(f, 'utf8')); console.log('applied', f) }
