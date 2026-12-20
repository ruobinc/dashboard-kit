import type { DataSource, Measure, Query, Row } from "../../lib/data/types.ts"

// The showcase's five queries (review/stop-1-plan/report.md, section 5). Every query
// sums sales, transactions and units; ratios are computed later from the sums.

export const PERIOD_DAYS = 30

export type Period = { from: string; to: string }
export type Periods = { current: Period; previous: Period }

export type ShowcaseRows = {
  day: Row[]
  hour: Row[]
  store: Row[]
  payment: Row[]
  previous: Row[]
}

export type ShowcaseData = { periods: Periods; rows: ShowcaseRows }

export const MEASURES: Measure[] = [
  { field: "sales", aggregation: "sum" },
  { field: "transactions", aggregation: "sum" },
  { field: "units", aggregation: "sum" },
]

export function shiftDays(day: string, days: number) {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Current = the last 30 days in the data; previous = the 30 days before. */
export function periodsFrom(asOf: string): Periods {
  return {
    current: { from: shiftDays(asOf, -(PERIOD_DAYS - 1)), to: asOf },
    previous: { from: shiftDays(asOf, -(2 * PERIOD_DAYS - 1)), to: shiftDays(asOf, -PERIOD_DAYS) },
  }
}

export function buildQueries(periods: Periods): Record<keyof ShowcaseRows, Query> {
  const current = [{ field: "date", ...periods.current }]
  return {
    day: {
      name: "day",
      dimensions: [{ field: "date", grain: "day" }, { field: "region" }, { field: "product" }],
      measures: MEASURES,
      filters: current,
    },
    hour: {
      name: "hour",
      dimensions: [{ field: "hour" }, { field: "region" }, { field: "product" }],
      measures: MEASURES,
      filters: current,
    },
    store: {
      name: "store",
      dimensions: [{ field: "store" }, { field: "country" }, { field: "region" }, { field: "product" }],
      measures: MEASURES,
      filters: current,
    },
    payment: {
      name: "payment",
      dimensions: [{ field: "payment" }, { field: "region" }, { field: "product" }],
      measures: MEASURES,
      filters: current,
    },
    previous: {
      name: "previous",
      dimensions: [{ field: "region" }, { field: "product" }],
      measures: MEASURES,
      filters: [{ field: "date", ...periods.previous }],
    },
  }
}

/** Runs the period query, then the five data queries in parallel. Null when there is no data. */
export async function loadShowcase(source: DataSource): Promise<ShowcaseData | null> {
  const [row] = await source.query({
    name: "periods",
    measures: [{ field: "date", aggregation: "max" }],
  })
  if (row?.date == null) return null
  const periods = periodsFrom(String(row.date).slice(0, 10))
  const queries = buildQueries(periods)
  const keys = Object.keys(queries) as (keyof ShowcaseRows)[]
  const results = await Promise.all(keys.map((k) => source.query(queries[k])))
  const rows = Object.fromEntries(keys.map((k, i) => [k, results[i]])) as ShowcaseRows
  return { periods, rows }
}
