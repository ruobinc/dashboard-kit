// Relative imports use .ts extensions so `npm test` (Node, no bundler) can load this file.
import type { Field } from "./fields.ts"
import { metrics } from "./metrics.ts"
import type { DataSource, DataState, MetricDefinition, MetricValue, Row } from "./types.ts"

// Screen queries: one function per dashboard section. Each returns a DataState
// ("ready" | "empty" | "error"). loadDashboard() runs them all after checking
// that the data source answers at all; when it does not, every section is
// "unavailable" and the page shows one message at the top instead of one per section.
// Add a function here for each new section instead of querying in components.

/** Length of the current period; the previous period is the same length just before it. */
export const PERIOD_DAYS = 30

type Period = { from: string; to: string }
export type Periods = { current: Period; previous: Period }

export type DailyPoint = { date: string; current: number | null; previous: number | null }

export type RegionRow = {
  region: string
  revenue: number | null
  orders: number | null
  /** Revenue change vs the previous period, as a fraction. Null when there is no baseline. */
  change: number | null
}

export type DashboardData = {
  /**
   * The data source could not be reached: the page shows one message at the top.
   * The error itself goes to the browser console only (DESIGN.md: no raw error text on screen).
   */
  sourceError: boolean
  kpis: DataState<MetricValue[]>
  dailyRevenue: DataState<DailyPoint[]>
  regionRevenue: DataState<RegionRow[]>
}

export const LOADING_DASHBOARD: DashboardData = {
  sourceError: false,
  kpis: { status: "loading" },
  dailyRevenue: { status: "loading" },
  regionRevenue: { status: "loading" },
}

function shiftDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const num = (value: unknown) =>
  typeof value === "number" ? value : value == null ? null : Number(value)

/** Current and previous periods, ending on the latest date in the data. Null when there is no data. */
export async function getPeriods(source: DataSource): Promise<Periods | null> {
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

async function section<T>(name: string, run: () => Promise<T | null>): Promise<DataState<T>> {
  try {
    const data = await run()
    return data === null ? { status: "empty" } : { status: "ready", data }
  } catch (error) {
    // Details go to the browser console; the screen shows a generic message.
    console.error(`[data] ${name} failed:`, error)
    return { status: "error" }
  }
}

function computeMetric(metric: MetricDefinition, row: Row | undefined): number | null {
  if (!row) return null
  if ("sum" in metric.formula) return num(row[metric.formula.sum])
  const [numerator, denominator] = metric.formula.divide.map((f) => num(row[f]))
  return numerator == null || !denominator ? null : numerator / denominator
}

export function getKpis(source: DataSource, periods: Periods): Promise<DataState<MetricValue[]>> {
  return section("kpis", async () => {
    const fieldsUsed = [
      ...new Set(metrics.flatMap((m) => ("sum" in m.formula ? [m.formula.sum] : m.formula.divide))),
    ]
    const measures = fieldsUsed.map((field) => ({ field, aggregation: "sum" as const }))
    const [[current], [previous]] = await Promise.all(
      [periods.current, periods.previous].map((p) =>
        source.query({ measures, filters: [{ field: "date", ...p }] })
      )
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

/** Daily revenue for the current period, with the previous period lined up day by day. */
export function getDailyRevenue(
  source: DataSource,
  periods: Periods
): Promise<DataState<DailyPoint[]>> {
  return section("dailyRevenue", async () => {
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

export function getRegionRevenue(
  source: DataSource,
  periods: Periods
): Promise<DataState<RegionRow[]>> {
  return section("regionRevenue", async () => {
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

/** Loads every section of the overview screen. Never throws. */
export async function loadDashboard(source: DataSource): Promise<DashboardData> {
  let periods: Periods | null
  try {
    periods = await getPeriods(source)
  } catch (error) {
    console.error("[data] the data source could not be reached:", error)
    const unavailable = { status: "unavailable" } as const
    return {
      sourceError: true,
      kpis: unavailable,
      dailyRevenue: unavailable,
      regionRevenue: unavailable,
    }
  }
  if (!periods) {
    const empty = { status: "empty" } as const
    return { sourceError: false, kpis: empty, dailyRevenue: empty, regionRevenue: empty }
  }
  const [kpis, dailyRevenue, regionRevenue] = await Promise.all([
    getKpis(source, periods),
    getDailyRevenue(source, periods),
    getRegionRevenue(source, periods),
  ])
  return { sourceError: false, kpis, dailyRevenue, regionRevenue }
}
