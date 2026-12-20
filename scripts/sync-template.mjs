// Copies the two project templates into the setup-dashboard skill:
//   starter/              → template/            (the standard dashboard)
//   prototypes/showcase/  → template-showcase/   (the showcase; review/ is left out except RUBRIC.md)
// The sources are the truth; never edit a template by hand.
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
const SKILL = "plugins/dashboard-kit/skills/setup-dashboard"
const PAIRS = [
  { source: "starter", target: `${SKILL}/template`, keep: () => true },
  {
    source: "prototypes/showcase",
    target: `${SKILL}/template-showcase`,
    keep: (path) => !path.startsWith("review/") || path === "review/RUBRIC.md",
  },
]
const check = process.argv.includes("--check")
let failed = false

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

function sync(pair) {
  const SOURCE = join(ROOT, pair.source)
  const TARGET = join(ROOT, pair.target)
  /** Source files tracked by Git, relative to the source folder. */
  const tracked = execFileSync("git", ["ls-files", "-z", "--cached", "--", pair.source], { cwd: ROOT })
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((path) => relative(pair.source, path).split("\\").join("/"))
    .filter(pair.keep)
    .filter((path) => {
      try {
        return statSync(join(SOURCE, path)).isFile()
      } catch {
        return false // deleted in the working tree but not yet in Git
      }
    })
    .sort()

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
      console.log(`✓ ${pair.target} matches ${pair.source}/ (${tracked.length} files)`)
      return
    }
    console.error(`✗ ${pair.target} is out of date. Run: node scripts/sync-template.mjs`)
    for (const path of changed) console.error(`  changed or missing: ${path}`)
    for (const path of stale) console.error(`  not in ${pair.source}/: ${path}`)
    failed = true
    return
  }

  for (const path of stale) rmSync(join(TARGET, path))
  for (const path of changed) {
    mkdirSync(dirname(join(TARGET, path)), { recursive: true })
    writeFileSync(join(TARGET, path), readFileSync(join(SOURCE, path)))
  }
  console.log(
    `✓ ${pair.target} synced from ${pair.source}/: ${tracked.length} files (${changed.length} written, ${stale.length} removed)`
  )
}

for (const pair of PAIRS) sync(pair)
if (failed) process.exit(1)
