// Violation fixtures for check:showcase rules 1, 2, 3, 5, 6 and 9, with one case per exception boundary.
import assert from "node:assert/strict"
import { test } from "node:test"

import { cssColorProblems, lastStepNote, layoutPageProblems, lookFileProblems, paletteProblems, parseLooks, sourceProblems } from "./check-showcase.mjs"

const rules = (rel, text) => sourceProblems(rel, text).map((p) => Number(p.match(/rule (\d)/)[1]))
const PART = "src/showcase/parts/Example.tsx"
const CHART = "src/showcase/chart/Example.tsx"
const STAGE = "src/showcase/stage/Example.tsx"

test("clean palette-token markup passes", () => {
  const ok = `<div className="bg-panel/88 text-ink text-caption border border-panel-border p-4 focus-visible:ring-2 focus-visible:ring-accent">{t.x}</div>`
  assert.deepEqual(rules(PART, ok), [])
})

test("rule 1: inline styles fail everywhere, including chart/ and outside src/showcase", () => {
  assert.deepEqual(rules(PART, `<div style={{ width: 3 }} />`), [1])
  assert.deepEqual(rules("src/components/x.tsx", `<div style={{ width: 3 }} />`), [1])
  assert.deepEqual(rules(CHART, `el.style.opacity = "0"`), [1])
  assert.deepEqual(rules(CHART, `el.setAttribute("style", "opacity:0")`), [1])
  assert.deepEqual(rules("src/i18n/index.ts", `formatNumber(v, { style: "currency" })`), [])
})

test("rule 2: arbitrary values and variants fail", () => {
  for (const cls of ["text-[13px]", "p-[3px]", "w-(--x)", "[&_svg]:size-4", "hover:bg-[#fff]"]) {
    assert.ok(rules(PART, `<div className="${cls}" />`).includes(2), cls)
  }
  assert.deepEqual(rules(PART, `<rect className="fill-panel/60 stroke-ink-muted/40" />`), [])
})

test("rule 3: only type steps; no font-size in CSS", () => {
  assert.deepEqual(rules(PART, `<p className="text-sm" />`), [3])
  assert.deepEqual(rules(PART, `<p className="md:text-2xl" />`), [3])
  assert.deepEqual(rules("src/showcase/x.css", `.a { font-size: 13px }`), [3])
  assert.deepEqual(rules(PART, `<p className="text-figure" />`), [])
})

test("rule 5: positioning only in stage/", () => {
  for (const cls of ["absolute", "fixed", "inset-0", "top-2", "-left-4", "z-10"]) {
    assert.deepEqual(rules(PART, `<div className="${cls}" />`), [5], cls)
  }
  assert.deepEqual(rules(STAGE, `<div className="absolute inset-0 z-10" />`), [])
  assert.deepEqual(rules(PART, `const slot = "top"`), [])
})

test("rule 6: look tokens only", () => {
  assert.deepEqual(rules(PART, `<div className="text-blue-600" />`), [6])
  assert.deepEqual(rules(PART, `<div className="bg-primary" />`), [6])
  assert.deepEqual(rules(PART, `<circle fill="#ff0000" />`), [6])
  assert.deepEqual(rules(PART, `const c = "oklch(0.5 0.1 200)"`), [6])
  assert.deepEqual(rules("src/showcase/x.css", `.a { color: #123456 }`), [6])
  assert.deepEqual(rules(PART, `<div className="text-right border-t border-2 bg-series-3 text-on-accent" />`), [])
})

test("rule 6: globals.css colors only in :root, .dark and look blocks", () => {
  const ok = `:root {\n  --a: #fff;\n}\n.dark {\n  --a: #000;\n}\n[data-look="x"] {\n  --stage: #eee;\n}\n`
  assert.deepEqual(cssColorProblems(ok), [])
  assert.equal(cssColorProblems(`${ok}@layer base {\n  body {\n    color: #111;\n  }\n}\n`).length, 1)
})

