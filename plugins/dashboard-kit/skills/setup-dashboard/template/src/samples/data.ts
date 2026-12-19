// Derived data for the samples, from the same daily rows the overview loads.
// Plain functions: each sample picks what it needs.

import { formatDate } from "@/i18n"
import { shiftDays, type DailyData } from "@/lib/data/dashboard"
import type { Row } from "@/lib/data/types"

const num = (v: unknown) => (typeof v === "number" ? v : v == null ? 0 : Number(v))

function inRange(data: DailyData, from: string, to: string) {
  return data.rows.filter((r) => String(r.date) >= from && String(r.date) <= to)
}

function sumBy(rows: Row[], key: (r: Row) => string, field: string) {
  const out = new Map<string, number>()
  for (const r of rows) out.set(key(r), (out.get(key(r)) ?? 0) + num(r[field]))
  return out
}

/** Revenue by region, current and previous period, largest first. */
export function regionRevenue(data: DailyData) {
  const { current, previous } = data.periods
  const now = sumBy(inRange(data, current.from, current.to), (r) => String(r.region), "revenue")
  const before = sumBy(inRange(data, previous.from, previous.to), (r) => String(r.region), "revenue")
  return [...now]
    .map(([region, revenue]) => {
      const base = before.get(region) ?? 0
      return { region, revenue, change: base ? (revenue - base) / base : null }
    })
    .sort((a, b) => b.revenue - a.revenue)
}

/** ISO weekday, Monday = 0 … Sunday = 6. */
export const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7

/** Short weekday names for this locale, Monday first. 2026-01-05 is a Monday. */
export const weekdayNames = Array.from({ length: 7 }, (_, i) =>
  formatDate(shiftDays("2026-01-05", i), { weekday: "short" })
)
export const weekdayLongNames = Array.from({ length: 7 }, (_, i) =>
  formatDate(shiftDays("2026-01-05", i), { weekday: "long" })
)

/** Average orders per weekday over the current period, Monday first. */
export function ordersByWeekday(data: DailyData) {
  const { from, to } = data.periods.current
  const byDay = sumBy(inRange(data, from, to), (r) => String(r.date), "orders")
  const totals = Array(7).fill(0)
  const counts = Array(7).fill(0)
  for (const [day, orders] of byDay) {
    totals[weekday(day)] += orders
    counts[weekday(day)] += 1
  }
  return weekdayNames.map((name, i) => ({ day: name, index: i, orders: counts[i] ? totals[i] / counts[i] : 0 }))
}

/** Daily totals of one field over a date range, oldest first. */
export function dailyTotals(data: DailyData, field: string, from: string, to: string) {
  const byDay = sumBy(inRange(data, from, to), (r) => String(r.date), field)
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }))
}

/** Daily revenue per region over the current period. */
export function dailyByRegion(data: DailyData) {
  const { from, to } = data.periods.current
  const out = new Map<string, { date: string; value: number }[]>()
  for (const r of inRange(data, from, to).sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const list = out.get(String(r.region)) ?? []
    list.push({ date: String(r.date), value: num(r.revenue) })
    out.set(String(r.region), list)
  }
  return out
}

export const OTHER = "other"

/**
 * Weekly revenue for the last 8 full weeks, split into the four largest
 * regions plus Other (DESIGN.md: at most four colors).
 */
export function weeklyByRegion(data: DailyData) {
  const end = data.periods.current.to
  const start = shiftDays(end, -55)
  const rows = inRange(data, start, end)
  const totals = sumBy(rows, (r) => String(r.region), "revenue")
  const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([r]) => r)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const week: Record<string, number | string> = { week: shiftDays(start, i * 7) }
    for (const key of [...top, OTHER]) week[key] = 0
    return week
  })
  for (const r of rows) {
    const i = Math.floor(
      (Date.parse(`${r.date}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / (7 * 86400000)
    )
    const key = top.includes(String(r.region)) ? String(r.region) : OTHER
    weeks[i][key] = num(weeks[i][key]) + num(r.revenue)
  }
  return { weeks, keys: [...top, OTHER], top: top[0], topShare: (totals.get(top[0]) ?? 0) / [...totals.values()].reduce((a, b) => a + b, 0) }
}

/**
 * Illustrative orders by weekday × hour (the sample CSV has no hours).
 * Deterministic: busy weekday evenings, a lunch bump and slower weekends.
 */
export function hourlyOrders() {
  return weekdayNames.map((_, day) =>
    Array.from({ length: 24 }, (_, hour) => {
      const weekend = day >= 5
      const evening = Math.exp(-((hour - 20) ** 2) / 4) * (weekend ? 18 : 34)
      const lunch = Math.exp(-((hour - 12.5) ** 2) / 2) * (weekend ? 14 : 16)
      const day_ = hour >= 8 && hour <= 22 ? 6 : 1
      const wobble = ((day * 7 + hour * 13) % 5) - 2
      return Math.max(0, Math.round(day_ + evening + lunch + wobble))
    })
  )
}
