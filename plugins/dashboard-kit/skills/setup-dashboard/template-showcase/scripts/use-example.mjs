#!/usr/bin/env node
// Switches the screen to one of the worked examples in examples/.
//
//   npm run example -- <name>      e.g. retail, web-traffic, support-desk, hr-monthly
//
// An example is the four files that make up a data set (SHOWCASE.md):
//   examples/<name>/recipe.ts    → src/showcase/recipe.ts
//   examples/<name>/fields.ts    → src/lib/data/fields.ts
//   examples/<name>/showcase.ts  → src/i18n/messages/showcase.ts
//   examples/<name>/data.csv     → data/showcase.csv (removed when the example has none:
//                                  the dev server then uses the synthetic retail rows)
// It overwrites those files; commit or copy your own first.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const name = process.argv[2]
const names = readdirSync(join(root, "examples"), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name)
if (!name || !names.includes(name)) {
  console.error(`Usage: npm run example -- <${names.join("|")}>`)
  process.exit(1)
}
const from = (file) => join(root, "examples", name, file)
const files = [
  ["recipe.ts", "src/showcase/recipe.ts"],
  ["fields.ts", "src/lib/data/fields.ts"],
  ["showcase.ts", "src/i18n/messages/showcase.ts"],
]
for (const [file, to] of files) copyFileSync(from(file), join(root, to))
const csv = join(root, "data/showcase.csv")
if (existsSync(from("data.csv"))) {
  mkdirSync(join(root, "data"), { recursive: true })
  copyFileSync(from("data.csv"), csv)
} else rmSync(csv, { force: true })
console.log(`Now showing the ${name} example. Restart npm run dev if it is running.`)
