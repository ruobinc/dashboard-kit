import assert from "node:assert/strict"
import { test } from "node:test"

import type { LayoutName, Recipe } from "../recipe.types.ts"
import { buildQueries, monthPeriodsFrom, periodsFrom } from "./queries.ts"

const recipe = (layout: LayoutName, month = false): Recipe => ({
  layout,
  look: "aurora-night",
  data: { date: "day", ...(month ? { periodMonths: 6 } : { periodDays: 28 }), measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }, { id: "pay", form: "bars", by: { field: "pay" } }],
  kpis: [{ id: "each", formula: { divide: ["v", "n"] }, format: "decimal" }],
} as never)
const periods = periodsFrom("2026-01-28", 28)
const names = (q: { dimensions?: readonly { field: string }[] }) => (q.dimensions ?? []).map((d) => d.field)

test("flow, town, curtain and cloth ask for every field at once, in both periods, and for the measure alone", () => {
  for (const layout of ["flow", "town", "curtain", "cloth"] as const) {
    const { split, previousSplit, ...rest } = buildQueries(recipe(layout), periods)
    for (const [query, period] of [[split, periods.current], [previousSplit, periods.previous]] as const) {
      assert.deepEqual(names(query), ["region", "kind", "store", "pay"], layout)
      assert.deepEqual(query.measures, [{ field: "v", aggregation: "sum" }], layout)
      assert.deepEqual(query.filters, [{ field: "day", ...period }], layout)
    }
    assert.ok(!Object.keys(rest).some((k) => k.startsWith("trail:")), layout)
  }
})

test("the dice ask for what their ratios are made of", () => {
  const { split, previousSplit } = buildQueries(recipe("dice"), periods)
  assert.deepEqual(split.measures!.map((m) => m.field).sort(), ["n", "v"])
  assert.deepEqual(previousSplit.measures, [{ field: "v", aggregation: "sum" }])
  assert.ok(names(split).includes("store") && names(split).includes("kind"))
})

test("the trails ask for each field day by day, over both periods in one", () => {
  const queries = buildQueries(recipe("trail"), periods)
  const own = Object.keys(queries).filter((k) => k.startsWith("trail:"))
  assert.deepEqual(own, ["trail:region", "trail:kind", "trail:store", "trail:pay"])
  for (const k of own) {
    assert.deepEqual(queries[k].dimensions, [{ field: "day", grain: "day" }, { field: k.slice(6) }])
    assert.deepEqual(queries[k].filters, [{ field: "day", from: periods.previous.from, to: periods.current.to }])
  }
})

test("months: the period before is as many whole months", () => {
  const months = monthPeriodsFrom("2026-01-15", 6)
  const { split, previousSplit } = buildQueries(recipe("town", true), months)
  assert.deepEqual(split.filters, [{ field: "day", ...months.current }])
  assert.deepEqual([months.previous.from, months.previous.to, months.current.from], ["2025-02-01", "2025-07-31", "2025-08-01"])
  assert.deepEqual(previousSplit.filters, [{ field: "day", ...months.previous }])
})
