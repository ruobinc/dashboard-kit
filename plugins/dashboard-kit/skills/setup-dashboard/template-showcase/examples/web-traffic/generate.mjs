#!/usr/bin/env node
// Writes data.csv: seeded synthetic web traffic (60 days, aggregated rows).
// Same output on every run. Run: node examples/web-traffic/generate.mjs

import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

let seed = 20261220
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rand() * total
  for (let i = 0; i < items.length; i++) if ((r -= weights[i]) < 0) return items[i]
  return items.at(-1)
}

const CHANNELS = ["Organic search", "Direct", "Paid search", "Social", "Email", "Referral", "Display"]
const CHANNEL_W = [34, 20, 16, 12, 8, 6, 4]
const CONV = [0.022, 0.031, 0.027, 0.009, 0.041, 0.018, 0.006]
const DEVICES = ["Desktop", "Mobile", "Tablet"]
const DEVICE_W = [46, 47, 7]
const COUNTRIES = ["United States", "Japan", "Germany", "United Kingdom", "France", "Canada", "Australia", "Brazil", "India", "Spain"]
const COUNTRY_W = [30, 16, 10, 9, 7, 6, 5, 6, 7, 4]
const SECTIONS = {
  Blog: ["Release notes", "Getting started", "Customer story", "Best practices", "Year in review", "Tips and tricks", "Roadmap", "Case study"],
  Product: ["Home", "Features", "Integrations", "Security", "Mobile app", "Templates", "What's new", "Compare"],
  Docs: ["Quick start", "API reference", "Install guide", "Admin guide", "FAQ", "Troubleshooting", "SDKs", "Changelog"],
  Pricing: ["Plans", "Enterprise", "Calculator", "Discounts"],
  Support: ["Help center", "Contact", "Status", "Community", "Training", "Webinars"],
}
const SECTION_W = { Blog: 22, Product: 30, Docs: 24, Pricing: 12, Support: 12 }
const PAGES = Object.entries(SECTIONS).flatMap(([section, pages]) =>
  pages.map((page, i) => ({ page, section, w: SECTION_W[section] * (1 / (i + 1.2)) }))
)
// Sunday first. Weekdays busier for a work product.
const WEEKDAY = [0.62, 1.08, 1.14, 1.12, 1.1, 0.98, 0.66]

const end = new Date(Date.UTC(2026, 11, 19))
const rows = []
for (let d = 59; d >= 0; d--) {
  const day = new Date(end)
  day.setUTCDate(end.getUTCDate() - d)
  const date = day.toISOString().slice(0, 10)
  const growth = 1 + (59 - d) * 0.004
  const lift = WEEKDAY[day.getUTCDay()] * growth * (d < 10 && d > 6 ? 1.35 : 1) // a campaign 7–9 days ago
  for (let n = 0; n < 110; n++) {
    const ci = CHANNELS.indexOf(pick(CHANNELS, CHANNEL_W))
    const device = pick(DEVICES, DEVICE_W)
    const country = pick(COUNTRIES, COUNTRY_W)
    const p = pick(PAGES, PAGES.map((x) => x.w))
    const sessions = Math.max(1, Math.round((40 + rand() * 120) * lift))
    const conversions = Math.round(sessions * CONV[ci] * (device === "Mobile" ? 0.7 : 1.15) * (0.6 + rand() * 0.8))
    const revenue = Math.round(conversions * (38 + rand() * 40) * 100) / 100
    rows.push([date, CHANNELS[ci], device, p.page, p.section, country, sessions, conversions, revenue])
  }
}
const quote = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))
const header = ["date", "channel", "device", "page", "section", "country", "sessions", "conversions", "revenue"]
const csv = [header, ...rows].map((r) => r.map(quote).join(",")).join("\n") + "\n"
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "data.csv"), csv)
console.log(`web-traffic: ${rows.length} rows`)
