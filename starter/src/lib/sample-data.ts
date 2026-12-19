// Temporary sample data for the starter screen.
// Step 4 replaces this with the data layer (CSV or Tableau).

import type { Messages } from "@/i18n/messages/en"

export type GoodDirection = "up" | "down"

export type Kpi = {
  id: keyof Messages["kpi"]
  value: number
  previous: number
  format: "currency" | "number" | "percent"
  /** Which direction counts as good news. Decides positive/negative color. */
  goodDirection: GoodDirection
}

export const currency = "USD"

export const kpis: Kpi[] = [
  { id: "revenue", value: 1_284_530, previous: 1_141_200, format: "currency", goodDirection: "up" },
  { id: "orders", value: 18_432, previous: 18_910, format: "number", goodDirection: "up" },
  { id: "averageOrderValue", value: 69.69, previous: 60.35, format: "currency", goodDirection: "up" },
  { id: "churnRate", value: 0.031, previous: 0.027, format: "percent", goodDirection: "down" },
]

export type DailyPoint = { date: string; current: number; previous: number }

/** 30 days of deterministic revenue values ending 2026-12-18. */
export const dailyRevenue: DailyPoint[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 19 + i)).toISOString().slice(0, 10)
  const weekly = Math.sin((i / 7) * Math.PI * 2) * 4_000
  const current = Math.round(40_000 + i * 220 + weekly + ((i * 37) % 11) * 300)
  const previous = Math.round(36_500 + i * 120 + weekly * 0.8 + ((i * 53) % 13) * 250)
  return { date, current, previous }
})

export type RegionRow = {
  id: keyof Messages["regions"]
  revenue: number
  orders: number
  /** Change vs previous period, as a fraction. */
  change: number
}

export const regionRows: RegionRow[] = [
  { id: "north", revenue: 312_400, orders: 4_210, change: 0.142 },
  { id: "east", revenue: 288_950, orders: 4_020, change: 0.087 },
  { id: "south", revenue: 201_300, orders: 3_110, change: -0.046 },
  { id: "west", revenue: 254_780, orders: 3_640, change: 0.193 },
  { id: "central", revenue: 98_100, orders: 1_502, change: 0 },
  { id: "online", revenue: 129_000, orders: 1_950, change: -0.118 },
]
