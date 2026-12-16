// Keeps src/lib/og-slugs.ts in sync with the share cards that actually exist in public/og.
// ogPath() reads that set, so a post without a real card falls back to /og-image.jpg instead of a 404.
// Run: node scripts/sync-og-slugs.mjs (also runs at the start of scripts/build.mjs).
import { readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const OG_SLUGS_FILE = 'src/lib/og-slugs.ts'
const CARD = /\.(?:jpe?g|png|webp)$/i

export function syncOgSlugs(root = process.cwd()) {
  let files = []
  try {
    files = readdirSync(path.join(root, 'public', 'og')).filter((name) => CARD.test(name))
  } catch {
    files = []
  }
  const slugs = [...new Set(files.map((name) => name.replace(CARD, '')))].sort()
  const lines = slugs.map((slug) => `  '${slug.replace(/'/g, "\\'")}',`).join('\n')
  const out = `// Generated from public/og/*.{jpg,png,webp} by scripts/sync-og-slugs.mjs. Do not edit by hand.\nexport const OG_SLUGS: ReadonlySet<string> = new Set([\n${lines}\n])\n`
  writeFileSync(path.join(root, OG_SLUGS_FILE), out)
  return slugs.length
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`og slugs written: ${syncOgSlugs()}`)
}
