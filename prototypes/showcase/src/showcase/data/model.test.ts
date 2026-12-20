import assert from "node:assert/strict"
import { test } from "node:test"

import { runQuery } from "../../lib/data/csv.ts"
import { showcaseCsvFields } from "../../lib/data/fields.ts"
import type { DataSource } from "../../lib/data/types.ts"
import { averageTicket, ShowcaseModel, sum, unitsPerSale, VIEWS, type Filter } from "./model.ts"
import { loadShowcase } from "./queries.ts"
import { buildSyntheticRecords } from "./synthetic.ts"

const records = buildSyntheticRecords()
const source: DataSource = { query: async (q) => runQuery(records, q, showcaseCsvFields) }
const data = await loadShowcase(source)
assert.ok(data)
const model = new ShowcaseModel(data)

const filters: Filter[] = [
  { region: null, products: new Set(model.products) },
  { region: "Europe", products: new Set(model.products) },
  { region: "Asia", products: new Set(model.products.slice(0, 3)) },
  { region: null, products: new Set([model.products[4]]) },
  { region: "Americas", products: new Set() },
]

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`)

test("the synthetic data is the same on every run", () => {
  const again = buildSyntheticRecords()
  assert.equal(again.length, records.length)
  assert.deepEqual(again[0], records[0])
  assert.deepEqual(again.at(-1), records.at(-1))
  assert.equal(JSON.stringify(again), JSON.stringify(records))
})

test("the data has 45 stores, 12 countries, 3 regions, 6 products and 5 payment methods", () => {
  const distinct = (k: keyof (typeof records)[number]) => new Set(records.map((r) => r[k])).size
  assert.deepEqual(
    [distinct("store"), distinct("country"), distinct("region"), distinct("product"), distinct("payment"), distinct("date")],
    [45, 12, 3, 6, 5, 60]
  )
})

test("every view, the product mix and the ranking add up to the KPI total", () => {
  for (const filter of filters) {
    const { current } = model.kpis(filter)
    for (const view of VIEWS) close(sum(model.buckets(view, filter).map((b) => sum(b.values))), current.sales)
    const mix = model.mix(filter)
    close(sum(mix.filter((m) => m.selected).map((m) => m.sales)), current.sales)
    if (current.sales > 0) close(sum(mix.map((m) => m.share ?? 0)), 1)
    const all = model.ranking(filter, 100)
    if (current.sales > 0) close(sum(all.map((r) => r.share)), 1)
  }
})

test("KPIs use only current-period rows, deltas only previous-period rows", () => {
  const { current, previous } = data.periods
  const inRange = (d: string, p: { from: string; to: string }) => d >= p.from && d <= p.to
  const filter = filters[2]
  const keep = (r: (typeof records)[number]) => r.region === filter.region && filter.products.has(r.product)
  const salesIn = (p: { from: string; to: string }) =>
    sum(records.filter((r) => inRange(r.date, p) && keep(r)).map((r) => Number(r.sales)))
  const kpis = model.kpis(filter)
  close(kpis.current.sales, salesIn(current))
  close(kpis.previous.sales, salesIn(previous))
})

test("ratio KPIs are sum / sum of the filtered rows", () => {
  const filter = filters[1]
  const rows = records.filter((r) => r.date >= data.periods.current.from && r.region === "Europe")
  const s = sum(rows.map((r) => Number(r.sales)))
  const t = sum(rows.map((r) => Number(r.transactions)))
  const u = sum(rows.map((r) => Number(r.units)))
  const { current } = model.kpis(filter)
  close(averageTicket(current) ?? NaN, s / t)
  close(unitsPerSale(current) ?? NaN, u / t)
})

test("the day view has all 30 days and the weekday view all 7 days", () => {
  assert.equal(model.buckets("day", filters[0]).length, 30)
  assert.equal(model.buckets("weekday", filters[0]).length, 7)
  assert.equal(model.buckets("hour", filters[0]).length, 14)
  assert.equal(model.buckets("store", filters[0]).length, 45)
  assert.equal(model.buckets("store", filters[1]).length, 15)
  assert.equal(model.buckets("payment", filters[0]).length, 5)
})
