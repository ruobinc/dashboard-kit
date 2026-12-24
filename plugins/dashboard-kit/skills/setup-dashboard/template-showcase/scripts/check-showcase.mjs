#!/usr/bin/env node
// Checks the showcase prototype (src/showcase/). Read-only.
//
//   npm run check:showcase            pass / fail
//   npm run check:showcase -- --layout drop   the recipe as if it named that layout (also previewed by ?layout=drop)
//   npm run check:showcase -- --report   also prints each look's color numbers as a Markdown table
//
// Rules (review/stop-1-plan/report.md section 6):
//   1  No inline styles: JSX style=, DOM .style writes, setAttribute("style"). All of src/.
//   2  No Tailwind arbitrary values or variants (text-[13px], w-(--x), [&_svg]:...).
//   3  Type sizes only from the type steps (no text-xs, text-sm, ...); no font-size in CSS.
//   4  Dropped for the prototype (decisions.md, Later F8).
//   5  Positioning (absolute, fixed, inset-*, top-*, right-*, bottom-*, left-*, z-*) only in stage/.
//   6  Colors only as look tokens: no hex/rgb/hsl/oklch in code, no other color classes;
//      color values in globals.css only inside :root, .dark and the look blocks.
//   7  Look quality: same tokens in every look block; contrast thresholds (panels measured
//      at the look's own --panel-alpha); series distance (OKLab, also under simulated color
//      blindness); no backdrop-blur outside FloatingPanel. Every look in looks.ts has a block
//      in globals.css, a looks/<name>.md of at most 8 KB (front matter: name, title, tone,
//      summary, keywords; tone matches the stage), and a sample image per layout
//      in recipe.types.ts LAYOUTS (looks/<name>.png for the stage, looks/<name>.<layout>.png), and every layout a
//      layouts/<name>.md of at most 8 KB; at least one light and one dark look.
//   8  recipe.ts names a known look and passes recipeProblems() (fields from
//      fields.ts, period, view and KPI limits; see SHOWCASE.md); fields.ts lists the same
//      keys for CSV and Tableau; the period texts use {days} or {months} to match the recipe.
//   9  SVG geometry attributes (x, y, width, height, rx, r, cx, cy, ...) and setAttribute
//      of them only in src/showcase/chart/ and the ShareBar file (parts/internal.tsx).
//  11  In a user's project the kit's own files are as they came (scripts/kit-files.mjs).
//  10  When data/showcase.csv exists, the recipe runs on it: a detail with several
//      values per bucket, a previous period the data misses or covers only in part, dates that do not fit the period
//      (monthly dates with periodDays, a missing or partial month) fail; folds are printed
//      as notes. (A weekday view needs periodDays 7, 14, 21 or 28: rule 8.)
// Notes (never failures): display names longer than their slot fits (SHOWCASE.md section 7);
// summed fields whose names look like averages or point-in-time counts (section 2); with
// data/showcase.csv, a KPI name and value that do not fit their row together, a headline
// wider than its panel, Japanese data values without an English name, and Japanese filter
// tabs without filterOrder.
// Rules 2, 3, 5, 6 and 9 cover src/showcase/; rule 1 covers all of src/. recipe.ts holds
// data names, not classes, so rules 2, 3, 5 and 6 read only its color literals.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

import { isMain } from "./is-main.mjs"
import { kitFileProblems, LIST } from "./kit-files.mjs"
import { CLAIMS, reconcile } from "./reconcile.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
const read = (p) => readFileSync(join(root, p), "utf8")

/** Color tokens of a look block. */
export const TOKENS = [
  "stage", "grid", "panel", "panel-border", "ink", "ink-muted", "accent", "on-accent", "water", "positive", "negative",
  ...[1, 2, 3, 4, 5, 6].map((i) => `series-${i}`),
  ...[1, 2, 3, 4, 5, 6].map((i) => `on-series-${i}`),
]

/** The other tokens of a look block: the surface, type and backdrop (no color values of their own). */
export const SURFACE_TOKENS = ["panel-alpha", "panel-blur", "panel-radius", "panel-shadow", "heading-font", "figure-weight", "backdrop"]

/** Tokens derived for the face-off's halves (globals.css, one rule for all looks). */
export const SIDE_TOKENS = ["side-a", "on-side-a", "bar-a", "bar-b"]
/** A dark look's left half: this share of its accent over its stage. */
const DARK_SIDE = 0.24

export const THRESHOLDS = {
  /** A bar of the face-off on its half. */
  barOnSide: 2.5,
  inkOnPanel: 7,
  text: 4.5,
  seriesDistance: 0.1,
  seriesDistanceCvd: 0.04,
  seriesOnStage: 1.6,
}

/** Panels are --panel at --panel-alpha over the stage (.look-panel in globals.css). */
export const PANEL_ALPHA_RANGE = [0.5, 1]
/** Largest size of a look description, as Hallmark keeps its themes: the build reads only the chosen one. */
export const LOOK_FILE_MAX_BYTES = 8 * 1024

// --- color math ---------------------------------------------------------------
export const hexToRgb = (hex) => {
  const h = hex.replace("#", "")
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c) => {
  const v = Math.min(1, Math.max(0, c))
  return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
}
const rgbToHex = (rgb) => "#" + rgb.map((c) => Math.round(c * 255).toString(16).padStart(2, "0")).join("")

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
/** `top` at `alpha` over `bottom` (sRGB blend, as browsers do). */
export function blend(top, bottom, alpha) {
  const t = hexToRgb(top)
  const b = hexToRgb(bottom)
  return rgbToHex(t.map((c, i) => c * alpha + b[i] * (1 - alpha)))
}
export function oklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
export function distance(a, b) {
  const p = oklab(a)
  const q = oklab(b)
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}
// Machado, Oliveira and Fernandes (2009), severity 1.0, in linear RGB.
const CVD = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
}
export function simulate(hex, kind) {
  const v = hexToRgb(hex).map(toLinear)
  return rgbToHex(CVD[kind].map((row) => toGamma(row[0] * v[0] + row[1] * v[1] + row[2] * v[2])))
}

// --- looks ----------------------------------------------------------------------
export function parseLooks(css) {
  const looks = {}
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "")
  for (const [, name, body] of clean.matchAll(/^\[data-look="([\w-]+)"\]\s*\{([\s\S]*?)\n\}/gm)) {
    looks[name] = Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim().replace(/\s+/g, " ").toLowerCase()]))
  }
  return looks
}

function minPair(colors, map = (c) => c) {
  let best = { value: Infinity, pair: "" }
  for (let i = 0; i < colors.length; i++)
    for (let j = i + 1; j < colors.length; j++) {
      const d = distance(map(colors[i]), map(colors[j]))
      if (d < best.value) best = { value: d, pair: `${i + 1}–${j + 1}` }
    }
  return best
}

const panelAlpha = (p) => Number(p["panel-alpha"] ?? 1)

