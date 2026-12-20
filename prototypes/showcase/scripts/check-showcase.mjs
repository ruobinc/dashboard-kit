#!/usr/bin/env node
// Checks the showcase prototype (src/showcase/). Read-only.
//
//   npm run check:showcase            pass / fail
//   npm run check:showcase -- --report   also prints the palette numbers as a Markdown table
//
// Rules in this version (stop 2):
//   7  Palette quality: same tokens in every palette; contrast thresholds; series
//      distance (OKLab, also under simulated color blindness); no backdrop-blur
//      outside FloatingPanel.
//   8  screen.config.ts names a known palette and known parts, each slot once.
// Rules 1-3, 5, 6 and 9 (review/stop-1-plan/report.md section 6) are added at stop 3.

import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const read = (p) => readFileSync(join(root, p), "utf8")

export const TOKENS = [
  "stage", "grid", "panel", "panel-border", "ink", "ink-muted", "accent", "on-accent", "positive", "negative",
  ...[1, 2, 3, 4, 5, 6].map((i) => `series-${i}`),
  ...[1, 2, 3, 4, 5, 6].map((i) => `on-series-${i}`),
]

export const THRESHOLDS = {
  inkOnPanel: 7,
  text: 4.5,
  seriesDistance: 0.1,
  seriesDistanceCvd: 0.04,
  seriesOnStage: 1.6,
}

/** The panel background is bg-panel/88 over the stage (FloatingPanel). */
export const PANEL_ALPHA = 0.88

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

// --- palettes -----------------------------------------------------------------
export function parsePalettes(css) {
  const palettes = {}
  for (const [, name, body] of css.matchAll(/\[data-palette="([\w-]+)"\]\s*\{([\s\S]*?)\n\}/g)) {
    palettes[name] = Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim().toLowerCase()]))
  }
  return palettes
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

export function measurePalette(p) {
  const panel = blend(p.panel, p.stage, PANEL_ALPHA)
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
  for (const token of TOKENS) if (!(token in p)) problems.push(`${name}: --${token} is missing`)
  for (const token of Object.keys(p)) if (!TOKENS.includes(token)) problems.push(`${name}: --${token} is not a palette token`)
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
  need(m.positive, T.text, "positive on panel contrast")
  need(m.negative, T.text, "negative on panel contrast")
  m.onSeries.forEach((v, i) => need(v, T.text, `on-series-${i + 1} on series-${i + 1} contrast`))
  m.seriesOnStage.forEach((v, i) => need(v, T.seriesOnStage, `series-${i + 1} on stage contrast`))
  need(m.distance.value, T.seriesDistance, `series distance (${m.distance.pair})`)
  need(m.deuteranopia.value, T.seriesDistanceCvd, `series distance under deuteranopia (${m.deuteranopia.pair})`)
  need(m.protanopia.value, T.seriesDistanceCvd, `series distance under protanopia (${m.protanopia.pair})`)
  return problems
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

function main() {
  const problems = []
  const palettes = parsePalettes(read("src/globals.css"))
  const names = Object.keys(palettes)
  if (names.length < 2 || names.length > 3) problems.push(`expected 2 or 3 palettes in globals.css, found ${names.length}`)
  for (const name of names) problems.push(...paletteProblems(name, palettes[name]))

  const declared = read("src/showcase/palettes.ts").match(/PALETTES = \[([^\]]*)\]/)?.[1].match(/"([\w-]+)"/g)?.map((s) => s.slice(1, -1)) ?? []
  if (declared.join() !== names.join()) problems.push(`palettes.ts lists [${declared}] but globals.css defines [${names}]`)

  for (const file of walk(join(root, "src"))) {
    const rel = relative(root, file)
    if (!/\.(tsx?|css)$/.test(rel) || rel === "src/showcase/stage/FloatingPanel.tsx") continue
    if (!rel.startsWith("src/showcase/")) continue
    if (/backdrop-blur/.test(readFileSync(file, "utf8"))) problems.push(`${rel}: backdrop-blur is only allowed in FloatingPanel`)
  }

  // Rule 8: screen.config.ts
  const config = read("src/showcase/screen.config.ts")
  const registry = read("src/showcase/parts/registry.tsx")
  const partNames = [...(registry.match(/parts = \{([\s\S]*?)\}/)?.[1] ?? "").matchAll(/(\w+):/g)].map((m) => m[1])
  const palette = config.match(/palette:\s*"([\w-]+)"/)?.[1]
  if (!palette || !names.includes(palette)) problems.push(`screen.config.ts: unknown palette "${palette}"`)
  const slotBlock = config.match(/slots:\s*\{([\s\S]*?)\}/)?.[1] ?? ""
  const slots = [...slotBlock.matchAll(/(\w+):\s*"(\w+)"/g)]
  const expected = ["top", "leftTop", "leftBottom", "right", "bottom"]
  for (const slot of expected) {
    const n = slots.filter((s) => s[1] === slot).length
    if (n !== 1) problems.push(`screen.config.ts: slot "${slot}" is filled ${n} times`)
  }
  for (const [, slot, part] of slots) {
    if (!expected.includes(slot)) problems.push(`screen.config.ts: unknown slot "${slot}"`)
    if (!partNames.includes(part)) problems.push(`screen.config.ts: unknown part "${part}"`)
  }

  if (process.argv.includes("--report")) report(palettes)
  if (problems.length) {
    console.error(`check:showcase found ${problems.length} problem(s):\n- ${problems.join("\n- ")}`)
    process.exit(1)
  }
  console.log(`check:showcase OK — ${names.length} palettes (${names.join(", ")}), screen.config.ts valid.`)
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

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
