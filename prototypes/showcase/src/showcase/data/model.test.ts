import assert from "node:assert/strict"
import { test } from "node:test"

import { runQuery } from "../../lib/data/csv.ts"
import type { DataSource } from "../../lib/data/types.ts"
import { LIMITS, recipeProblems, type Recipe } from "../recipe.types.ts"
import { kpiValue, OTHER, ShowcaseModel, sum, type Filter } from "./model.ts"
import { buildQueries, loadShowcase } from "./queries.ts"
import { buildSyntheticRecords, RETAIL_FIELDS } from "./synthetic.ts"

// These tests run the engine on the synthetic retail rows with their own copy of
// the retail recipe, so they do not depend on the data set the screen shows now
// (src/showcase/recipe.ts and fields.ts change per data set; the examples have
// their own test in scripts/examples.test.mjs).

const records = buildSyntheticRecords()
const source: DataSource = { query: async (q) => runQuery(records, q, RETAIL_FIELDS) }
const fields = Object.keys(RETAIL_FIELDS)

const recipe: Recipe = {
  palette: "dusk",
  data: {
    date: "date",
    periodDays: 30,
    measure: { field: "sales", format: "currency" },
    series: "product",
    filter: "region",
    ranking: { field: "store", detail: "country" },
  },
  kpis: [
    { id: "transactions", formula: { sum: "transactions" }, format: "count" },
    { id: "averageTicket", formula: { divide: ["sales", "transactions"] }, format: "currency" },
    { id: "unitsPerSale", formula: { divide: ["units", "transactions"] }, format: "decimal" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "hour", form: "bars", by: { field: "hour", order: "number", label: "hour" } },
    { id: "weekday", form: "bars", by: { date: "weekday" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "country" },
    { id: "payment", form: "bubbles", by: { field: "payment" } },
  ],
}

async function modelFor(r: Recipe) {
  const data = await loadShowcase(source, r)
  assert.ok(data)
  return new ShowcaseModel(data, r)
}

const model = await modelFor(recipe)
const data = model.data

const filters: Filter[] = [
  { value: null, series: new Set(model.series) },
  { value: "Europe", series: new Set(model.series) },
  { value: "Asia", series: new Set(model.series.slice(0, 3)) },
  { value: null, series: new Set([model.series[4]]) },
  { value: "Americas", series: new Set() },
]

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`)

/** Every view, the series panel and the ranking add up to the measure's KPI total. */
function assertTotalsAgree(m: ShowcaseModel, filter: Filter) {
  const field = m.recipe.data.measure.field
  const { current } = m.kpis(filter)
  for (const view of m.recipe.views) close(sum(m.buckets(view, filter).map((b) => sum(b.values))), current[field])
  const items = m.seriesItems(filter)
  close(sum(items.filter((s) => s.selected).map((s) => s.value)), current[field])
  if (current[field] > 0) close(sum(items.map((s) => s.share ?? 0)), 1)
  const all = m.ranking(filter, 1000)
  if (current[field] > 0) close(sum(all.map((r) => r.share)), 1)
}

test("the synthetic data is the same on every run", () => {
  const again = buildSyntheticRecords()
  assert.equal(again.length, records.length)
  assert.equal(JSON.stringify(again), JSON.stringify(records))
})

test("the data has 45 stores, 12 countries, 3 regions, 6 products and 5 payment methods", () => {
  const distinct = (k: keyof (typeof records)[number]) => new Set(records.map((r) => r[k])).size
  assert.deepEqual(
    [distinct("store"), distinct("country"), distinct("region"), distinct("product"), distinct("payment"), distinct("date")],
    [45, 12, 3, 6, 5, 60]
  )
})

test("the retail recipe is valid", () => {
  assert.deepEqual(recipeProblems(recipe, fields), [])
})

test("every view, the series panel and the ranking add up to the KPI total", () => {
  for (const filter of filters) assertTotalsAgree(model, filter)
})

test("KPIs use only current-period rows, deltas only previous-period rows", () => {
  const { current, previous } = data.periods
  const inRange = (d: string, p: { from: string; to: string }) => d >= p.from && d <= p.to
  const filter = filters[2]
  const keep = (r: (typeof records)[number]) => r.region === filter.value && filter.series.has(r.product)
  const salesIn = (p: { from: string; to: string }) =>
    sum(records.filter((r) => inRange(r.date, p) && keep(r)).map((r) => Number(r.sales)))
  const kpis = model.kpis(filter)
  close(kpis.current.sales, salesIn(current))
  close(kpis.previous.sales, salesIn(previous))
})

test("ratio KPIs are sum / sum of the filtered rows", () => {
  const rows = records.filter((r) => r.date >= data.periods.current.from && r.region === "Europe")
  const s = sum(rows.map((r) => Number(r.sales)))
  const t = sum(rows.map((r) => Number(r.transactions)))
  const u = sum(rows.map((r) => Number(r.units)))
  const { current } = model.kpis(filters[1])
  const [, ticket, units] = recipe.kpis
  close(kpiValue(ticket, current) ?? NaN, s / t)
  close(kpiValue(units, current) ?? NaN, u / t)
})

test("the retail views have the expected buckets", () => {
  const count = (id: string, filter: Filter) => model.buckets(recipe.views.find((v) => v.id === id)!, filter).length
  assert.equal(count("day", filters[0]), 30)
  assert.equal(count("weekday", filters[0]), 7)
  assert.equal(count("hour", filters[0]), 14)
  assert.equal(count("store", filters[0]), 45)
  assert.equal(count("store", filters[1]), 15)
  assert.equal(count("payment", filters[0]), 5)
})

test("one query per grouping field, shared by views and the ranking", () => {
  const names = Object.keys(buildQueries(recipe, data.periods)).sort()
  assert.deepEqual(names, ["base", "group:hour", "group:payment", "group:store|country", "previous"])
})

// A different reading of the same rows: payment methods as colors, countries
// ranked, no filter tabs, a count as the main measure. Proves nothing in the
// model depends on the retail recipe.
const other: Recipe = {
  ...recipe,
  data: {
    date: "date",
    periodDays: 14,
    measure: { field: "transactions", format: "count" },
    series: "payment",
    ranking: { field: "country", detail: "region" },
  },
  kpis: [
    { id: "unitsPerSale", formula: { divide: ["units", "transactions"] }, format: "decimal", good: "down" },
    { id: "transactions", formula: { sum: "units" }, format: "count" },
  ],
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "region" },
    { id: "payment", form: "bubbles", by: { field: "product" } },
  ],
}

test("a different recipe on the same rows is valid and its numbers agree", async () => {
  assert.deepEqual(recipeProblems(other, fields), [])
  const m = await modelFor(other)
  assert.equal(m.filterValues.length, 0)
  assert.deepEqual([...m.series].sort(), ["Card", "Cash", "Gift card", "Mobile", "Voucher"])
  assert.equal(m.buckets(other.views[0], { value: null, series: new Set(m.series) }).length, 14)
  for (const series of [new Set(m.series), new Set(m.series.slice(0, 2))]) assertTotalsAgree(m, { value: null, series })
})

test("past the limits, series and buckets fold into Other and totals still agree", async () => {
  const wide: Recipe = {
    ...recipe,
    data: { ...recipe.data, series: "country", filter: "region", ranking: { field: "store" } },
    views: [
      { id: "day", form: "bars", by: { date: "day" } },
      { id: "store", form: "bubbles", by: { field: "store" } },
    ],
  }
  assert.deepEqual(recipeProblems(wide, fields), [])
  const m = await modelFor(wide)
  assert.equal(m.series.length, LIMITS.series)
  assert.equal(m.series.at(-1), OTHER)
  const all: Filter = { value: null, series: new Set(m.series) }
  const bubbles = m.buckets(wide.views[1], all)
  assert.equal(bubbles.length, LIMITS.buckets.bubbles)
  assert.equal(bubbles.at(-1)?.id, OTHER)
  assertTotalsAgree(m, all)
  assertTotalsAgree(m, { value: "Asia", series: new Set(m.series.slice(1)) })
})

test("past 4 filter values, the top 3 get tabs and Other selects the rest; tabs add up to All", async () => {
  const byCountry: Recipe = { ...recipe, data: { ...recipe.data, filter: "country" } }
  assert.deepEqual(recipeProblems(byCountry, fields), [])
  const m = await modelFor(byCountry)
  assert.equal(m.filterValues.length, LIMITS.filterValues)
  assert.equal(m.filterValues.at(-1), OTHER)
  const field = byCountry.data.measure.field
  const total = (value: string | null) => m.kpis({ value, series: new Set(m.series) }).current[field]
  close(sum(m.filterValues.map(total)), total(null))
  const rows = m.data.rows.base
  const countries = new Set(rows.map((r) => String(r.country)))
  assert.equal(countries.size, 12)
  for (const value of m.filterValues) assertTotalsAgree(m, { value, series: new Set(m.series) })
})

test("bars keep every bucket in order, past the limit too", async () => {
  const many: Recipe = {
    ...recipe,
    views: [
      { id: "day", form: "bars", by: { date: "day" } },
      { id: "store", form: "bars", by: { field: "store" } },
    ],
  }
  const m = await modelFor(many)
  const bars = m.buckets(many.views[1], { value: null, series: new Set(m.series) })
  assert.equal(bars.length, 45)
  assert.ok(bars.length > LIMITS.buckets.bars)
  assert.ok(!bars.some((b) => b.id === OTHER))
  assert.deepEqual(bars.map((b) => b.id), [...bars.map((b) => b.id)].sort((a, b) => a.localeCompare(b)))
})

test("folded buckets do not change when series are unchecked", async () => {
  const wide: Recipe = { ...recipe, views: [recipe.views[0], { id: "store", form: "bubbles", by: { field: "store" } }] }
  const m = await modelFor(wide)
  const ids = (series: Set<string>) => m.buckets(wide.views[1], { value: null, series }).map((b) => b.id).sort()
  assert.deepEqual(ids(new Set(m.series)), ids(new Set([m.series[3]])))
})

test("a field used twice in a query is asked for once", () => {
  const twice: Recipe = { ...recipe, data: { ...recipe.data, ranking: { field: "store", detail: "region" } } }
  for (const q of Object.values(buildQueries(twice, data.periods))) {
    const names = (q.dimensions ?? []).map((d) => d.field)
    assert.equal(new Set(names).size, names.length, q.name)
  }
})

test("recipe problems are found", () => {
  const bad: Recipe = {
    ...recipe,
    data: { ...recipe.data, periodDays: 120, filter: "product", ranking: { field: "product" } },
    kpis: [...recipe.kpis, recipe.kpis[0]],
    views: [
      { id: "day", form: "treemap", by: { date: "day" } },
      { id: "hour", form: "bars", by: { field: "hour", label: "hour" } },
      { id: "store", form: "bars", by: { field: "product" }, detail: "country" },
      { id: "weekday", form: "bubbles", by: { field: "product" } },
      { id: "payment", form: "bubbles", by: { field: "nope" } },
    ],
  }
  const problems = recipeProblems(bad, fields).join("\n")
  for (const expected of [
    "periodDays",
    "data.filter and data.series",
    "data.ranking must not be the series",
    "kpis: 2 to 3 KPIs",
    "kpis: each id once",
    'needs form "bars"',
    'label "hour" needs order "number"',
    "grouping by the series field",
    "detail is for treemap views only",
    "grouping by the filter field",
    '"nope" is not a field',
  ])
    assert.ok(problems.includes(expected), `missing: ${expected}\n${problems}`)
})