export function measurePalette(p) {
  const panel = blend(p.panel, p.stage, panelAlpha(p))
  const series = [1, 2, 3, 4, 5, 6].map((i) => p[`series-${i}`])
  return {
    inkOnPanel: contrast(p.ink, panel),
    inkOnStage: contrast(p.ink, p.stage),
    mutedOnPanel: contrast(p["ink-muted"], panel),
    mutedOnStage: contrast(p["ink-muted"], p.stage),
    onAccent: contrast(p["on-accent"], p.accent),
    positive: contrast(p.positive, panel),
    negative: contrast(p.negative, panel),
    onSeries: series.map((c, i) => contrast(p[`on-series-${i + 1}`], c)),
    seriesOnStage: series.map((c) => contrast(c, p.stage)),
    distance: minPair(series),
    deuteranopia: minPair(series, (c) => simulate(c, "deuteranopia")),
    protanopia: minPair(series, (c) => simulate(c, "protanopia")),
  }
}

export function paletteProblems(name, p) {
  const problems = []
  const all = [...TOKENS, ...SURFACE_TOKENS]
  for (const token of all) if (!(token in p)) problems.push(`${name}: --${token} is missing`)
  for (const token of Object.keys(p)) if (!all.includes(token)) problems.push(`${name}: --${token} is not a look token`)
  if (problems.length) return problems
  for (const token of TOKENS)
    if (!/^#[0-9a-f]{6}$/.test(p[token])) problems.push(`${name}: --${token} must be a 6-digit hex color, is ${p[token]}`)
  for (const token of SURFACE_TOKENS)
    if (/#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(/.test(p[token]))
      problems.push(`${name}: --${token} must not hold a color value of its own (use var(--token) and color-mix)`)
  const alpha = panelAlpha(p)
  if (!(alpha >= PANEL_ALPHA_RANGE[0] && alpha <= PANEL_ALPHA_RANGE[1]))
    problems.push(`${name}: --panel-alpha is ${p["panel-alpha"]}, needs ${PANEL_ALPHA_RANGE[0]}–${PANEL_ALPHA_RANGE[1]}`)
  if (problems.length) return problems
  const m = measurePalette(p)
  const T = THRESHOLDS
  const need = (value, min, what) => {
    if (value < min) problems.push(`${name}: ${what} is ${value.toFixed(2)}, needs ${min}`)
  }
  need(m.inkOnPanel, T.inkOnPanel, "ink on panel contrast")
  need(m.inkOnStage, T.text, "ink on stage contrast")
  need(m.mutedOnPanel, T.text, "ink-muted on panel contrast")
  need(m.mutedOnStage, T.text, "ink-muted on stage contrast")
  need(m.onAccent, T.text, "on-accent on accent contrast")
  // The face-off's halves: a light look's bars are its accent and on-accent; a dark look's left half is tinted.
  const dark = luminance(p.stage) < 0.2
  const side = dark ? blend(p.accent, p.stage, DARK_SIDE) : p.accent
  need(contrast(dark ? p.ink : p["on-accent"], side), T.text, "face-off text on the left half")
  need(contrast(dark ? p.accent : p["on-accent"], side), T.barOnSide, "face-off bars on the left half")
  need(contrast(dark ? p.ink : p.accent, p.stage), T.barOnSide, "face-off bars on the right half")
  need(m.positive, T.text, "positive on panel contrast")
  need(m.negative, T.text, "negative on panel contrast")
  m.onSeries.forEach((v, i) => need(v, T.text, `on-series-${i + 1} on series-${i + 1} contrast`))
  m.seriesOnStage.forEach((v, i) => need(v, T.seriesOnStage, `series-${i + 1} on stage contrast`))
  need(m.distance.value, T.seriesDistance, `series distance (${m.distance.pair})`)
  need(m.deuteranopia.value, T.seriesDistanceCvd, `series distance under deuteranopia (${m.deuteranopia.pair})`)
  need(m.protanopia.value, T.seriesDistanceCvd, `series distance under protanopia (${m.protanopia.pair})`)
  return problems
}


// --- source rules (1, 2, 3, 5, 6, 9) -------------------------------------------
const GEOMETRY = ["x", "y", "x1", "x2", "y1", "y2", "width", "height", "rx", "ry", "r", "cx", "cy"]
const GEOMETRY_HOMES = [/^src\/showcase\/chart\//, /^src\/showcase\/parts\/internal\.tsx$/]
const POSITION_HOME = /^src\/showcase\/stage\//
const TYPE_STEPS = ["caption", "body", "title", "heading", "figure", "hero", "display"]
const COLOR_PREFIXES = ["bg", "text", "fill", "stroke", "border", "ring", "outline", "divide", "decoration", "from", "via", "to", "shadow", "caret", "placeholder", "accent"]
/** Suffixes of the color prefixes that are not colors. */
const NOT_COLOR = new Set([
  ...TYPE_STEPS, "left", "center", "right", "start", "end", "justify", "nowrap", "wrap", "balance", "pretty", "ellipsis", "clip",
  "none", "transparent", "current", "inherit", "t", "b", "l", "r", "x", "y", "s", "e", "solid", "dashed", "dotted", "collapse", "separate",
  "inset", "offset", "hidden", "auto", "sm", "md", "lg", "xl", "2xl", "clone", "slice", "contain", "cover", "fixed", "local", "scroll",
  "top", "bottom", "no-repeat", "repeat", "underline", "line-through", "no-underline",
])

/** Text of the string literals in a source file (quotes and template literals, without ${…}). */
export function stringLiterals(text) {
  const out = []
  for (const m of text.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) {
    out.push((m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, " "))
  }
  return out
}

/** Class-like tokens: every whitespace-separated word of every string literal. */
export function classTokens(text) {
  return stringLiterals(text).flatMap((s) => s.split(/\s+/)).filter(Boolean)
}

const stripVariants = (token) => token.replace(/^!/, "").split(":").pop().replace(/^!/, "").replace(/^-/, "")

export function sourceProblems(rel, text) {
  const problems = []
  const add = (rule, what) => problems.push(`${rel}: rule ${rule}: ${what}`)
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1")

  if (/\.(tsx?|jsx?)$/.test(rel)) {
    // Rule 1
    if (/\bstyle\s*=\s*\{/.test(code)) add(1, "JSX style= (use classes or SVG attributes)")
    if (/\.style\b\s*(\.|\[|=[^=])/.test(code)) add(1, ".style write")
    if (/setAttribute(NS)?\(\s*(null\s*,\s*)?["'`]style["'`]/.test(code)) add(1, 'setAttribute("style")')
  }
  if (!rel.startsWith("src/showcase/")) return problems

  if (/\.css$/.test(rel)) {
    if (/font-size\s*:/.test(code)) add(3, "font-size in CSS (use the type steps)")
    if (/#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(/i.test(code)) add(6, "color value outside globals.css")
    return problems
  }
  if (!/\.(tsx?|jsx?)$/.test(rel)) return problems

  // recipe.ts holds field names, ids and data values ("fixed", "to-do"), never classes.
  const tokens = rel === "src/showcase/recipe.ts" ? [] : classTokens(code)
  for (const token of tokens) {
    // Rule 2
    if (/^!?[\w!:/.-]*-[[(]/.test(token) || /(^|:)\[[^\]]*\]:/.test(token) || /^\[[\w-]+:/.test(token)) {
      add(2, `arbitrary value "${token}"`)
      continue
    }
    const base = stripVariants(token)
    // Rule 3
    if (/^text-(xs|sm|base|lg|[2-9]?xl)$/.test(base)) add(3, `type size "${token}" (use ${TYPE_STEPS.map((s) => "text-" + s).join(", ")})`)
    // Rule 5
    if (!POSITION_HOME.test(rel) && /^(absolute|fixed|sticky|inset(-[xy])?-.+|(top|right|bottom|left|start|end)-.+|z-.+)$/.test(base)) {
      add(5, `positioning "${token}" outside the Stage`)
    }
    // Rule 6
    const color = base.match(new RegExp(`^(${COLOR_PREFIXES.join("|")})-([a-z][a-z0-9-]*?)(\\/\\d+)?$`))
    if (color && !TOKENS.includes(color[2]) && !SIDE_TOKENS.includes(color[2]) && !NOT_COLOR.has(color[2]) && !/^\d/.test(color[2]) && !/^(opacity|width|offset|inset)/.test(color[2])) {
      add(6, `color class "${token}" (look tokens only: ${TOKENS.slice(0, 10).join(", ")}, series-n, on-series-n)`)
    }
  }
  // Rule 6: color literals in code
  for (const s of stringLiterals(code)) {
    if (/^#[0-9a-f]{3,8}$/i.test(s.trim()) || /\b(rgb|rgba|hsl|hsla|oklch|oklab)\(/i.test(s)) add(6, `color value "${s.trim()}"`)
  }
  // Rule 9
  if (!GEOMETRY_HOMES.some((home) => home.test(rel))) {
    const attr = new RegExp(`<[a-z][\\w.]*\\b[^>]*?\\s(${GEOMETRY.join("|")})=(\\{|"[\\d.-]+")`, "s")
    const m = code.match(attr)
    if (m) add(9, `SVG geometry attribute ${m[1]}= outside chart/ and ShareBar`)
    const set = code.match(new RegExp(`setAttribute\\(\\s*["'\`](${GEOMETRY.join("|")})["'\`]`))
    if (set) add(9, `setAttribute("${set[1]}") outside chart/ and ShareBar`)
  }
  return problems
}

/** Color values in globals.css outside :root, .dark and the look blocks. */
export function cssColorProblems(css) {
  const problems = []
  const allowed = /^(:root|\.dark|\[data-look="[\w-]+"\])$/
  let depth = 0
  let owner = []
  const lines = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).split("\n")
  lines.forEach((line, i) => {
    const open = line.match(/^\s*([^{}]+?)\s*\{\s*$/)
    if (open) {
      owner.push(open[1])
      depth++
      return
    }
    if (/^\s*\}/.test(line)) {
      owner.pop()
      depth--
      return
    }
    if (/#[0-9a-f]{3,8}\b|\b(rgb|rgba|hsl|hsla|oklch|oklab)\(/i.test(line) && !(depth === 1 && allowed.test(owner[0]))) {
      problems.push(`src/globals.css:${i + 1}: rule 6: color value outside :root, .dark and the look blocks`)
    }
  })
  return problems
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

async function main() {
  const problems = []
  const palettes = parseLooks(read("src/globals.css"))
  const names = Object.keys(palettes)
  if (names.length < 2) problems.push(`expected at least 2 looks in globals.css, found ${names.length}`)
  for (const name of names) problems.push(...paletteProblems(name, palettes[name]))

  const declared = read("src/showcase/looks.ts").match(/LOOKS = \[([^\]]*)\]/)?.[1].match(/"([\w-]+)"/g)?.map((s) => s.slice(1, -1)) ?? []
  if (declared.join() !== names.join()) problems.push(`looks.ts lists [${declared}] but globals.css defines [${names}]`)
  problems.push(...lookFileProblems(names, palettes), ...layoutPageProblems())
  const darkSides = [...(read("src/globals.css").match(/^((?:\[data-look="[\w-]+"\],? ?)+)\{\n  --side-a: color-mix/m)?.[1] ?? "").matchAll(/"([\w-]+)"/g)].map((m) => m[1])
  const darkLooks = names.filter((n) => /^#[0-9a-f]{6}$/.test(palettes[n].stage ?? "") && luminance(palettes[n].stage) < 0.2)
  if ([...darkSides].sort().join() !== [...darkLooks].sort().join())
    problems.push(`globals.css: the face-off's dark halves are set for [${darkSides}] but the dark looks are [${darkLooks}]`)

  for (const file of walk(join(root, "src"))) {
    const rel = relative(root, file).split("\\").join("/")
    if (!/\.(tsx?|css)$/.test(rel) || rel === "src/showcase/stage/FloatingPanel.tsx") continue
    if (!rel.startsWith("src/showcase/")) continue
    if (/backdrop-blur/.test(readFileSync(file, "utf8"))) problems.push(`${rel}: backdrop-blur is only allowed in FloatingPanel`)
  }

  // Rules 1, 2, 3, 5, 6, 9
  for (const file of walk(join(root, "src"))) {
    const rel = relative(root, file).split("\\").join("/")
    if (/\.test\.ts$/.test(rel)) continue
    problems.push(...sourceProblems(rel, readFileSync(file, "utf8")))
  }
  problems.push(...cssColorProblems(read("src/globals.css")))

  // Rule 8: recipe.ts
  problems.push(...(await recipeFileProblems(names)))

  // Rule 11: the kit's own files
  problems.push(...kitFileProblems(root))

  if (process.argv.includes("--report")) report(palettes)
  if (problems.length) {
    console.error(`check:showcase found ${problems.length} problem(s):\n- ${problems.join("\n- ")}`)
    process.exit(1)
  }
  const rule10 = existsSync(join(root, "data/showcase.csv")) ? "rules 1–3 and 5–10" : "rules 1–3 and 5–9 (rule 10 skipped: no data/showcase.csv)"
  const rule11 = existsSync(join(root, LIST)) ? ", and 11" : ""
  console.log(`check:showcase OK — ${rule10}${rule11}; ${names.length} looks (${names.join(", ")}), recipe.ts valid.`)
}

/** Front matter of a look file: `key: value` lines; `keywords` is a comma-separated list. */
export function lookFrontMatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/)
  if (!m) return null
  const out = {}
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/)
    if (kv) out[kv[1]] = kv[2].trim()
  }
  return out
}

/** The layouts recipe.types.ts declares. */
export const layoutNames = () => read("src/showcase/recipe.types.ts").match(/LAYOUTS[^=]*= \[([^\]]*)\]/)[1].match(/"([\w-]+)"/g).map((s) => s.slice(1, -1))

/** Rule 7: one description file per look and one sample image per look and layout; light and dark both present. */
export function lookFileProblems(names, looks, readFile = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null), exists = (p) => existsSync(join(root, p)), layouts = layoutNames()) {
  const problems = []
  const tones = new Set()
  for (const name of names) {
    const file = `looks/${name}.md`
    const text = readFile(file)
    if (text === null) {
      problems.push(`${file} is missing`)
      continue
    }
    if (Buffer.byteLength(text) > LOOK_FILE_MAX_BYTES) problems.push(`${file} is ${Buffer.byteLength(text)} bytes; keep it at most ${LOOK_FILE_MAX_BYTES}`)
    const fm = lookFrontMatter(text)
    if (!fm) {
      problems.push(`${file} has no front matter`)
      continue
    }
    for (const key of ["name", "title", "tone", "summary", "keywords"]) if (!fm[key]) problems.push(`${file}: front matter has no ${key}`)
    if (fm.name && fm.name !== name) problems.push(`${file}: name is "${fm.name}", expected "${name}"`)
    if (fm.tone && !["light", "dark"].includes(fm.tone)) problems.push(`${file}: tone must be light or dark`)
    const stage = looks[name]?.stage
    if (fm.tone && stage && /^#[0-9a-f]{6}$/.test(stage)) {
      const actual = luminance(stage) < 0.2 ? "dark" : "light"
      if (actual !== fm.tone) problems.push(`${file}: tone is ${fm.tone} but the stage color is ${actual}`)
    }
    if (fm.tone) tones.add(fm.tone)
    for (const layout of layouts) {
      const image = layout === "stage" ? `looks/${name}.png` : `looks/${name}.${layout}.png`
      if (!exists(image)) problems.push(`${image} (the ${layout} sample image) is missing`)
    }
  }
  if (names.length && !(tones.has("light") && tones.has("dark"))) problems.push("looks: needs at least one light and one dark look (a deal always shows one dark look)")
  return problems
}

/** Rule 7: one page per layout, for whoever builds with it (layouts/<name>.md). */
export function layoutPageProblems(layouts = layoutNames(), readFile = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null)) {
  return layouts.flatMap((layout) => {
    const file = `layouts/${layout}.md`
    const text = readFile(file)
    if (text === null) return [`${file} is missing`]
    const size = Buffer.byteLength(text)
    return size > LOOK_FILE_MAX_BYTES ? [`${file} is ${size} bytes; keep it at most ${LOOK_FILE_MAX_BYTES}`] : []
  })
}

/** Rule 8: the recipe's look and data choices. */
export async function recipeFileProblems(paletteNames) {
  const problems = []
  const { recipe: own } = await import(pathToFileURL(join(root, "src/showcase/recipe.ts")).href)
  const as = process.argv.indexOf("--layout")
  const recipe = as > 0 ? { ...own, layout: process.argv[as + 1] } : own
  const { recipeProblems, summingNotes, periodUnit } = await import(pathToFileURL(join(root, "src/showcase/recipe.types.ts")).href)
  const { showcaseCsvFields, showcaseTableauFields } = await import(pathToFileURL(join(root, "src/lib/data/fields.ts")).href)
  if (!paletteNames.includes(recipe.look)) problems.push(`recipe.ts: unknown look "${recipe.look}" (known: ${paletteNames.join(", ")})`)
  const csv = Object.keys(showcaseCsvFields)
  const tableau = Object.keys(showcaseTableauFields)
  if ([...csv].sort().join() !== [...tableau].sort().join()) problems.push("fields.ts: showcaseCsvFields and showcaseTableauFields name different fields")
  const fromRecipe = recipeProblems(recipe, csv)
  problems.push(...fromRecipe.map((p) => `recipe.ts: ${p}`))
  for (const note of summingNotes(recipe)) console.log(`note: src/showcase/recipe.ts: ${note}`)
  // The retail example's goal, left behind on other data, would be a goal nobody set.
  if (recipe.data.goal?.total === 1_550_000 && existsSync(join(root, "data/showcase.csv"))) problems.push("recipe.ts: goal is the one of the retail example; take it out, or write the user's own")
  const { showcaseText } = await import(pathToFileURL(join(root, "src/i18n/messages/showcase.ts")).href)
  problems.push(...periodTextProblems(showcaseText, periodUnit(recipe)).map((p) => `src/i18n/messages/showcase.ts: ${p}`))
  const shown = { views: recipe.views.map((v) => v.id), kpis: recipe.kpis.map((k) => k.id), series: [], tabs: [] }
  if (fromRecipe.length === 0) problems.push(...(await dataFileProblems(recipe, showcaseCsvFields, shown)))
  for (const note of lengthNotes(showcaseText, shown)) console.log(`note: src/i18n/messages/showcase.ts: ${note}`)
  if (shown.model) {
    const texts = await numberTexts(recipe, shown.model)
    for (const note of numberFitNotes(showcaseText, texts)) console.log(`note: src/i18n/messages/showcase.ts: ${note}`)
    const values = shownValues(recipe, shown.model)
    for (const note of valueNameNotes(showcaseText, values, recipe)) console.log(`note: src/i18n/messages/showcase.ts: ${note}`)
    if (recipe.layout === "deck") for (const note of deckNameNotes(showcaseText, values)) console.log(`note: src/i18n/messages/showcase.ts: ${note}`)
  }
  return problems
}

/**
 * What the deck's statement ("Largest: …") leaves for a name beside the filter tabs on a
 * 1280 px screen: [en characters, ja width].
 */
export const DECK_NAME_FITS = [42, 23]

/** Notes for names a deck scene may state that would be cut there. */
export function deckNameNotes(text, values) {
  const names = new Set(Object.entries(values).flatMap(([role, ids]) => (/^view (?!.* detail$)/.test(role) ? ids : [])))
  return ["en", "ja"].flatMap((locale, i) =>
    [...names]
      .map((id) => text[locale].values[id] ?? id)
      .filter((name) => nameWidth(name, locale) > DECK_NAME_FITS[i])
      .map((name) => `${locale}: "${name}" is longer than about ${DECK_NAME_FITS[i]}; the deck's statement would cut it (give it a shorter name in ${locale}.values)`)
  )
}

/**
 * Rough widths in px, for the notes below: about 0.53 em for Latin letters and digits (measured on Geist),
 * a full em for Japanese characters and full-width signs (￥).
 */
export function textWidth(text, size = 14) {
  let w = 0
  for (const ch of text) w += ch.charCodeAt(0) < 0x2000 ? size * 0.53 : size
  return w
}

/**
 * Room in the KPI panel at its narrowest (264 px band): 230 px inside the padding; a KPI
 * row gives its name and value what the 64 px change column and two gaps leave. A series row
 * gives its name and figure what the checkbox, the 48 px share column and three gaps leave.
 */
export const KPI_ROOM = { headline: 230, row: 150, series: 142 }

/**
 * The texts the KPI panel shows on this data, per locale, as numbers.ts formats them: the
 * headline total and each KPI, the widest across "All" and every filter tab.
 */
async function numberTexts(recipe, model) {
  const load = (p) => import(pathToFileURL(join(root, p)).href)
  const { kpiFormat, fullFormat, columnFormat } = await load("src/showcase/numbers.ts")
  const { kpiValue } = await load("src/showcase/data/model.ts")
  const { locales } = await load("src/i18n/locales.ts")
  const { dashboardConfig } = await load("src/dashboard.config.ts")
  const currency = dashboardConfig.currency
  const filters = [null, ...model.filterValues].map((value) => ({ value, series: new Set(model.series) }))
  const totals = filters.map((f) => model.kpis(f).current)
  const widest = (texts) => texts.reduce((a, b) => (textWidth(b) > textWidth(a) ? b : a), "")
  const out = {}
  for (const locale of ["en", "ja"]) {
    const allowed = locales[locale].compactCurrencies
    const ctx = { locale, currency, compactMoney: allowed === "all" || allowed.includes(currency) }
    const money = recipe.data.measure.format === "currency"
    out[locale] = {
      headline: widest(totals.map((t) => fullFormat(t[recipe.data.measure.field] ?? 0, ctx, money))),
      kpis: Object.fromEntries(recipe.kpis.map((k) => [k.id, widest(totals.map((t) => kpiFormat(kpiValue(k, t), k.format, "sum" in k.formula, ctx)))])),
      // The series panel's figure column, in its unit under each tab.
      series: Object.fromEntries(
        model.series.map((s, i) => [
          s,
          widest(
            filters.map((f) => {
              const items = model.seriesItems(f)
              return columnFormat(Math.max(0, ...items.map((x) => x.value)), ctx, money)(items[i].value)
            })
          ),
        ])
      ),
    }
  }
  return out
}

/** Notes for a KPI name and value that do not fit their row together, or a headline wider than the panel. */
export function numberFitNotes(text, texts) {
  const notes = []
  for (const [locale, { headline, kpis, series = {} }] of Object.entries(texts)) {
    if (textWidth(headline, 32) > KPI_ROOM.headline)
      notes.push(`${locale}: the headline total "${headline}" is wider than the KPI panel; it will be cut`)
    for (const [value, figure] of Object.entries(series)) {
      const name = value === "__other__" ? (text[locale]?.other ?? "Other") : (text[locale]?.values?.[value] ?? value)
      const width = Math.round(textWidth(name) + textWidth(figure))
      if (width > KPI_ROOM.series)
        notes.push(`${locale}: series "${name}" with its figure "${figure}" needs about ${width} px of ${KPI_ROOM.series}; the name will be cut. Give it a shorter name`)
    }
    for (const [id, value] of Object.entries(kpis)) {
      const name = text[locale]?.kpis?.[id] ?? id
      const width = Math.round(textWidth(name) + textWidth(value))
      if (width > KPI_ROOM.row)
        notes.push(`${locale}: KPI "${name}" (${id}) with its value "${value}" needs about ${width} px of ${KPI_ROOM.row}; the name will be cut. Shorten the name`)
    }
  }
  return notes
}

/** Every data value the screen names, by role: series, tabs, ranking and its detail, view buckets and details. */
function shownValues(recipe, model) {
  const out = { series: model.series, tabs: model.filterValues, ranking: [], "ranking detail": [] }
  const add = (role, values) => (out[role] = [...(out[role] ?? []), ...values])
  // Under "All" and every tab: a bucket folded into Other under "All" can show under a tab.
  for (const value of [null, ...model.filterValues]) {
    const filter = { value, series: new Set(model.series) }
    const ranked = model.ranking(filter, 8)
    add("ranking", ranked.map((item) => item.id))
    add("ranking detail", ranked.map((item) => item.detail).filter(Boolean))
    for (const v of recipe.views) {
      if ("date" in v.by || v.by.label === "hour") continue
      const buckets = model.buckets(v, filter)
      add(`view ${v.id}`, buckets.map((b) => b.id))
      if (v.detail) add(`view ${v.id} detail`, buckets.map((b) => b.detail).filter(Boolean))
    }
  }
  return out
}

const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/

/**
 * Notes for data values in Japanese with no English name (the English screen would show
 * them in Japanese, proper names too), and for Japanese filter tabs without filterOrder
 * (their default order is by character code, which means nothing to a reader).
 */
export function valueNameNotes(text, values, recipe) {
  const notes = []
  // One note for every missing value, with the roles it is shown in (a station is ranked and a treemap cell).
  const roles = new Map()
  for (const [role, list] of Object.entries(values))
    for (const v of list)
      // Missing, empty, or still Japanese ("渋谷店": "渋谷店") all leave Japanese on the English screen.
      if (v !== "__other__" && JAPANESE.test(v) && (!text.en?.values?.[v] || JAPANESE.test(text.en.values[v])))
        roles.set(v, new Set([...(roles.get(v) ?? []), role]))
  if (roles.size) {
    const missing = [...roles.keys()]
    const where = [...new Set([...roles.values()].flatMap((r) => [...r]))].join(", ")
    notes.push(
      `en: ${missing.length} value(s) in Japanese have no English name (${missing.slice(0, 3).map((v) => `"${v}"`).join(", ")}${missing.length > 3 ? ", …" : ""}; shown in ${where}); add them to en.values, proper names romanized (SHOWCASE.md section 7)`
    )
  }
  if (recipe.data.filter && !recipe.data.filterOrder?.length && (values.tabs ?? []).some((v) => JAPANESE.test(v)))
    notes.push(`the filter tabs are Japanese and have no filterOrder: give them an order people know (east to west, small to large) (SHOWCASE.md section 3)`)
  return notes
}

/** The period texts name the recipe's unit: {days} for periodDays, {months} for periodMonths. */
export function periodTextProblems(text, unit) {
  const problems = []
  const [want, wrong] = unit === "month" ? ["{months}", "{days}"] : ["{days}", "{months}"]
  for (const locale of ["en", "ja"])
    for (const key of ["period", "deltaNote"]) {
      const value = text[locale]?.[key] ?? ""
      if (!value.includes(want) || value.includes(wrong)) problems.push(`${locale}.${key} must use ${want} (the recipe's period is in ${unit}s)`)
    }
  return problems
}

/**
 * Display-name lengths that fit their slots (SHOWCASE.md section 7): [en characters, ja width].
 * Tabs share the 440 px bar with "All", so their room depends on how many there are
 * (about 8 px per en character, 14 px per ja character, 16 px padding).
 */
export const NAME_FITS = { views: [9, 5], kpis: [14, 7], series: [11, 6], title: [24, 12], panel: [20, 10], period: [27, 13] }
function tabFits(count) {
  const room = 432 / (count + 1) - 16
  return [Math.floor(room / 8), Math.floor(room / 14)]
}

/** Width of a name: one per character; in ja, half for ASCII characters. */
function nameWidth(text, locale) {
  let w = 0
  for (const ch of text) w += locale === "ja" && ch.charCodeAt(0) < 128 ? 0.5 : 1
  return w
}

/** Notes for display names longer than their slot fits; they would be cut with "…". */
export function lengthNotes(text, shown) {
  const notes = []
  for (const [i, locale] of ["en", "ja"].entries()) {
    const t = text[locale]
    const check = (kind, name, label) => {
      const max = (kind === "tabs" ? tabFits(shown.tabs.length) : NAME_FITS[kind])[i]
      const what = { title: "title", panel: "panel title", period: "period text" }[kind] ?? `${kind} name`
      if (nameWidth(label, locale) > max) notes.push(`${locale}: ${what} "${label}" (${name}) is longer than about ${max}; it may be cut`)
    }
    check("title", "title", t.title ?? "")
    // The period pill, with its placeholder filled by a two-digit number.
    check("period", "period", (t.period ?? "").replace(/\{(days|months)\}/g, "30"))
    for (const key of ["measureTitle", "seriesTitle", "rankingTitle"]) check("panel", key, t[key] ?? "")
    for (const id of shown.views) check("views", id, t.views[id] ?? id)
    for (const id of shown.kpis) check("kpis", id, t.kpis[id] ?? id)
    for (const v of shown.series) check("series", v, v === "__other__" ? t.other : (t.values[v] ?? v))
    for (const v of shown.tabs) check("tabs", v, v === "__other__" ? t.other : (t.values[v] ?? v))
  }
  return notes
}

/**
 * Rule 10: when data/showcase.csv exists, the recipe runs on it. Problems that would
 * mislead a viewer fail; folds into Other are printed as notes.
 */
async function dataFileProblems(recipe, fields, shown) {
  if (!existsSync(join(root, "data/showcase.csv"))) return []
  const { errors, notes } = await dataFit(recipe, fields, shown)
  // The layouts the finished screen can switch to are held to the same.
  const own = recipe.layout ?? "stage"
  for (const layout of recipe.switcher ?? [])
    if (layout !== own) {
      const other = await dataFit({ ...recipe, layout }, fields)
      errors.push(...other.errors.filter((e) => !errors.includes(e)).map((e) => `switcher: ${e}`))
      notes.push(...other.notes.filter((n) => !notes.includes(n)))
    }
  for (const note of notes) console.log(`note: data/showcase.csv: ${note}`)
  return errors.map((e) => `data/showcase.csv: ${e}`)
}

/** The rows the dev server shows: data/showcase.csv, else the synthetic retail rows. Read once. */
let rowsOnce
export function projectRecords() {
  rowsOnce ??= (async () => {
    const load = (p) => import(pathToFileURL(join(root, p)).href)
    const path = join(root, "data/showcase.csv")
    if (existsSync(path)) return (await load("src/lib/data/csv.ts")).parseCsv(readFileSync(path, "utf8"))
    return (await load("src/showcase/data/synthetic.ts")).buildSyntheticRecords()
  })()
  return rowsOnce
}
/** Most layouts ask for the same rows: each query runs once. */
const answers = new Map()
function asked(query, run) {
  const key = JSON.stringify(query)
  if (!answers.has(key)) answers.set(key, run())
  return answers.get(key)
}

/** Below this share of the lowest month before it, a last month looks cut off. */
const CUT_OFF = 0.6

/**
 * Data with one date a month does not say whether its last month is over; then the screen would compare a part with whole
 * months. A note when the calendar or the figures speak against it. (Daily dates tell it themselves: ShowcaseModel.dateProblems.)
 */
export function lastMonthNote(records, dateColumn, measureColumn, today = new Date()) {
  const months = new Map()
  for (const r of records) {
    const date = String(r[dateColumn] ?? "")
    if (!date) continue
    const month = date.slice(0, 7)
    const m = months.get(month) ?? { dates: new Set(), rows: 0, total: 0 }
    m.dates.add(date.slice(0, 10))
    m.rows++
    m.total += Number(r[measureColumn] ?? 0) || 0
    months.set(month, m)
  }
  const names = [...months.keys()].sort()
  const name = names.at(-1)
  if (!name || months.get(name).dates.size > 1) return null
  const ask = "Ask the user whether it is whole; if not, take its rows out of data/showcase.csv and say so"
  const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`
  if (name >= now) return `the last month, ${name}, is not over yet, and would be compared with whole months. Take its rows out of data/showcase.csv before the pick page, and say so`
  const before = names.slice(-13, -1).map((m) => months.get(m))
  const last = months.get(name)
  const low = (key) => before.every((m) => m[key] > 0) && last[key] < CUT_OFF * Math.min(...before.map((m) => m[key]))
  if (before.length >= 3 && (low("total") || low("rows"))) return `the last month, ${name}, is far below every month before it, as if it were cut off. ${ask}`
  return null
}

/** How the project's rows (projectRecords) fit the recipe and its layout. A note about the layout itself starts with the layout's name. */
export async function dataFit(recipe, fields, shown = {}) {
  const load = (p) => import(pathToFileURL(join(root, p)).href)
  const { runQuery } = await load("src/lib/data/csv.ts")
  const { loadShowcase } = await load("src/showcase/data/queries.ts")
  const { ShowcaseModel } = await load("src/showcase/data/model.ts")
  const records = await projectRecords()
  const strange = records.map((r) => String(r[fields[recipe.data.date]] ?? "")).find((d) => d && !/^\d{4}-\d{2}(-\d{2}|$)/.test(d))
  if (strange) return { errors: [`the date column holds "${strange}", which is no date; write dates as 2026-12-31 (or 2026-12)`], notes: [] }
  let data
  try {
    data = await loadShowcase({ query: async (q) => asked(q, () => runQuery(records, q, fields)) }, recipe)
  } catch (error) {
    return { errors: [error.message], notes: [] }
  }
  if (!data) return { errors: ["no rows with a date"], notes: [] }
  const model = new ShowcaseModel(data, recipe)
  shown.model = model
  shown.series = model.series
  shown.tabs = model.filterValues
  const { errors, notes } = model.dataProblems()
  const running = recipe.data.periodMonths ? lastMonthNote(records, fields[recipe.data.date], fields[recipe.data.measure.field]) : null
  if (running) notes.push(running)
  if (recipe.layout === "particles") {
    const { fieldScenes } = await load("src/showcase/data/particles.ts")
    const { OTHER, sum } = await load("src/showcase/data/model.ts")
    const scenes = fieldScenes(model, 2)
    if (scenes.length && scenes.every((s) => s.buckets.every((b) => b.id === OTHER || sum(b.values) < sum(s.buckets.find((x) => x.id === OTHER)?.values ?? []))))
      notes.push("particles: in every scene of a field, Other is the largest group, so no name leads; a coarser field (a country, not a store) tells more")
  }
  if (recipe.layout === "faceoff") {
    const { versusData } = await load("src/showcase/data/versus.ts")
    if ((versusData(model)?.breakdowns.length ?? 0) < 2) notes.push("faceoff: no field cuts across the two things, so there is little to compare them by")
  }
  if (recipe.layout === "deck" && new Set(recipe.views.map((v) => v.form)).size < 3) notes.push("deck: the views have fewer than three forms, so the scenes look alike")
  if (recipe.layout === "mosaic") {
    const { mosaicContrast, mosaicScenes } = await import(pathToFileURL(join(root, "src/showcase/data/mosaic.ts")).href)
    const cuts = mosaicScenes(model)
    if (cuts.length < 2) errors.push('layout "mosaic" needs two or more cuts: a filter, views by a field with 2 to 8 values, or a period of whole weeks')
    else if (cuts.every((c) => mosaicContrast(c) < 0.05))
      notes.push("mosaic: every column has nearly the same mix, so the picture is flat; another layout, or another series field, shows more")
  }
  if (recipe.layout === "splitmap") {
    const { splitMap } = await import(pathToFileURL(join(root, "src/showcase/data/splitMap.ts")).href)
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { least, things } = LIMITS.splitmap
    const map = splitMap(data, recipe)
    if (!map) errors.push(`layout "splitmap" needs a field with ${least} or more things that sold in the period`)
    else if (map.leaves.length > things) errors.push(`layout "splitmap": ${map.leaves.length} things are too many to tell apart (${things} at most); rank a coarser field, or use another layout`)
    else {
      const groups = map.levels.at(-1).groups.filter((g) => g.now > 0)
      const change = groups.filter((g) => g.was > 0).map((g) => g.now / g.was - 1).sort((a, b) => a - b)
      const at = (q) => change[Math.round(q * (change.length - 1))]
      if (change.length > 3 && at(0.75) - at(0.25) < 0.02 && at(1) - at(0) < 0.1) notes.push("splitmap: most things changed by nearly the same rate, so the circles stand in one row")
    }
    if (map && map.leaves.length <= things && map.roots.length === 0) notes.push("splitmap: no filter or series groups the things, so all circles have one color; a field above the ranking field (its region, its type) as filter shows more")
  }
  if (recipe.layout === "drop") {
    const { dropData } = await load("src/showcase/data/drop.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { least, things } = LIMITS.drop
    const drop = dropData(model)
    if (!drop) errors.push(`layout "drop" needs a field with ${least} or more things that sold in the period`)
    else if (drop.balls.length > things) errors.push(`layout "drop": ${drop.balls.length} things are too many to grab (${things} at most); rank a coarser field, or use another layout`)
    else if (drop.balls[0].now > 100 * drop.balls.at(-1).now) notes.push("drop: the largest thing is more than 100 times the smallest, so small balls are hard to grab; a finer or a coarser field evens them out")
    if (drop && !drop.scenes.some((s) => s.kind === "filter" || s.kind === "field"))
      notes.push("drop: no field groups the things, so the bins are only growth and where a thing stands out; a field with one value per thing (its region, its type) as filter shows more")
  }
  if (recipe.layout === "magnets") {
    const { magnetsData } = await load("src/showcase/data/magnets.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { least, things } = LIMITS.magnets
    const magnets = magnetsData(model)
    if (!magnets) errors.push(`layout "magnets" needs a field with ${least} or more things that sold in the period and differ in growth, size or mix`)
    else if (magnets.list.length > things) errors.push(`layout "magnets": ${magnets.list.length} things are too many to tell apart (${things} at most); rank a coarser field, or use another layout`)
    else if (magnets.properties.length < 4) notes.push(`magnets: only ${magnets.properties.length} properties tell the things apart; a ratio KPI (divide) or a series they differ in adds a magnet`)
  }
  const { pair } = recipe.versus ?? {}
  if (pair && ["faceoff", "zipper", "cards"].includes(recipe.layout)) {
    const { versusData } = await load("src/showcase/data/versus.ts")
    const things = versusData(model)?.things.map((x) => x.id) ?? []
    for (const name of pair) if (!things.includes(name)) errors.push(`versus.pair: "${name}" is no value of ${recipe.versus.field} that sold in the period; write it as in the data (${things.slice(0, 5).join(", ")}, …)`)
  }
  if (recipe.layout === "guess") {
    const { guessData, samePace, scoreOf } = await load("src/showcase/data/guess.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const guess = guessData(model)
    if (!guess) errors.push(`layout "guess" needs ${LIMITS.guess.steps} or more days or months, with sales in the first and in the second part of the period`)
    else {
      const off = guess.scenes.map((s) => scoreOf(samePace(s.values, guess.known, guess.unit), s.values.slice(guess.known)).error)
      if (Math.max(...off) < 0.05) notes.push("guess: in every scene the second part repeats the first (less than 5% off), so the answer is no surprise; another measure, a longer period or another layout tells more")
    }
  }
  if (recipe.layout === "zipper") {
    const { swing, zipperData } = await load("src/showcase/data/zipper.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const zipper = zipperData(model)
    if (!zipper) errors.push(`layout "zipper" needs ${LIMITS.zipper.steps} or more days or months and two tabs, things or series that sold in them`)
    else if (zipper.pairs.every((p) => swing(p.gap) === 0)) notes.push("zipper: in every pair one is ahead from start to end, so the teeth only open to one side; a field whose values are closer to one another tells more")
  }
  if (recipe.layout === "cards") {
    const { apartness, cardsData, openingCards } = await load("src/showcase/data/cards.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const cards = cardsData(model)
    if (!cards) errors.push(`layout "cards" needs ${LIMITS.cards.least} or more things in the compared field and a way to split them: a series, weekdays or a view that crosses them`)
    else if (Math.max(...cards.scenes.map((s) => apartness(s, ...openingCards(s)))) < 0.08) notes.push("cards: even the two most different things have nearly the same mix, so little is left when they are laid on one another; another series or view tells more")
    if (cards?.more) notes.push(`cards: the hand holds the ${cards.cards.length} largest of ${cards.cards.length + cards.more} things, and the screen says so; tell the user, and put two they ask for in versus.pair`)
  }
  if (recipe.layout === "strings") {
    const { stringsData } = await load("src/showcase/data/strings.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const strings = stringsData(model)
    const { least, days, months } = LIMITS.strings
    if (!strings) errors.push(`layout "strings" needs ${least} or more lines without gaps over ${days} days or ${months} months (both periods together)`)
    else if (strings.scenes.every((s) => s.best === null)) notes.push("strings: no two lines move alike beyond their weekdays and their growth, so every string rings alone; use another layout")
    const cut = strings?.scenes.find((s) => s.lines.length < s.of)
    if (cut) notes.push(`strings: ${cut.lines.length} of ${cut.of} lines are drawn, the largest ones, and the screen says so; tell the user`)
  }
  if (recipe.layout === "balloons") {
    const { balloonsData } = await load("src/showcase/data/balloons.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    if (!balloonsData(model)) errors.push(`layout "balloons" needs a field with ${LIMITS.balloons.least} or more things that sold in the period`)
  }
  if (recipe.layout === "droplets") {
    const { dropletsData } = await load("src/showcase/data/droplets.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { least, things } = LIMITS.droplets
    const drops = dropletsData(data, recipe)
    if (!drops) errors.push(`layout "droplets" needs a field with ${least} or more things that sold in the period`)
    else if (drops.all.length > things) errors.push(`layout "droplets": ${drops.all.length} things are too many to tell apart (${things} at most); rank a coarser field, or use another layout`)
    else if (drops.scenes.length < 2) notes.push("droplets: nothing sits above or below the things, so a drop cannot be cut; a field above them (their region, their type) as filter shows more")
  }
  if (recipe.layout === "knockout") {
    const { knockoutData, nextPart, stirred } = await load("src/showcase/data/knockout.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { parts, least, towers } = LIMITS.knockout
    const knockout = knockoutData(model)
    if (!knockout) errors.push(`layout "knockout" needs a series with ${parts} or more values and a field with ${least} or more things that each hold several of them`)
    else {
      const [scene] = knockout.scenes
      if (stirred(scene.towers, towers, new Set(), nextPart(knockout, scene.towers, towers, new Set())) === 0) notes.push("knockout: nobody changes places whatever part is taken out; another series or field tells more")
      const cut = knockout.scenes.find((s) => s.towers.length > towers)
      if (cut) notes.push(`knockout: ${towers} of ${cut.towers.length} towers stand at once, the largest ones (others come in when they climb), and the screen says so; tell the user`)
    }
  }
  if (recipe.layout === "balance") {
    const { balanceData } = await load("src/showcase/data/balance.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const balance = balanceData(model)
    if (!balance) errors.push(`layout "balance" needs a field with ${LIMITS.balance.least} or more things that sold in the period`)
    const cut = balance?.scenes.find((s) => s.things.length < s.of)
    if (cut) notes.push(`balance: ${cut.things.length} of ${cut.of} things can be weighed, the largest ones, and the screen says so; tell the user`)
  }
  if (recipe.layout === "water") {
    const { waterData } = await load("src/showcase/data/water.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const { least, steps, peaks } = LIMITS.water
    if (!waterData(model)) errors.push(`layout "water" needs ${steps} or more days or months, or a field with ${least} to ${peaks} things`)
  }
  if (recipe.layout === "jackbox" || recipe.layout === "hops") {
    const { causesData, mainParts } = await load("src/showcase/data/causes.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const causes = causesData(model)
    if (!causes) errors.push(`layout "${recipe.layout}" needs rows in the period before, and a field with ${LIMITS.jackbox.least} or more things whose change has several parts (values of the series)`)
    else {
      const cut = causes.scenes.find((s) => s.things.length < s.of)
      if (cut) notes.push(`${recipe.layout}: ${cut.things.length} of ${cut.of} things stand there, those that changed most, and the screen says so; tell the user`)
      if (causes.scenes[0].things.every((o) => o.parts.length < 2 || mainParts(o).against === null)) notes.push(`${recipe.layout}: in every thing all parts moved the same way; another series tells more`)
    }
  }
  if (recipe.layout === "flow") {
    const { flowData, uneven } = await load("src/showcase/data/flow.ts")
    const flow = flowData(model)
    if (!flow) errors.push('layout "flow" needs two or more series and another field (the filter or a view\'s) with two or more values')
    else {
      if (flow.scenes[0].columns.length < 3) notes.push("flow: the river has two columns; a filter and a { field } view that do not belong to one another (region and payment, not region and country) give it three")
      if (flow.scenes.every((s) => uneven(s) < 0.03)) notes.push("flow: every end is fed by all parts alike, so closing one tells little; another series tells more")
    }
  }
  if (recipe.layout === "trail") {
    const { trailData } = await load("src/showcase/data/trail.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const trail = trailData(model)
    if (!trail) errors.push(`layout "trail" needs a period of ${LIMITS.trail.days + LIMITS.trail.moments - 1} days or ${LIMITS.trail.months + LIMITS.trail.moments - 1} months or more, the period before it, and ${LIMITS.trail.least} or more things with an amount in every ${LIMITS.trail.days} days (or ${LIMITS.trail.months} months)`)
    else for (const s of trail.scenes) if (s.things.length < s.of) notes.push(`trail: "${s.id}" shows ${s.things.length} of ${s.of} things, the largest of those that are there all the time, and the screen says so; tell the user`)
  }
  if (recipe.layout === "coil") {
    const { coilData, LINED } = await load("src/showcase/data/coil.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const coil = coilData(model)
    if (!coil) errors.push(`layout "coil" needs ${LIMITS.coil.days} days or ${LIMITS.coil.months} months in the period and the one before it together`)
    else if (coil.turns[0].aligned < LINED) notes.push("coil: nothing comes back clearly at any length of a turn; the screen says so, tell the user, or choose another layout")
  }
  if (recipe.layout === "dice") {
    const { diceData, sameWhole } = await load("src/showcase/data/dice.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const dice = diceData(model)
    if (!dice) errors.push(`layout "dice" needs a field with ${LIMITS.dice.least} or more things that were there in both periods, and three or more properties in which they differ`)
    else {
      if (dice.things.length > LIMITS.magnets.things) errors.push(`layout "dice": ${dice.things.length} things are too many to tell apart (${LIMITS.magnets.things} at most); rank a coarser field, or use another layout`)
      if (!dice.pairs.some((row, i) => row.some((p, j) => j > i && p.clear && !sameWhole(dice.sides[i], dice.sides[j])))) notes.push("dice: no two numbers go together clearly; the screen says so, tell the user, or add a ratio KPI (divide)")
    }
  }
  if (recipe.layout === "town" || recipe.layout === "curtain" || recipe.layout === "cloth") {
    const { gridData } = await load("src/showcase/data/grid.ts")
    const { LIMITS } = await load("src/showcase/recipe.types.ts")
    const grid = gridData(model, recipe.layout)
    if (!grid) errors.push(`layout "${recipe.layout}" needs rows in the period before, two or more series, and a field with ${LIMITS[recipe.layout].least} or more things`)
    else for (const s of grid.scenes) if (s.things.length < s.of) notes.push(`${recipe.layout}: "${s.id}" shows ${s.things.length} of ${s.of} things, the largest, and the screen says so; tell the user`)
  }
  // The numbers this layout draws, against the rows added up again (reconcile.mjs).
  if (errors.length === 0 && CLAIMS[recipe.layout ?? "stage"]) {
    const { compared, wrong } = await reconcile(recipe.layout ?? "stage", { model, records, fields })
    shown.compared = compared
    errors.push(...wrong.slice(0, 3))
  }
  return { errors, notes }
}

function report(palettes) {
  const f = (v) => v.toFixed(2)
  const T = THRESHOLDS
  const rows = [
    [`ink on panel (≥ ${T.inkOnPanel})`, (m) => f(m.inkOnPanel)],
    [`ink on stage (≥ ${T.text})`, (m) => f(m.inkOnStage)],
    [`ink-muted on panel / stage (≥ ${T.text})`, (m) => `${f(m.mutedOnPanel)} / ${f(m.mutedOnStage)}`],
    [`on-accent on accent (≥ ${T.text})`, (m) => f(m.onAccent)],
    [`positive / negative on panel (≥ ${T.text})`, (m) => `${f(m.positive)} / ${f(m.negative)}`],
    [`on-series 1–6 (≥ ${T.text})`, (m) => m.onSeries.map(f).join(" · ")],
    [`series 1–6 on stage (≥ ${T.seriesOnStage})`, (m) => m.seriesOnStage.map(f).join(" · ")],
    [`closest series pair, OKLab (≥ ${T.seriesDistance})`, (m) => `${m.distance.value.toFixed(3)} (${m.distance.pair})`],
    [`… under deuteranopia (≥ ${T.seriesDistanceCvd})`, (m) => `${m.deuteranopia.value.toFixed(3)} (${m.deuteranopia.pair})`],
    [`… under protanopia (≥ ${T.seriesDistanceCvd})`, (m) => `${m.protanopia.value.toFixed(3)} (${m.protanopia.pair})`],
  ]
  const names = Object.keys(palettes)
  const measured = names.map((n) => measurePalette(palettes[n]))
  console.log(`| Measure | ${names.join(" | ")} |`)
  console.log(`|---|${names.map(() => "---").join("|")}|`)
  for (const [label, fn] of rows) console.log(`| ${label} | ${measured.map(fn).join(" | ")} |`)
  console.log("")
}

if (isMain(import.meta.url)) await main()
