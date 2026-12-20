#!/usr/bin/env node
// Writes data.csv: seeded synthetic support tickets (60 days, aggregated rows).
// Same output on every run. Run: node examples/support-desk/generate.mjs

import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

let seed = 1220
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

const CATEGORIES = ["How-to", "Billing", "Bug", "Login", "Feature request"]
const CATEGORY_W = [32, 22, 20, 16, 10]
const MINUTES = [35, 50, 190, 25, 80]
const PRIORITIES = ["Low", "Normal", "High", "Urgent"]
const PRIORITY_W = [28, 48, 18, 6]
const PRIORITY_SPEED = [1.4, 1, 0.7, 0.45]
const CHANNELS = ["Email", "Chat", "Web form", "Phone", "Social"]
const CHANNEL_W = [36, 30, 18, 11, 5]
const TEAMS = {
  Tokyo: ["Aiko", "Haruto", "Mei", "Ren", "Sora", "Yui"],
  Dublin: ["Aoife", "Cian", "Niamh", "Sean", "Orla", "Liam"],
  Austin: ["Maya", "Jordan", "Diego", "Priya", "Noah", "Ava"],
  Manila: ["Bea", "Paolo", "Rica", "Migs", "Joy", "Carlo"],
}
const AGENTS = Object.entries(TEAMS).flatMap(([team, names]) => names.map((name, i) => ({ name, team, w: 1.4 - i * 0.12 })))
// Hours 0–23 (UTC): the desk follows the sun, busiest in the working day.
const HOUR_W = [3, 2, 2, 2, 3, 5, 7, 9, 11, 12, 12, 11, 10, 11, 12, 12, 11, 9, 7, 6, 5, 4, 4, 3]
const WEEKDAY = [0.45, 1.12, 1.08, 1.05, 1.02, 0.95, 0.5]

const end = new Date(Date.UTC(2026, 11, 19))
const rows = []
for (let d = 59; d >= 0; d--) {
  const day = new Date(end)
  day.setUTCDate(end.getUTCDate() - d)
  const date = day.toISOString().slice(0, 10)
  const incident = d === 12 || d === 11 // a login incident 11–12 days ago
  const n = Math.round(80 * WEEKDAY[day.getUTCDay()] * (incident ? 1.6 : 1))
  for (let i = 0; i < n; i++) {
    const category = incident && rand() < 0.45 ? "Login" : pick(CATEGORIES, CATEGORY_W)
    const ci = CATEGORIES.indexOf(category)
    const priority = pick(PRIORITIES, PRIORITY_W)
    const pi = PRIORITIES.indexOf(priority)
    const agent = pick(AGENTS, AGENTS.map((a) => a.w))
    const hour = Number(pick(HOUR_W.map((_, h) => String(h)), HOUR_W))
    const tickets = 1 + Math.floor(rand() * 4)
    // Resolution time improves over the period (newer tooling).
    const trend = 1.15 - (59 - d) * 0.004
    const minutes = Math.round(tickets * MINUTES[ci] * PRIORITY_SPEED[pi] * trend * (0.5 + rand()))
    const reopened = rand() < (category === "Bug" ? 0.14 : 0.06) ? 1 : 0
    rows.push([date, hour, category, priority, agent.name, agent.team, pick(CHANNELS, CHANNEL_W), tickets, minutes, reopened])
  }
}
const header = ["date", "hour", "category", "priority", "agent", "team", "channel", "tickets", "resolution_minutes", "reopened"]
const csv = [header, ...rows].map((r) => r.join(",")).join("\n") + "\n"
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "data.csv"), csv)
console.log(`support-desk: ${rows.length} rows`)
