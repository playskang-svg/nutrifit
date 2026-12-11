// Local only: writes .data-build/*.sql straight into the miniflare SQLite file behind the local 'nutrifit-data'
// database (wrangler d1 execute --local takes minutes per file). Run `wrangler d1 execute nutrifit-data --local
// --file migrations-data/0001_init.sql` once first so the file exists. Never touches remote databases.
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const dir = path.join(process.cwd(), '.wrangler', 'state', 'v3', 'd1', 'miniflare-D1DatabaseObject')
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')
let target = null
for (const f of files) {
  const db = new DatabaseSync(path.join(dir, f))
  const hasData = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='deeplinks'").get()
  const hasCms = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='payload_migrations'").get()
  db.close()
  if (hasData && !hasCms) target = path.join(dir, f)
}
if (!target) throw new Error('local nutrifit-data file not found: apply migrations-data/0001_init.sql with --local first')
console.log('target', path.basename(target))

const db = new DatabaseSync(target)
// Schema changes ship as later migration files; apply any that are new (CREATE ... IF NOT EXISTS only).
for (const m of fs.readdirSync(path.join(process.cwd(), 'migrations-data')).sort()) db.exec(fs.readFileSync(path.join(process.cwd(), 'migrations-data', m), 'utf8'))
const manifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), '.data-build', 'manifest.json'), 'utf8'))
const only = process.argv[2]
for (const file of manifest.files) {
  if (only && !file.startsWith(only)) continue
  const t = Date.now()
  db.exec('BEGIN')
  db.exec(fs.readFileSync(path.join(process.cwd(), '.data-build', file), 'utf8'))
  db.exec('COMMIT')
  console.log(file, `${Date.now() - t}ms`)
}
for (const table of ['foods', 'food_top', 'food_groups', 'products', 'hf_ingredients', 'risk_items', 'recipes', 'deeplinks', 'members', 'member_items']) {
  console.log(table, db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n)
}
db.close()
