#!/usr/bin/env node
// Checks that the theme in src/globals.css matches DESIGN.md, and that no
// component writes a color value directly. Read-only: it never edits a file.
//
//   npm run check:theme
//
// 1. Every colors.light.* / colors.dark.* token in DESIGN.md exists in
//    :root / .dark with the same value, and no extra color variable exists.
// 2. Every color token is exposed to Tailwind as --color-<name> in @theme.
// 3. No hex / rgb / hsl / oklch value or Tailwind palette class (text-blue-600,
//    bg-white, ...) appears in src/ outside globals.css.

import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { parse } from "yaml"

const root = fileURLToPath(new URL("..", import.meta.url))
const read = (p) => readFileSync(join(root, p), "utf8")
const problems = []

// --- 1 & 2: DESIGN.md tokens vs globals.css -------------------------------
const design = read("DESIGN.md")
const frontMatter = design.match(/^---\n([\s\S]*?)\n---/)
if (!frontMatter) {
  console.error("DESIGN.md has no YAML front matter.")
  process.exit(1)
}
const colors = parse(frontMatter[1]).colors ?? {}
const css = read("src/globals.css")

function cssBlock(selector) {
  const m = css.match(new RegExp(`(^|\\n)${selector.replace(".", "\\.")} \\{([\\s\\S]*?)\\n\\}`))
  if (!m) return new Map()
  const vars = new Map()
  for (const [, name, value] of m[2].matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    vars.set(name, value.trim().toLowerCase())
  }
  return vars
}

const NON_COLOR = /^(radius|font-)/
for (const [mode, selector] of [["light", ":root"], ["dark", ".dark"]]) {
  const tokens = colors[mode] ?? {}
  const vars = cssBlock(selector)
  for (const [name, value] of Object.entries(tokens)) {
    const actual = vars.get(name)
    if (actual === undefined) problems.push(`${selector}: --${name} is missing (DESIGN.md colors.${mode}.${name} = ${value})`)
    else if (actual !== String(value).toLowerCase())
      problems.push(`${selector}: --${name} is ${actual}, DESIGN.md says ${value}`)
  }
  for (const name of vars.keys()) {
    if (!NON_COLOR.test(name) && !(name in tokens))
      problems.push(`${selector}: --${name} is not a color token in DESIGN.md (colors.${mode})`)
  }
}
for (const name of Object.keys(colors.light ?? {})) {
  if (!css.includes(`--color-${name}: var(--${name});`))
    problems.push(`@theme inline: --color-${name}: var(--${name}); is missing, so Tailwind has no ${name} classes`)
}

// --- 3: hard-coded colors in components -----------------------------------
const PALETTE =
  "white|black|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone"
const PATTERNS = [
  [/#[0-9a-fA-F]{3,8}\b/g, "hex color"],
  [/\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\(/g, "color function"],
  [new RegExp(`\\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|shadow|decoration|divide|placeholder|caret|accent)-(?:${PALETTE})(?:-\\d{2,3})?(?:\\/\\d+)?\\b`, "g"), "Tailwind palette class"],
]
// Allowed on purpose:
// - Recharts default-color attribute selectors that shadcn's chart maps to tokens.
// - The dark scrim behind sheets and drawers (same in light and dark).
const ALLOW = [
  { file: /components\/ui\/chart\.tsx$/, text: /\[(?:stroke|fill)='#[0-9a-fA-F]{3,6}'\]/ },
  { file: /components\/ui\/(?:sheet|drawer)\.tsx$/, text: /^bg-black\/\d+$/ },
]

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

for (const file of walk(join(root, "src"))) {
  const rel = relative(root, file)
  if (!/\.(tsx?|css)$/.test(rel) || rel === "src/globals.css") continue
  const lines = readFileSync(file, "utf8").split("\n")
  lines.forEach((line, i) => {
    for (const [pattern, label] of PATTERNS) {
      for (const m of line.matchAll(pattern)) {
        const allowed = ALLOW.some(
          (a) => a.file.test(rel) && (a.text.test(m[0]) || [...line.matchAll(new RegExp(a.text.source.replace(/^\^|\$$/g, ""), "g"))].some((x) => x.index <= m.index && m.index < x.index + x[0].length))
        )
        if (!allowed) problems.push(`${rel}:${i + 1}: ${label} "${m[0]}" — use a CSS variable from globals.css`)
      }
    }
  })
}

if (problems.length) {
  console.error(`check:theme found ${problems.length} problem(s):\n- ${problems.join("\n- ")}`)
  process.exit(1)
}
const count = Object.keys(colors.light ?? {}).length + Object.keys(colors.dark ?? {}).length
console.log(`check:theme OK — ${count} color tokens match DESIGN.md; no hard-coded colors in src/.`)
