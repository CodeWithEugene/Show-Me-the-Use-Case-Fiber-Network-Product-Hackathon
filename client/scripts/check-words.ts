// Fails when user facing prose in app/ or components/ uses a banned word (constitution, DR-038).
// Prose = JSX text or a string literal containing a space. content/demo (the "For engineers" table) is exempt.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const BANNED = /\b(channels?|nodes?|invoices?|wallets?|tokens?|hash(es)?)\b/i
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f)
  return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(p) ? [p] : []
})

let bad = 0
for (const file of [...files('app'), ...files('components')]) {
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(import|\/\/)/.test(line)) return
    const prose = [...line.matchAll(/'([^']* [^']*)'|`([^`]* [^`]*)`|>([^<>{}]*[a-z][^<>{}]*)</gi)].map((m) => m[1] ?? m[2] ?? m[3] ?? '')
    for (const p of prose) if (BANNED.test(p)) { bad++; console.error(`${file}:${i + 1}: "${p.trim()}"`) }
  })
}
if (bad) { console.error(`${bad} banned word(s) in user facing copy`); process.exit(1) }
console.log('copy check passed')
