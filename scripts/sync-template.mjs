// Copies the starter into the setup-dashboard skill as its project template.
// starter/ is the source of truth; never edit the template by hand.
//
// Usage (from the repository root):
//   node scripts/sync-template.mjs          copy starter/ into the template
//   node scripts/sync-template.mjs --check  exit 1 if the template is out of date
//
// Only files tracked by Git are copied, so node_modules/, dist/ and anything
// else .gitignore leaves out never reach the template. Commit starter changes
// (or at least `git add` them) before syncing.

import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const SOURCE = join(ROOT, "starter")
const TARGET = join(ROOT, "plugins/dashboard-kit/skills/setup-dashboard/template")
const check = process.argv.includes("--check")

/** Starter files tracked by Git, relative to starter/. */
const tracked = execFileSync("git", ["ls-files", "-z", "--cached", "--", "starter"], { cwd: ROOT })
  .toString()
  .split("\0")
  .filter(Boolean)
  .map((path) => relative("starter", path))
  .filter((path) => {
    try {
      return statSync(join(SOURCE, path)).isFile()
    } catch {
      return false // deleted in the working tree but not yet in Git
    }
  })
  .sort()

function listFiles(dir) {
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
      .sort()
  } catch {
    return []
  }
}

const existing = listFiles(TARGET)
const stale = existing.filter((path) => !tracked.includes(path))
const changed = tracked.filter((path) => {
  try {
    return !readFileSync(join(TARGET, path)).equals(readFileSync(join(SOURCE, path)))
  } catch {
    return true
  }
})

if (check) {
  if (stale.length === 0 && changed.length === 0) {
    console.log(`✓ template matches starter/ (${tracked.length} files)`)
    process.exit(0)
  }
  console.error("✗ the setup-dashboard template is out of date. Run: node scripts/sync-template.mjs")
  for (const path of changed) console.error(`  changed or missing: ${path}`)
  for (const path of stale) console.error(`  not in starter/:    ${path}`)
  process.exit(1)
}

for (const path of stale) rmSync(join(TARGET, path))
for (const path of changed) {
  mkdirSync(dirname(join(TARGET, path)), { recursive: true })
  writeFileSync(join(TARGET, path), readFileSync(join(SOURCE, path)))
}
console.log(
  `✓ template synced from starter/: ${tracked.length} files (${changed.length} written, ${stale.length} removed)`
)
