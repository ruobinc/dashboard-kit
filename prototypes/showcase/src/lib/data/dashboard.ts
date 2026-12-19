// Relative imports use .ts extensions so `npm test` (Node, no bundler) can load this file.
import type { Field } from "./fields.ts"
import { metrics } from "./metrics.ts"
import type { DataSource, DataState, MetricDefinition, MetricValue, Row } from "./types.ts"

// Screen queries: one function per dashboard section. Each returns a DataState
// ("ready" | "empty" | "error"). loadDashboard() runs them all after checking
// that the data source answers at all; when it does not, every section is
// "unavailable" and the page shows one message at the top instead of one per section.
//
// Queries are split by region and the screen adds them up (compute* functions),
// so selecting a region (linked filtering) is instant and needs no new query.
// This works because every metric is built from sums (see metrics.ts); a metric
// that is not additive (a distinct count, for example) needs its own query.
//
// Add a function here for each new section instead of querying in components.

/** Length of the current period; the previous period is the same length just before it. */
export const PERIOD_DAYS = 30

type Period = { from: string; to: string }
export type Periods = { current: Period; previous: Period }

/** One region's summed measures for the current and previous periods. */
export type RegionTotals = { region: string; current: Row | null; previous: Row | null }

/** Daily rows by date and region, with every field the metrics use. */
export type DailyData = { periods: Periods; rows: Row[] }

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
  kpis: DataState<RegionTotals[]>
  daily: DataState<DailyData>
  regionRevenue: DataState<RegionRow[]>
}

export const LOADING_DASHBOARD: DashboardData = {
  sourceError: false,
  kpis: { status: "loading" },
  daily: { status: "loading" },
  regionRevenue: { status: "loading" },
}

