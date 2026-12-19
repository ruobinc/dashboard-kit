import assert from "node:assert/strict"
import { test } from "node:test"

import { getPeriods, loadDashboard } from "./dashboard.ts"
import { buildVdsQuery, createTableauSource, type QueryableDataSource } from "./tableau.ts"
import type { Query } from "./types.ts"

const fields = { date: "Order Date", region: "Region", revenue: "Sales", orders: "Orders" }

/** A fake Tableau data source: records each VDS query and answers with `answer`. */
function fakeDataSource(name: string, answer: (query: Record<string, unknown>) => unknown) {
  const queries: Record<string, unknown>[] = []
  const ds: QueryableDataSource = {
    name,
    async queryAsync(query) {
      queries.push(query)
      return answer(query)
    },
  }
  return { ds, queries }
}

test("buildVdsQuery maps logical fields to captions and aliases", () => {
  const query: Query = {
    dimensions: [{ field: "date", grain: "day" }, { field: "region" }],
    measures: [{ field: "revenue", aggregation: "sum" }],
    filters: [{ field: "date", from: "2026-11-19", to: "2026-12-18" }],
  }
  assert.deepEqual(buildVdsQuery(query, fields), {
    fields: [
      { fieldCaption: "Order Date", fieldAlias: "date", function: "TRUNC_DAY" },
      { fieldCaption: "Region", fieldAlias: "region" },
      { fieldCaption: "Sales", fieldAlias: "revenue", function: "SUM" },
    ],
    filters: [
      {
        field: { fieldCaption: "Order Date" },
        filterType: "QUANTITATIVE_DATE",
        quantitativeFilterType: "RANGE",
        minDate: "2026-11-19",
        maxDate: "2026-12-18",
      },
    ],
  })
  assert.throws(
    () => buildVdsQuery({ measures: [{ field: "x", aggregation: "sum" }] }, fields),
    /Unknown field "x"/
  )
})

test("query finds the data source by name and normalizes rows", async () => {
  const other = fakeDataSource("Other", () => ({ data: [] }))
  const sales = fakeDataSource("Sales", () => ({
    data: [
      { date: "2026-12-01 00:00:00", revenue: 120.5 },
      { date: "2026-12-02", revenue: null },
    ],
  }))
  let lookups = 0
  const source = createTableauSource({
    dataSourceName: "Sales",
    fields,
    getDataSources: async () => {
      lookups++
      return [other.ds, sales.ds]
    },
  })
  const query: Query = {
    dimensions: [{ field: "date", grain: "day" }],
    measures: [{ field: "revenue", aggregation: "sum" }],
  }
  assert.deepEqual(await source.query(query), [
    { date: "2026-12-01", revenue: 120.5 },
    { date: "2026-12-02", revenue: null },
  ])
  await source.query(query)
  assert.equal(lookups, 1, "the data source is looked up once")
  assert.equal(other.queries.length, 0)
  assert.deepEqual(sales.queries[0], buildVdsQuery(query, fields))
})

test("a missing data source names what the workbook has", async () => {
  const source = createTableauSource({
    dataSourceName: "Sales",
    fields,
    getDataSources: async () => [fakeDataSource("Superstore", () => ({})).ds],
  })
  await assert.rejects(
    source.query({ measures: [{ field: "revenue", aggregation: "sum" }] }),
    /No data source named "Sales" in this workbook \(found: "Superstore"\)/
  )
})

test("an aggregate-only query that matched nothing returns no rows", async () => {
  const { ds } = fakeDataSource("Sales", () => ({ data: [{ revenue: null }] }))
  const source = createTableauSource({ dataSourceName: "Sales", fields, getDataSources: async () => [ds] })
  assert.deepEqual(await source.query({ measures: [{ field: "revenue", aggregation: "sum" }] }), [])
})

test("a response without a data array is an error", async () => {
  const { ds } = fakeDataSource("Sales", () => ({ errorCode: "400803" }))
  const source = createTableauSource({ dataSourceName: "Sales", fields, getDataSources: async () => [ds] })
  await assert.rejects(
    source.query({ measures: [{ field: "revenue", aggregation: "sum" }] }),
    /no data array/
  )
})

// The loader --------------------------------------------------------------

const silenceConsole = () => {
  const original = console.error
  console.error = () => {}
  return () => (console.error = original)
}

test("getPeriods ends the current period on the latest date", async () => {
  const periods = await getPeriods({ query: async () => [{ date: "2026-12-18" }] })
  assert.deepEqual(periods, {
    current: { from: "2026-11-19", to: "2026-12-18" },
    previous: { from: "2026-10-20", to: "2026-11-18" },
  })
})

test("loadDashboard: an unreachable source makes every section unavailable", async () => {
  const restore = silenceConsole()
  try {
    const data = await loadDashboard({ query: () => Promise.reject(new Error("offline")) })
    assert.equal(data.sourceError, true)
    assert.equal(data.kpis.status, "unavailable")
    assert.equal(data.dailyRevenue.status, "unavailable")
    assert.equal(data.regionRevenue.status, "unavailable")
  } finally {
    restore()
  }
})

test("loadDashboard: one failing section leaves the others alone", async () => {
  const restore = silenceConsole()
  try {
    const data = await loadDashboard({
      async query(q) {
        if (!q.filters) return [{ date: "2026-12-18" }]
        if (!q.dimensions) throw new Error("kpi query failed")
        return []
      },
    })
    assert.equal(data.sourceError, false)
    assert.equal(data.kpis.status, "error")
    assert.equal(data.dailyRevenue.status, "empty")
    assert.equal(data.regionRevenue.status, "empty")
  } finally {
    restore()
  }
})

test("loadDashboard: no data at all is empty, not an error", async () => {
  const data = await loadDashboard({ query: async () => [] })
  assert.equal(data.sourceError, false)
  assert.equal(data.kpis.status, "empty")
})
