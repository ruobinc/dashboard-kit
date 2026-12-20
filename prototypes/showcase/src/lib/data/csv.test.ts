import assert from "node:assert/strict"
import { test } from "node:test"

import { createCsvSource, parseCsv, runQuery } from "./csv.ts"

const fields = { date: "date", region: "region", revenue: "revenue", orders: "orders" }

const text = [
  "\uFEFFdate,region,revenue,orders",
  "2026-12-01,north,100,2",
  "2026-12-01,south,50,1",
  "2026-12-02,north,200,4",
  "2026-12-03,south,,3",
  "",
].join("\r\n")

test("parseCsv handles BOM, CRLF, quotes and escaped quotes", () => {
  assert.deepEqual(parseCsv('name,note\n"Doe, J","said ""hi"""\n'), [
    { name: "Doe, J", note: 'said "hi"' },
  ])
  const rows = parseCsv(text)
  assert.equal(rows.length, 4)
  assert.deepEqual(rows[0], { date: "2026-12-01", region: "north", revenue: "100", orders: "2" })
})

test("runQuery sums within an inclusive date range", () => {
  const rows = runQuery(
    parseCsv(text),
    {
      measures: [{ field: "revenue", aggregation: "sum" }],
      filters: [{ field: "date", from: "2026-12-01", to: "2026-12-02" }],
    },
    fields,
  )
  assert.deepEqual(rows, [{ revenue: 350 }])
})

test("runQuery groups by dimension and day", () => {
  const records = parseCsv(text)
  const byRegion = runQuery(
    records,
    {
      dimensions: [{ field: "region" }],
      measures: [
        { field: "revenue", aggregation: "sum" },
        { field: "orders", aggregation: "count" },
      ],
    },
    fields,
  )
  assert.deepEqual(byRegion, [
    { region: "north", revenue: 300, orders: 2 },
    { region: "south", revenue: 50, orders: 2 },
  ])
  const byDay = runQuery(
    records,
    {
      dimensions: [{ field: "date", grain: "day" }],
      measures: [{ field: "orders", aggregation: "max" }],
    },
    fields,
  )
  assert.equal(byDay.length, 3)
  assert.deepEqual(byDay[2], { date: "2026-12-03", orders: 3 })
})

test("runQuery: max of a date field, avg, and no rows when nothing matches", () => {
  const records = parseCsv(text)
  assert.deepEqual(
    runQuery(records, { measures: [{ field: "date", aggregation: "max" }] }, fields),
    [{ date: "2026-12-03" }],
  )
  assert.deepEqual(
    runQuery(records, { measures: [{ field: "revenue", aggregation: "avg" }] }, fields),
    [{ revenue: 350 / 3 }],
  )
  assert.deepEqual(
    runQuery(
      records,
      {
        measures: [{ field: "revenue", aggregation: "sum" }],
        filters: [{ field: "date", from: "2027-01-01", to: "2027-01-31" }],
      },
      fields,
    ),
    [],
  )
})

test("runQuery explains unknown fields and missing columns", () => {
  const records = parseCsv(text)
  assert.throws(
    () => runQuery(records, { measures: [{ field: "profit", aggregation: "sum" }] }, fields),
    /Unknown field "profit"/,
  )
  assert.throws(
    () =>
      runQuery(records, { measures: [{ field: "orders", aggregation: "sum" }] }, { orders: "qty" }),
    /Column "qty"/,
  )
})

test("createCsvSource reads the file on every query", async () => {
  let reads = 0
  const source = createCsvSource({
    read: async () => {
      reads++
      return text
    },
    fields,
  })
  await source.query({ measures: [{ field: "orders", aggregation: "sum" }] })
  await source.query({ measures: [{ field: "orders", aggregation: "sum" }] })
  assert.equal(reads, 2)
})

test("header-only CSV gives no rows (empty state)", async () => {
  const source = createCsvSource({ read: async () => "date,region,revenue,orders\n", fields })
  assert.deepEqual(await source.query({ measures: [{ field: "revenue", aggregation: "sum" }] }), [])
})