export function shiftDays(day: string, days: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const num = (value: unknown) =>
  typeof value === "number" ? value : value == null ? null : Number(value)

/** Every field the metrics are built from. */
const metricFields = [
  ...new Set(metrics.flatMap((m) => ("sum" in m.formula ? [m.formula.sum] : m.formula.divide))),
]
const metricMeasures = metricFields.map((field) => ({ field, aggregation: "sum" as const }))

/** Current and previous periods, ending on the latest date in the data. Null when there is no data. */
export async function getPeriods(source: DataSource): Promise<Periods | null> {
  const [row] = await source.query({
    name: "periods",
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

function computeMetric(metric: MetricDefinition, row: Row | null | undefined): number | null {
  if (!row) return null
  if ("sum" in metric.formula) return num(row[metric.formula.sum])
  const [numerator, denominator] = metric.formula.divide.map((f) => num(row[f]))
  return numerator == null || !denominator ? null : numerator / denominator
}

/** Adds up the metric fields of several rows. Null when there are no rows. */
function sumRows(rows: (Row | null | undefined)[]): Row | null {
  const present = rows.filter((r): r is Row => r != null)
  if (present.length === 0) return null
  const total: Row = {}
  for (const field of metricFields) {
    const values = present.map((r) => num(r[field])).filter((v): v is number => v != null)
    total[field] = values.length ? values.reduce((a, b) => a + b, 0) : null
  }
  return total
}

// KPIs ---------------------------------------------------------------------

export function getKpis(source: DataSource, periods: Periods): Promise<DataState<RegionTotals[]>> {
  return section("kpis", async () => {
    const [current, previous] = await Promise.all(
      [periods.current, periods.previous].map((p) =>
        source.query({
          name: "kpis",
          dimensions: [{ field: "region" }],
          measures: metricMeasures,
          filters: [{ field: "date", ...p }],
        })
      )
    )
    if (current.length === 0) return null
    // Every region in either period: a region with no rows this period still
    // counts in the previous-period baseline, or the change would be overstated.
    const now = new Map(current.map((r) => [String(r.region), r]))
    const before = new Map(previous.map((r) => [String(r.region), r]))
    return [...new Set([...now.keys(), ...before.keys()])].map((region) => ({
      region,
      current: now.get(region) ?? null,
      previous: before.get(region) ?? null,
    }))
  })
}

/** KPI values for all regions (region = null) or one region. */
export function computeKpis(totals: RegionTotals[], region: string | null): MetricValue[] {
  const picked = region === null ? totals : totals.filter((t) => t.region === region)
  const current = sumRows(picked.map((t) => t.current))
  const previous = sumRows(picked.map((t) => t.previous))
  return metrics.map((metric) => ({
    id: metric.id,
    kind: metric.kind,
    goodDirection: metric.goodDirection,
    value: computeMetric(metric, current),
    previous: computeMetric(metric, previous),
  }))
}

// Daily ----------------------------------------------------------------------

/** Daily values by region for both periods: the line chart and every sparkline. */
export function getDaily(source: DataSource, periods: Periods): Promise<DataState<DailyData>> {
  return section("daily", async () => {
    const rows = await source.query({
      name: "daily",
      dimensions: [{ field: "date", grain: "day" }, { field: "region" }],
      measures: metricMeasures,
      filters: [{ field: "date", from: periods.previous.from, to: periods.current.to }],
    })
    const hasCurrent = rows.some((r) => String(r.date) >= periods.current.from)
    return hasCurrent ? { periods, rows } : null
  })
}

/** Per-day totals for all regions or one region, keyed by date. */
function dailyTotals(data: DailyData, region: string | null) {
  const byDay = new Map<string, Row[]>()
  for (const row of data.rows) {
    if (region !== null && row.region !== region) continue
    const day = String(row.date)
    byDay.set(day, [...(byDay.get(day) ?? []), row])
  }
  return new Map([...byDay].map(([day, rows]) => [day, sumRows(rows)]))
}

/** One metric per day over the current period (for sparklines). Missing days are null. */
export function computeMetricSeries(
  data: DailyData,
  metricId: string,
  region: string | null
): { date: string; value: number | null }[] {
  const metric = metrics.find((m) => m.id === metricId)
  if (!metric) throw new Error(`Unknown metric "${metricId}"`)
  const totals = dailyTotals(data, region)
  return Array.from({ length: PERIOD_DAYS }, (_, i) => {
    const date = shiftDays(data.periods.current.from, i)
    return { date, value: computeMetric(metric, totals.get(date)) }
  })
}

/** Daily revenue for the current period, with the previous period lined up day by day. */
export function computeRevenueSeries(data: DailyData, region: string | null): DailyPoint[] {
  const totals = dailyTotals(data, region)
  const revenue = (day: string) => num(totals.get(day)?.revenue)
  return Array.from({ length: PERIOD_DAYS }, (_, i) => ({
    date: shiftDays(data.periods.current.from, i),
    current: revenue(shiftDays(data.periods.current.from, i)),
    previous: revenue(shiftDays(data.periods.previous.from, i)),
  }))
}

// Regions ------------------------------------------------------------------

/**
 * Revenue and orders by region for the table. The KPI query already returns these
 * measures; this section runs its own pair of queries on purpose, so each section
 * fails on its own (DESIGN.md: a KPI-only failure shows one line under the KPIs and
 * leaves the table). When a screen does not need that, derive the rows from
 * getKpis() and save the two queries.
 */
export function getRegionRevenue(
  source: DataSource,
  periods: Periods
): Promise<DataState<RegionRow[]>> {
  return section("regionRevenue", async () => {
    const query = (p: Period) =>
      source.query({
        name: "regions",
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

/**
 * Two regions share the lead when the runner-up's gain is within this
 * fraction of the leader's (DESIGN.md: Headlines and annotations).
 */
export const SHARED_LEAD = 0.05

/**
 * The regions that drove growth, for chart headlines: the largest absolute
 * gain, plus the runner-up when its gain is within SHARED_LEAD of the
 * leader's ("led by West and North"). Empty when no region grew.
 */
export function leadingRegions(rows: RegionRow[]): RegionRow[] {
  const gains = rows
    .filter((r): r is RegionRow & { revenue: number; change: number } => r.revenue != null && r.change != null)
    .map((row) => ({ row, gain: row.revenue - row.revenue / (1 + row.change) }))
    .filter((g) => g.gain > 0)
    .sort((a, b) => b.gain - a.gain)
  const [first, second] = gains
  if (!first) return []
  if (second && (first.gain - second.gain) / first.gain <= SHARED_LEAD) return [first.row, second.row]
  return [first.row]
}

// Loader -------------------------------------------------------------------

/** Loads every section of the overview screen. Never throws. */
export async function loadDashboard(source: DataSource): Promise<DashboardData> {
  let periods: Periods | null
  try {
    periods = await getPeriods(source)
  } catch (error) {
    console.error("[data] the data source could not be reached:", error)
    const unavailable = { status: "unavailable" } as const
    return { sourceError: true, kpis: unavailable, daily: unavailable, regionRevenue: unavailable }
  }
  if (!periods) {
    const empty = { status: "empty" } as const
    return { sourceError: false, kpis: empty, daily: empty, regionRevenue: empty }
  }
  const [kpis, daily, regionRevenue] = await Promise.all([
    getKpis(source, periods),
    getDaily(source, periods),
    getRegionRevenue(source, periods),
  ])
  return { sourceError: false, kpis, daily, regionRevenue }
}
