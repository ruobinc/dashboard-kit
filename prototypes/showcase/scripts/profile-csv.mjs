#!/usr/bin/env node
// Prints a short profile of a CSV file, to choose a showcase recipe (SHOWCASE.md).
//
//   npm run profile -- data/showcase.csv
//
// For each column: its kind (date, number, text), how many distinct values, and
// the range (dates, numbers) or the values by row count (text: all of them up to 30,
// so every value that needs a display name is listed).

import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { resolve } from "node:path"

const file = process.argv[2]
if (!file) {
  console.error("Usage: npm run profile -- <file.csv>")
  process.exit(1)
}
const { parseCsv } = await import(pathToFileURL(resolve(import.meta.dirname, "../src/lib/data/csv.ts")).href)
const rows = parseCsv(readFileSync(file, "utf8"))
if (rows.length === 0) {
  console.error("No rows.")
  process.exit(1)
}
console.log(`${file}: ${rows.length} rows\n`)
const isDate = (v) => /^\d{4}-\d{2}-\d{2}/.test(v)
const isNumber = (v) => v.trim() !== "" && Number.isFinite(Number(v))
for (const col of Object.keys(rows[0])) {
  const all = rows.map((r) => r[col] ?? "")
  // Blanks do not turn a column of numbers or dates into text; they are counted beside it.
  const filled = all.filter((v) => v.trim() !== "")
  const typed = filled.length > 0 && (filled.every(isDate) || filled.every((v) => /^\d{4}-\d{2}$/.test(v)) || filled.every(isNumber))
  const values = typed ? filled : all
  const blanks = all.length === values.length ? "" : `; ${all.length - values.length} blank`
  const counts = new Map()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const distinct = counts.size
  if (values.every(isDate)) {
    const days = [...counts.keys()].map((v) => v.slice(0, 10)).sort()
    const dates = new Set(days).size
    const months = new Set(days.map((d) => d.slice(0, 7))).size
    // The grain decides the period (SHOWCASE.md section 3): daily → periodDays; monthly → periodMonths.
    const grain = dates <= months ? `monthly (one date per month, ${months} months): use periodMonths` : `${dates} dates over ${months} months: daily, use periodDays (or periodMonths for whole months)`
    console.log(`${col}: date, ${days[0]} to ${days.at(-1)}, ${grain}${blanks}`)
  } else if (values.every((v) => /^\d{4}-\d{2}$/.test(v))) {
    const months = [...counts.keys()].sort()
    console.log(`${col}: date, ${months[0]} to ${months.at(-1)}, monthly (${months.length} months): use periodMonths${blanks}`)
  } else if (values.every(isNumber)) {
    const nums = values.map(Number)
    const whole = nums.every(Number.isInteger)
    const min = Math.min(...nums)
    const max = Math.max(...nums)
    const sum = nums.reduce((a, b) => a + b, 0)
    const hint = whole && distinct >= 12 && distinct <= 24 && min >= 0 && max >= 20 && max <= 23 ? " (could be hours 0–23)" : ""
    console.log(`${col}: number${whole ? " (whole)" : ""}, ${distinct} distinct, ${min} to ${max}, sum ${Math.round(sum * 100) / 100}${hint}${blanks}`)
  } else {
    const shown = distinct <= 30 ? distinct : 8
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, shown)
    const label = distinct <= 30 ? "values" : "most rows"
    console.log(`${col}: text, ${distinct} distinct; ${label}: ${top.map(([v, n]) => `${v} (${n})`).join(", ")}${distinct > shown ? ", …" : ""}`)
  }
}
