import "server-only"

import { connection } from "next/server"

import type { Field } from "./fields"
import { metrics } from "./metrics"
import { source } from "./source"
import type { DataState, MetricDefinition, MetricValue, Row } from "./types"

// Screen queries: one function per dashboard section. Each returns a
// DataState ("ready" | "empty" | "error"); the Suspense fallback shows "loading".
// Add a function here for each new section instead of querying in components.

/** Length of the current period; the previous period is the same length just before it. */
export const PERIOD_DAYS = 30

async function load<T>(name: string, run: () => Promise<T | null>): Promise<DataState<T>> {
  // Render at request time so data (and errors) are never baked into the build.
  await connection()
  try {
    const data = await run()
    return data === null ? { status: "empty" } : { status: "ready", data }
  } catch (error) {
    // Details go to the server log only; the screen shows a generic message.
    console.error(`[data] ${name} failed:`, error)
    return { status: "error" }
  }
}

function shiftDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

type Period = { from: string; to: string }

/** Current and previous periods, ending on the latest date in the data. */
async function getPeriods(): Promise<{ current: Period; previous: Period } | null> {
  const [row] = await source.query({
    measures: [{ field: "date" satisfies Field, aggregation: "max" }],
  })
  if (row?.date == null) return null
  const asOf = String(row.date).slice(0, 10)
  return {
    current: { from: shiftDays(asOf, -(PERIOD_DAYS - 1)), to: asOf },
    previous: { from: shiftDays(asOf, -(2 * PERIOD_DAYS - 1)), to: shiftDays(asOf, -PERIOD_DAYS) },
  }
}

const num = (value: unknown) =>
  typeof value === "number" ? value : value == null ? null : Number(value)

function computeMetric(metric: MetricDefinition, row: Row | undefined): number | null {
  if (!row) return null
  if ("sum" in metric.formula) return num(row[metric.formula.sum])
  const [numerator, denominator] = metric.formula.divide.map((f) => num(row[f]))
  return numerator == null || !denominator ? null : numerator / denominator
}

export function getKpis(): Promise<DataState<MetricValue[]>> {
  return load("kpis", async () => {
    const periods = await getPeriods()
    if (!periods) return null
    const fieldsUsed = [
      ...new Set(metrics.flatMap((m) => ("sum" in m.formula ? [m.formula.sum] : m.formula.divide))),
    ]
    const measures = fieldsUsed.map((field) => ({ field, aggregation: "sum" as const }))
    const [[current], [previous]] = await Promise.all(
      [periods.current, periods.previous].map((p) =>
        source.query({ measures, filters: [{ field: "date", ...p }] }),
      ),
    )
    if (!current) return null
    return metrics.map((metric) => ({
      id: metric.id,
      kind: metric.kind,
      goodDirection: metric.goodDirection,
      value: computeMetric(metric, current),
      previous: computeMetric(metric, previous),
    }))
  })
}

export type DailyPoint = { date: string; current: number | null; previous: number | null }

/** Daily revenue for the current period, with the previous period lined up day by day. */
export function getDailyRevenue(): Promise<DataState<DailyPoint[]>> {
  return load("dailyRevenue", async () => {
    const periods = await getPeriods()
    if (!periods) return null
    const rows = await source.query({
      dimensions: [{ field: "date", grain: "day" }],
      measures: [{ field: "revenue", aggregation: "sum" }],
      filters: [{ field: "date", from: periods.previous.from, to: periods.current.to }],
    })
    const byDay = new Map(rows.map((r) => [String(r.date), num(r.revenue)]))
    const points = Array.from({ length: PERIOD_DAYS }, (_, i) => ({
      date: shiftDays(periods.current.from, i),
      current: byDay.get(shiftDays(periods.current.from, i)) ?? null,
      previous: byDay.get(shiftDays(periods.previous.from, i)) ?? null,
    }))
    return points.some((p) => p.current != null) ? points : null
  })
}

export type RegionRow = {
  region: string
  revenue: number | null
  orders: number | null
  /** Revenue change vs the previous period, as a fraction. Null when there is no baseline. */
  change: number | null
}

export function getRegionRevenue(): Promise<DataState<RegionRow[]>> {
  return load("regionRevenue", async () => {
    const periods = await getPeriods()
    if (!periods) return null
    const query = (p: Period) =>
      source.query({
        dimensions: [{ field: "region" }],
        measures: [
          { field: "revenue", aggregation: "sum" },
          { field: "orders", aggregation: "sum" },
        ],
        filters: [{ field: "date", ...p }],
      })
    const [current, previous] = await Promise.all([query(periods.current), query(periods.previous)])
    if (current.length === 0) return null
    const before = new Map(previous.map((r) => [String(r.region), num(r.revenue)]))
    return current.map((r) => {
      const revenue = num(r.revenue)
      const base = before.get(String(r.region))
      return {
        region: String(r.region),
        revenue,
        orders: num(r.orders),
        change: revenue == null || !base ? null : (revenue - base) / base,
      }
    })
  })
}