test("rule 9: SVG geometry only in chart/ and ShareBar", () => {
  assert.deepEqual(rules(PART, `<svg><rect x={0} width={w} /></svg>`), [9])
  assert.deepEqual(rules(PART, `<circle r="4" />`), [9])
  assert.deepEqual(rules(PART, `node.setAttribute("width", "10")`), [9])
  assert.deepEqual(rules(CHART, `<rect x={0} width={w} />; node.setAttribute("width", "10")`), [])
  assert.deepEqual(rules("src/showcase/parts/internal.tsx", `<rect x={0} width={w} />`), [])
})

test("names longer than their slot fits are noted", async () => {
  const { lengthNotes } = await import("./check-showcase.mjs")
  const text = {
    en: { views: { day: "Day" }, kpis: { rev: "Revenue / session" }, values: {}, other: "Other" },
    ja: { views: { day: "日別" }, kpis: { rev: "セッション単価" }, values: { "Organic search": "自然検索" }, other: "その他" },
  }
  const notes = lengthNotes(text, { views: ["day"], kpis: ["rev"], series: ["Organic search"], tabs: [] }).join("\n")
  assert.match(notes, /en: kpis name "Revenue \/ session"/)
  assert.match(notes, /en: series name "Organic search"/)
  assert.doesNotMatch(notes, /ja:/)
  assert.doesNotMatch(notes, /views/)
})

