#!/usr/bin/env node
// Writes data.csv: seeded synthetic monthly HR data (24 months, one row per month ×
// office × department × job level, dated on the 1st). Same output on every run.
// headcount is a point-in-time count and avg_tenure_years an average: the recipe
// never sums them as totals (SHOWCASE.md section 2).
// Run: node examples/hr-monthly/generate.mjs

import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

let seed = 20261221
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** A whole number around `mean` (Poisson by inversion; fine for small means). */
const poisson = (mean) => {
  const l = Math.exp(-mean)
  let k = 0
  let p = 1
  do {
    k++
    p *= rand()
  } while (p > l)
  return k - 1
}

// Office: region and size (people at the start).
const OFFICES = [
  ["United States", "Americas", 900], ["Japan", "APAC", 620], ["India", "APAC", 560], ["United Kingdom", "EMEA", 380],
  ["Germany", "EMEA", 300], ["Singapore", "APAC", 220], ["Canada", "Americas", 200], ["France", "EMEA", 170],
  ["Australia", "APAC", 150], ["Brazil", "Americas", 140], ["Netherlands", "EMEA", 110], ["South Korea", "APAC", 100],
  ["Ireland", "EMEA", 90], ["Spain", "EMEA", 70],
]
const DEPARTMENTS = ["Engineering", "Sales", "Support", "Operations", "Product", "Marketing", "Finance", "HR", "Legal"]
const DEPT_W = [34, 18, 13, 10, 8, 7, 4, 3, 3]
const LEVELS = ["Junior", "Mid", "Senior", "Manager", "Executive"]
const LEVEL_W = [30, 34, 22, 11, 3]
/** Monthly hire rate by level: juniors move most. */
const HIRE = [0.03, 0.018, 0.012, 0.008, 0.004]
const EXIT = [0.022, 0.014, 0.01, 0.007, 0.004]
const TENURE = [1.4, 3.2, 5.8, 7.5, 9.6]
/** Hiring by calendar month (Jan = 0): spring and autumn intakes. */
const SEASON = [1.1, 0.9, 1.0, 1.6, 1.1, 0.9, 0.8, 0.7, 1.3, 1.1, 0.9, 0.6]
/** Offices that grow in the second year (an APAC engineering push). */
const GROWTH = { India: 1.45, Singapore: 1.35, Japan: 1.15 }

const rows = []
for (const [office, region, size] of OFFICES) {
  // Small offices have only some departments.
  const depts = DEPARTMENTS.filter((d, i) => i < 4 || size >= 200 || (i < 6 && size >= 100) || rand() < 0.3)
  for (const dept of depts) {
    for (const [li, level] of LEVELS.entries()) {
      let headcount = Math.round((size * DEPT_W[DEPARTMENTS.indexOf(dept)] * LEVEL_W[li]) / 10000)
      if (headcount < 1) continue
      for (let m = 0; m < 24; m++) {
        const date = new Date(Date.UTC(2025, m, 1)).toISOString().slice(0, 10)
        const push = m >= 12 && dept === "Engineering" ? (GROWTH[office] ?? 1) : 1
        const hires = poisson(Math.max(0.05, headcount * HIRE[li] * SEASON[m % 12] * push))
        const exits = Math.min(headcount, poisson(headcount * EXIT[li] * (m >= 12 && region === "EMEA" ? 1.25 : 1)))
        const tenure = Math.round((TENURE[li] * (0.85 + rand() * 0.3) + m * 0.02) * 10) / 10
        rows.push([date, dept, level, office, region, hires, exits, headcount, tenure])
        headcount = Math.max(1, headcount + hires - exits)
      }
    }
  }
}
const header = ["date", "department", "job_level", "office_country", "region", "hires", "exits", "headcount", "avg_tenure_years"]
const csv = [header, ...rows].map((r) => r.map((v) => (String(v).includes(",") ? `"${v}"` : v)).join(",")).join("\n") + "\n"
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "data.csv"), csv)
console.log(`hr-monthly: ${rows.length} rows`)