test("long titles and panel titles are noted", async () => {
  const { lengthNotes } = await import("./check-showcase.mjs")
  const base = { views: {}, kpis: {}, values: {}, other: "Other", measureTitle: "Hires", seriesTitle: "Level", rankingTitle: "Top countries" }
  const text = {
    en: { ...base, title: "Workforce movement across every office" },
    ja: { ...base, title: "人員", seriesTitle: "職位ごとの採用の構成比率です" },
  }
  const notes = lengthNotes(text, { views: [], kpis: [], series: [], tabs: [] }).join("\n")
  assert.match(notes, /en: title "Workforce movement/)
  assert.match(notes, /ja: panel title "職位ごとの/)
  assert.doesNotMatch(notes, /rankingTitle/)
})

test("names too long for the deck's statement are noted, details and short names are not", async () => {
  const { deckNameNotes } = await import("./check-showcase.mjs")
  const long = "Northern Metropolitan Distribution and Logistics Center"
  const text = { en: { values: {} }, ja: { values: { [long]: "北部物流センター" } } }
  const notes = deckNameNotes(text, { "view store": ["Kochi Park", long], "view store detail": [`${long} 2`], ranking: [`${long} 3`] })
  assert.equal(notes.length, 1)
  assert.match(notes[0], /^en: "Northern Metropolitan/)
})

test("period texts must name the recipe's unit", async () => {
  const { periodTextProblems } = await import("./check-showcase.mjs")
  const days = { period: "Last {days} days", deltaNote: "vs previous {days} days" }
  const months = { period: "Last {months} months", deltaNote: "vs previous {months} months" }
  assert.deepEqual(periodTextProblems({ en: days, ja: days }, "day"), [])
  assert.deepEqual(periodTextProblems({ en: months, ja: months }, "month"), [])
  assert.equal(periodTextProblems({ en: days, ja: months }, "month").length, 2)
})

test("recipe.ts data values are not read as classes", () => {
  const recipe = `export const recipe = { data: { filterOrder: ["fixed", "to-do", "top-tier"] } }`
  assert.deepEqual(rules("src/showcase/recipe.ts", recipe), [])
  assert.deepEqual(rules("src/showcase/recipe.ts", `const c = "#ff0000"`), [6])
})

test("a KPI name and value that do not fit their row are noted", async () => {
  const { numberFitNotes } = await import("./check-showcase.mjs")
  const text = { en: { kpis: { revenue: "Revenue" } }, ja: { kpis: { revenue: "売上" } } }
  // The EV trial's round 0: the yen total with two decimals cut "Revenue" to "Reve…".
  const before = numberFitNotes(text, { en: { headline: "212,052", kpis: { revenue: "¥12,684,064.00" } } }).join("\n")
  assert.match(before, /en: KPI "Revenue" \(revenue\) with its value "¥12,684,064.00"/)
  const after = { en: { headline: "212,052", kpis: { revenue: "¥12.7M" } }, ja: { headline: "212,052", kpis: { revenue: "¥1,268万" } } }
  assert.deepEqual(numberFitNotes(text, after), [])
  assert.match(numberFitNotes(text, { en: { headline: "$1,234,567,890,123", kpis: {} } }).join("\n"), /headline total/)
  const series = { ja: { headline: "1", kpis: {}, series: { 普通充電: "¥2,500.0万" } } }
  assert.deepEqual(numberFitNotes({ ja: { kpis: {}, values: {} } }, series), [])
  const long = { ja: { headline: "1", kpis: {}, series: { 急速充電ステーション: "¥2,500万" } } }
  assert.match(numberFitNotes({ ja: { kpis: {}, values: {} } }, long).join("\n"), /ja: series "急速充電ステーション" with its figure/)
})

test("Japanese values without an English name, and Japanese tabs without filterOrder, are noted", async () => {
  const { valueNameNotes } = await import("./check-showcase.mjs")
  const text = { en: { values: { 関東: "Kanto", 関西: "Kansai" } } }
  const values = { tabs: ["関東", "関西"], ranking: ["梅田北", "Shop A"], "view station": ["梅田北"] }
  const notes = valueNameNotes(text, values, { data: { filter: "region" } }).join("\n")
  assert.match(notes, /en: 1 value\(s\) in Japanese have no English name \("梅田北"; shown in ranking, view station\)/)
  assert.match(notes, /no filterOrder/)
  const named = { en: { values: { ...text.en.values, 梅田北: "Umeda North" } } }
  assert.deepEqual(valueNameNotes(named, values, { data: { filter: "region", filterOrder: ["関東", "関西"] } }), [])
  // An "English" name that is empty or still Japanese counts as missing; an empty filterOrder as none.
  const untranslated = { en: { values: { ...named.en.values, 梅田北: "梅田北", 関西: "" } } }
  const again = valueNameNotes(untranslated, values, { data: { filter: "region", filterOrder: [] } }).join("\n")
  assert.match(again, /2 value\(s\) in Japanese/)
  assert.match(again, /no filterOrder/)
})

const LOOK_CSS = `[data-look="day"] {
  --stage: #f5f5f5;
  --grid: #e6e8ea;
  --panel: #ffffff;
  --panel-border: #e3e6ea;
  --ink: #364f6b;
  --ink-muted: #536880;
  --accent: #364f6b;
  --on-accent: #ffffff;
  --water: #3c86cc;
  --positive: #364f6b;
  --negative: #bb5300;
  --series-1: #364f6b;
  --series-2: #fc5185;
  --series-3: #3fc1c9;
  --series-4: #285430;
  --series-5: #a4be7b;
  --series-6: #5f8d4e;
  --on-series-1: #ffffff;
  --on-series-2: #16161f;
  --on-series-3: #16161f;
  --on-series-4: #ffffff;
  --on-series-5: #16161f;
  --on-series-6: #16161f;
  --panel-alpha: 1;
  --panel-blur: 0px;
  --panel-radius: 1rem;
  --panel-shadow: 0 8px 24px -12px color-mix(in oklab, var(--ink) 30%, transparent);
  --heading-font: var(--font-stack-sans);
  --figure-weight: 700;
  --backdrop: none;
}
`

test("rule 7: a look block needs every color and surface token, and no colors in the surface", () => {
  const looks = parseLooks(LOOK_CSS)
  assert.deepEqual(paletteProblems("day", looks.day), [])
  const { backdrop: _, ...missing } = looks.day
  assert.match(paletteProblems("day", missing).join(), /--backdrop is missing/)
  assert.match(paletteProblems("day", { ...looks.day, backdrop: "linear-gradient(#ff0000, transparent)" }).join(), /must not hold a color value/)
  assert.match(paletteProblems("day", { ...looks.day, "panel-alpha": "0.3" }).join(), /--panel-alpha/)
  // A see-through panel is measured at its own alpha: ink-muted that passes on an opaque panel may fail.
  assert.match(paletteProblems("day", { ...looks.day, "panel-alpha": "0.5", "ink-muted": "#7a8a9c" }).join(), /ink-muted on panel/)
})

test("rule 7: every look has a small description with front matter and a sample image; light and dark both", () => {
  const md = (name, tone) => `---\nname: ${name}\ntitle: T\ntone: ${tone}\nsummary: S\nkeywords: a, b\n---\n# T\n`
  const files = { "looks/day.md": md("day", "light"), "looks/night.md": md("night", "dark") }
  const read = (p) => files[p] ?? null
  const exists = (p) => p.endsWith(".png")
  const looks = { day: { stage: "#f5f5f5" }, night: { stage: "#0d1117" } }
  assert.deepEqual(lookFileProblems(["day", "night"], looks, read, exists), [])
  assert.match(lookFileProblems(["day"], looks, read, exists).join(), /one light and one dark/)
  assert.match(lookFileProblems(["day", "night"], { ...looks, night: { stage: "#ffffff" } }, read, exists).join(), /tone is dark but the stage color is light/)
  assert.match(lookFileProblems(["day", "night"], looks, read, () => false).join(), /sample image/)
  files["looks/day.md"] += "x".repeat(9000)
  assert.match(lookFileProblems(["day", "night"], looks, read, exists).join(), /at most 8192/)
})

test("rule 7: every layout has a page of its own, not too long", () => {
  const pages = { "layouts/a.md": "# A", "layouts/b.md": "x".repeat(9000) }
  assert.deepEqual(layoutPageProblems(["a"], (p) => pages[p] ?? null), [])
  assert.deepEqual(layoutPageProblems(["a", "b", "c"], (p) => pages[p] ?? null).map((x) => x.slice(0, 12)), ["layouts/b.md", "layouts/c.md"])
  assert.deepEqual(layoutPageProblems(), [])
})

// --- the last step of data with one date a step ---
const monthly = (totals, day = "") => totals.map((total, i) => ({ date: `2026-${String(i + 1).padStart(2, "0")}${day}`, amount: String(total) }))
const june = new Date(2026, 5, 20)

test("a last month that is still running or cut off gets a note; whole months and daily dates do not", () => {
  for (const day of ["", "-01"]) {
    assert.match(lastStepNote(monthly([10, 11, 9, 10, 10, 9], day), "date", "amount", "month", june), /2026-06, is not over yet/)
    assert.equal(lastStepNote(monthly([10, 11, 9, 10, 9], day), "date", "amount", "month", june), null)
    assert.match(lastStepNote(monthly([10, 11, 9, 10, 4], day), "date", "amount", "month", june), /2026-05, is far below/)
  }
  // A slow fall is a fall, and two months tell nothing.
  assert.equal(lastStepNote(monthly([10, 8, 6, 5, 4]), "date", "amount", "month", june), null)
  assert.equal(lastStepNote(monthly([10, 4]), "date", "amount", "month", june), null)
  const daily = [...monthly([10, 11, 9, 10], "-01"), { date: "2026-05-01", amount: "1" }, { date: "2026-05-02", amount: "1" }]
  assert.equal(lastStepNote(daily, "date", "amount", "month", june), null)
  assert.equal(lastStepNote([], "date", "amount", "month", june), null)
})

test("the same for weeks and quarters", () => {
  const weekly = (totals) => totals.map((total, i) => ({ date: new Date(Date.UTC(2026, 4, 25) - (totals.length - 1 - i) * 7 * 86400000).toISOString().slice(0, 10), amount: String(total) }))
  const note = (records, unit, today) => lastStepNote(records, "date", "amount", unit, today)
  assert.match(note(weekly([10, 9, 10, 9]), "week", new Date(2026, 4, 28)), /2026-05-25, may not be over yet/)
  assert.equal(note(weekly([10, 9, 10, 9]), "week", new Date(2026, 5, 1)), null)
  assert.match(note(weekly([10, 9, 10, 3]), "week", june), /2026-05-25, is far below every week/)
  const quarterly = (...months) => months.map((m) => ({ date: `${m}-01`, amount: "10" }))
  assert.match(note(quarterly("2025-10", "2026-01", "2026-04"), "quarter", june), /2026 Q2, is not over yet/)
  assert.equal(note(quarterly("2025-10", "2026-01"), "quarter", june), null)
  assert.match(note(quarterly("2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"), "quarter", june), /2026 Q2, is not over yet/)
  assert.equal(note(weekly([1, 1]), "day", june), null)
})
