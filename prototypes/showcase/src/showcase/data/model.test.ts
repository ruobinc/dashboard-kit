import assert from "node:assert/strict"
import { test } from "node:test"

import { runQuery } from "../../lib/data/csv.ts"
import type { DataSource } from "../../lib/data/types.ts"
import { LIMITS, recipeProblems, summingNotes, type Recipe } from "../recipe.types.ts"
import { kpiValue, NET, OTHER, ShowcaseModel, sum, type Filter } from "./model.ts"
import { buildQueries, loadShowcase, monthPeriodsFrom } from "./queries.ts"
import { buildSyntheticRecords, RETAIL_FIELDS } from "./synthetic.ts"

// These tests run the engine on the synthetic retail rows with their own copy of
// the retail recipe, so they do not depend on the data set the screen shows now
// (src/showcase/recipe.ts and fields.ts change per data set; the examples have
// their own test in scripts/examples.test.mjs).

const records = buildSyntheticRecords()
const source: DataSource = { query: async (q) => runQuery(records, q, RETAIL_FIELDS) }
const fields = Object.keys(RETAIL_FIELDS)

const recipe: Recipe = {
  look: "editorial-paper",
  data: {
    date: "date",
    periodDays: 28,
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
  assert.equal(count("day", filters[0]), 28)
  assert.equal(count("weekday", filters[0]), 7)
  assert.equal(count("hour", filters[0]), 14)
  assert.equal(count("store", filters[0]), 45)
  assert.equal(count("store", filters[1]), 15)
  assert.equal(count("payment", filters[0]), 5)
})

test("one query per grouping field, shared by views and the ranking", () => {
  const names = Object.keys(buildQueries(recipe, data.periods)).sort()
  assert.deepEqual(names, ["base", "group:hour", "group:payment", "group:store|country", "previous", "previousDays"])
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
    "detail is for treemap and beeswarm views only",
    "grouping by the filter field",
    '"nope" is not a field',
  ])
    assert.ok(problems.includes(expected), `missing: ${expected}\n${problems}`)
})

test("the new forms' recipe problems are found", () => {
  const bad: Recipe = {
    ...recipe,
    views: [
      { id: "day", form: "calendar", by: { date: "weekday" } },
      { id: "hour", form: "calendar", by: { field: "hour" } },
      { id: "store", form: "beeswarm", by: { field: "store", order: "name" } },
      { id: "payment", form: "dumbbell", by: { field: "payment" }, detail: "country" },
    ],
  }
  const problems = recipeProblems(bad, fields).join("\n")
  for (const expected of [
    'views[0] (day): form "calendar" needs { date: "day" }',
    'views[1] (hour): form "calendar" needs { date: "day" }',
    "views[2] (store): a beeswarm places by value; leave out order",
    "views[3] (payment): detail is for treemap and beeswarm views only",
  ])
    assert.ok(problems.includes(expected), `missing: ${expected}\n${problems}`)
  const good: Recipe = {
    ...recipe,
    views: [
      { id: "day", form: "calendar", by: { date: "day" } },
      { id: "store", form: "beeswarm", by: { field: "store" }, detail: "country" },
      { id: "payment", form: "waffle", by: { field: "payment" } },
      { id: "hour", form: "dumbbell", by: { field: "country" } },
    ],
  }
  assert.deepEqual(recipeProblems(good, fields), [])
})

const newForms: Recipe = {
  ...recipe,
  views: [
    { id: "day", form: "calendar", by: { date: "day" } },
    { id: "store", form: "beeswarm", by: { field: "store" }, detail: "country" },
    { id: "payment", form: "waffle", by: { field: "payment" } },
    { id: "hour", form: "dumbbell", by: { field: "country" } },
  ],
}
const formsModel = await modelFor(newForms)

test("new forms: the totals agree with the KPI under every filter", () => {
  for (const f of filters) {
    const kpi = formsModel.kpis(f).current.sales
    for (const v of newForms.views) assert.ok(Math.abs(sum(formsModel.buckets(v, f).flatMap((b) => b.values)) - kpi) < 1e-6, `${v.id}`)
  }
})

test("a dumbbell's previous values add up to the previous period", () => {
  const view = newForms.views[3]
  for (const f of filters) {
    const buckets = formsModel.buckets(view, f)
    assert.ok(buckets.every((b) => b.previous?.length === formsModel.series.length))
    const previous = sum(buckets.flatMap((b) => b.previous ?? []))
    assert.ok(Math.abs(previous - formsModel.kpis(f).previous.sales) < 1e-6)
  }
  // Other views carry no previous values.
  assert.ok(formsModel.buckets(newForms.views[1], filters[0]).every((b) => b.previous === undefined))
})

// Bridge (stop L) ---------------------------------------------------------------

const bridgeRecipe: Recipe = {
  ...recipe,
  views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "product", form: "bridge", by: { field: "product" } },
    { id: "store", form: "bridge", by: { field: "store" } },
  ],
}
const bridgeModel = await modelFor(bridgeRecipe)
const changeOf = (b: { values: number[]; previous?: number[] }) => sum(b.values) - sum(b.previous ?? [])

test("a bridge orders changes from the largest rise to the largest fall and ends in the net change", () => {
  for (const f of filters) {
    for (const view of bridgeRecipe.views.slice(1)) {
      const buckets = bridgeModel.buckets(view, f)
      const net = buckets.at(-1)!
      assert.equal(net.id, NET)
      const steps = buckets.slice(0, -1)
      const head = steps.filter((b) => b.id !== OTHER)
      for (let i = 1; i < head.length; i++) assert.ok(changeOf(head[i - 1]) >= changeOf(head[i]), `${view.id} order`)
      if (steps.some((b) => b.id === OTHER)) assert.equal(steps.at(-1)!.id, OTHER)
      // The net bar is the sum of the steps, now and before, and the KPI totals.
      const k = bridgeModel.kpis(f)
      assert.ok(Math.abs(sum(net.values) - k.current.sales) < 1e-6)
      assert.ok(Math.abs(sum(net.previous ?? []) - k.previous.sales) < 1e-6)
      assert.ok(Math.abs(changeOf(net) - sum(steps.map(changeOf))) < 1e-6)
    }
  }
})

test("a bridge folds the smallest changes, not the smallest totals", () => {
  const all = filters[0]
  const buckets = bridgeModel.buckets(bridgeRecipe.views[2], all).slice(0, -1)
  assert.equal(buckets.length, LIMITS.buckets.bridge)
  const kept = new Set(buckets.filter((b) => b.id !== OTHER).map((b) => b.id))
  assert.ok(buckets.some((b) => b.id === OTHER), "more stores than the limit fold into Other")
  // Each store's change from the raw rows: every kept store moved at least as much as any folded one.
  const move = new Map<string, number>()
  for (const r of bridgeModel.data.rows.groups.store) move.set(String(r.store), (move.get(String(r.store)) ?? 0) + Number(r.sales))
  for (const r of bridgeModel.data.rows.previousGroups.store) move.set(String(r.store), (move.get(String(r.store)) ?? 0) - Number(r.sales))
  const keptMoves = [...move].filter(([id]) => kept.has(id)).map(([, d]) => Math.abs(d))
  const foldedMoves = [...move].filter(([id]) => !kept.has(id)).map(([, d]) => Math.abs(d))
  assert.ok(Math.min(...keptMoves) >= Math.max(...foldedMoves))
})

test("a bridge may group by the series field; other forms may not", () => {
  assert.deepEqual(recipeProblems(bridgeRecipe, fields), [])
  const bad: Recipe = { ...recipe, views: [recipe.views[0], { id: "p", form: "dumbbell", by: { field: "product" } }] }
  assert.ok(recipeProblems(bad, fields).some((p) => p.includes("grouping by the series field")))
  const dated: Recipe = { ...recipe, views: [recipe.views[0], { id: "p", form: "bridge", by: { date: "day" } }] }
  assert.ok(recipeProblems(dated, fields).some((p) => p.includes('a date grouping needs form "bars" or "calendar"')))
})

test("a beeswarm never folds into Other, and its size limits are checked", async () => {
  const swarm = formsModel.buckets(newForms.views[1], filters[0])
  assert.ok(!swarm.some((b) => b.id === OTHER))
  assert.equal(swarm.length, new Set(data.rows.groups["store|country"].map((r) => r.store)).size)
  const few = await modelFor({ ...recipe, views: [recipe.views[0], { id: "payment", form: "beeswarm", by: { field: "payment" } }] })
  assert.ok(few.dataProblems().notes.some((n) => n.includes("only 5 things in a beeswarm")))
  assert.deepEqual(formsModel.dataProblems().errors, [])
})

// Monthly data ------------------------------------------------------------------

// One snapshot row per month (on the 1st) × team × level, 24 months to 2026-12-01:
// what an HR export looks like. Hires vary by month; headcount is a stock.
const MONTHLY_FIELDS = { date: "date", team: "team", level: "level", hires: "hires", headcount: "headcount" }
const monthlyRecords = Array.from({ length: 24 }, (_, i) => {
  const d = new Date(Date.UTC(2025, i, 1)).toISOString().slice(0, 10)
  return ["A", "B", "C"].flatMap((team, t) =>
    ["Junior", "Senior"].map((level, l) => ({ date: d, team, level, hires: String(1 + ((i + t + l) % 4)), headcount: String(40 + t * 10 + l * 5) }))
  )
}).flat()
const monthlySource: DataSource = { query: async (q) => runQuery(monthlyRecords, q, MONTHLY_FIELDS) }
const monthly: Recipe = {
  look: "editorial-paper",
  data: { date: "date", periodMonths: 12, measure: { field: "hires", format: "count" }, series: "level", ranking: { field: "team" } },
  kpis: [
    { id: "hires", formula: { sum: "hires" }, format: "count" },
    { id: "hireRate", formula: { divide: ["hires", "headcount"] }, format: "percent" },
  ],
  views: [
    { id: "month", form: "bars", by: { date: "month" } },
    { id: "team", form: "bars", by: { field: "team", order: "size" } },
  ],
}

async function monthlyModel(r: Recipe) {
  const d = await loadShowcase(monthlySource, r)
  assert.ok(d)
  return new ShowcaseModel(d, r)
}

test("month periods are whole calendar months", () => {
  assert.deepEqual(monthPeriodsFrom("2026-03-01", 12), {
    current: { from: "2025-04-01", to: "2026-03-31" },
    previous: { from: "2024-04-01", to: "2025-03-31" },
  })
  // February and 31-day months never put two monthly dates in one month or none in another.
  const p = monthPeriodsFrom("2026-02-28", 3)
  assert.deepEqual(p.current, { from: "2025-12-01", to: "2026-02-28" })
  assert.deepEqual(p.previous, { from: "2025-09-01", to: "2025-11-30" })
})

test("a monthly recipe shows one bar per month, and its totals agree", async () => {
  assert.deepEqual(recipeProblems(monthly, Object.keys(MONTHLY_FIELDS)), [])
  const m = await monthlyModel(monthly)
  assert.deepEqual(m.dataProblems().errors, [])
  const all: Filter = { value: null, series: new Set(m.series) }
  const months = m.buckets(monthly.views[0], all)
  assert.equal(months.length, 12)
  assert.equal(months[0].id, "2026-01")
  assert.equal(months.at(-1)!.id, "2026-12")
  const kpis = m.kpis(all)
  const hires = monthlyRecords.filter((r) => r.date >= "2026-01-01").reduce((a, r) => a + Number(r.hires), 0)
  const before = monthlyRecords.filter((r) => r.date < "2026-01-01").reduce((a, r) => a + Number(r.hires), 0)
  assert.equal(kpis.current.hires, hires)
  assert.equal(kpis.previous.hires, before)
  assert.equal(sum(months.map((b) => sum(b.values))), hires)
})

test("a day period on monthly data fails rule 10", async () => {
  const daily: Recipe = { ...monthly, data: { ...monthly.data, periodMonths: undefined, periodDays: 30 }, views: [
    { id: "day", form: "bars", by: { date: "day" } },
    { id: "team", form: "bars", by: { field: "team" } },
  ] }
  assert.deepEqual(recipeProblems(daily, Object.keys(MONTHLY_FIELDS)), [])
  const errors = (await monthlyModel(daily)).dataProblems().errors.join("\n")
  assert.match(errors, /not daily/)
})

test("a weekday view needs periodDays in whole weeks", () => {
  const weekday = { id: "weekday", form: "bars", by: { date: "weekday" } } as const
  const monthlyWeekday: Recipe = { ...monthly, views: [...monthly.views, weekday] }
  assert.match(recipeProblems(monthlyWeekday, Object.keys(MONTHLY_FIELDS)).join("\n"), /\{ date: "weekday" \} needs periodDays: months/)
  const thirty: Recipe = { ...recipe, data: { ...recipe.data, periodDays: 30 } }
  assert.match(recipeProblems(thirty, fields).join("\n"), /needs periodDays 7, 14, 21 or 28: in 30 days/)
  for (const days of [7, 14, 21, 28]) assert.deepEqual(recipeProblems({ ...recipe, data: { ...recipe.data, periodDays: days } }, fields), [])
})

test("with whole weeks, every weekday bucket sums the same number of days", () => {
  const all: Filter = { value: null, series: new Set(model.series) }
  const days = model.buckets(recipe.views[0], all).map((b) => new Date(`${b.id}T00:00:00Z`).getUTCDay())
  const counts = new Map<number, number>()
  for (const d of days) counts.set(d, (counts.get(d) ?? 0) + 1)
  assert.deepEqual([...new Set(counts.values())], [4])
})

test("a weekday view over missing dates is noted", async () => {
  assert.doesNotMatch(model.dataProblems().notes.join("\n"), /dates per weekday/)
  const missing = data.periods.current.from
  const gap = records.filter((r) => r.date !== missing)
  const d = await loadShowcase({ query: async (q) => runQuery(gap, q, RETAIL_FIELDS) }, recipe)
  assert.match(new ShowcaseModel(d!, recipe).dataProblems().notes.join("\n"), /sums 3 to 4 dates per weekday/)
})

test("missing months fail rule 10", async () => {
  const gap = monthlyRecords.filter((r) => r.date !== "2026-06-01")
  const d = await loadShowcase({ query: async (q) => runQuery(gap, q, MONTHLY_FIELDS) }, monthly)
  assert.match(new ShowcaseModel(d!, monthly).dataProblems().errors.join("\n"), /only 11 of the current 12 months/)
})

test("a month period on daily data that ends mid-month fails rule 10", async () => {
  const r: Recipe = { ...recipe, data: { ...recipe.data, periodDays: undefined, periodMonths: 3 }, views: [
    { id: "day", form: "bars", by: { date: "month" } },
    { id: "store", form: "treemap", by: { field: "store" }, detail: "country" },
  ] }
  const last = records.map((x) => x.date).sort().at(-1)!
  const d = await loadShowcase(source, r)
  const errors = new ShowcaseModel(d!, r).dataProblems().errors.join("\n")
  if (last.slice(8, 10) !== "31" && last.slice(8, 10) !== "30") assert.match(errors, /last month is partial/)
})

test("a previous period that the data covers only in part fails rule 10", async () => {
  const short = monthlyRecords.filter((r) => r.date >= "2025-07-01")
  const d = await loadShowcase({ query: async (q) => runQuery(short, q, MONTHLY_FIELDS) }, monthly)
  assert.match(new ShowcaseModel(d!, monthly).dataProblems().errors.join("\n"), /starts on 2025-07-01, inside the previous 12 months/)
})

test("days without rows at the edges are fine when the data has such gaps inside, and are noted", async () => {
  // Every day of two years but the New Year's Days, Mondays (closed) and the last two days: the data runs from 2024-01-02 to 2025-12-29.
  const days = Array.from({ length: 731 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)))
  const open = days.filter((d) => d.getUTCDay() !== 1 && d.toISOString().slice(5, 10) !== "01-01").map((d) => d.toISOString().slice(0, 10))
  const rows = (dates: string[]) => dates.flatMap((date) => monthlyRecords.filter((r) => r.date === "2026-06-01").map((r) => ({ ...r, date })))
  const problems = async (dates: string[]) => {
    const d = await loadShowcase({ query: async (q) => runQuery(rows(dates), q, MONTHLY_FIELDS) }, monthly)
    return new ShowcaseModel(d!, monthly).dataProblems()
  }
  const closed = await problems(open.filter((d) => d < "2025-12-31"))
  assert.doesNotMatch(closed.errors.join("\n"), /starts on|ends on/)
  assert.match(closed.notes.join("\n"), /starts on 2024-01-02, not on 2024-01-01/)
  assert.match(closed.notes.join("\n"), /ends on 2025-12-30, not on 2025-12-31/)
  // Longer than the gaps inside: still a part of a month.
  assert.match((await problems(open.filter((d) => d < "2025-12-28"))).errors.join("\n"), /ends on 2025-12-27, inside its month/)
})

test("periods and date groupings must match", () => {
  const f = Object.keys(MONTHLY_FIELDS)
  const both: Recipe = { ...monthly, data: { ...monthly.data, periodDays: 30 } }
  assert.match(recipeProblems(both, f).join("\n"), /exactly one of periodDays, periodWeeks, periodMonths, periodQuarters/)
  const long: Recipe = { ...monthly, data: { ...monthly.data, periodMonths: 24 } }
  assert.match(recipeProblems(long, f).join("\n"), /periodMonths must be a whole number from 3 to 12/)
  const day: Recipe = { ...monthly, views: [{ id: "day", form: "bars", by: { date: "day" } }, monthly.views[1]] }
  assert.match(recipeProblems(day, f).join("\n"), /needs periodDays/)
  const month: Recipe = { ...recipe, views: [{ id: "month", form: "bars", by: { date: "month" } }, ...recipe.views.slice(1)] }
  assert.match(recipeProblems(month, fields).join("\n"), /needs periodMonths/)
  const rest = { ...monthly.data, periodMonths: undefined }
  const quarters: Recipe = { ...monthly, data: { ...rest, periodQuarters: 4 }, views: [{ id: "q", form: "bars", by: { date: "quarter" } }, monthly.views[1]] }
  assert.deepEqual(recipeProblems(quarters, f), [])
  assert.match(recipeProblems({ ...quarters, data: { ...rest, periodWeeks: 13 } }, f).join("\n"), /\{ date: "quarter" \} needs periodQuarters \(use \{ date: "week" \}\)/)
  assert.match(recipeProblems({ ...quarters, data: { ...rest, periodQuarters: 2 } }, f).join("\n"), /periodQuarters must be a whole number from 4 to 8/)
})

test("summing notes catch averages and stock counts, not a stock as a denominator", () => {
  assert.deepEqual(summingNotes(monthly), [])
  const bad: Recipe = {
    ...monthly,
    data: { ...monthly.data, measure: { field: "headcount", format: "count" } },
    kpis: [
      { id: "tenure", formula: { sum: "avgTenureYears" }, format: "decimal" },
      { id: "rate", formula: { divide: ["exits", "avg_salary"] }, format: "decimal" },
    ],
  }
  const notes = summingNotes(bad).join("\n")
  assert.match(notes, /data.measure: "headcount" looks like a count at a point in time/)
  assert.match(notes, /"avgTenureYears" looks like an average/)
  assert.match(notes, /"avg_salary" looks like an average/)
  const perOffice: Recipe = { ...monthly, kpis: [{ id: "x", formula: { divide: ["headcount", "hires"] }, format: "decimal" }, monthly.kpis[0]] }
  assert.match(summingNotes(perOffice).join("\n"), /numerator: "headcount"/)
  // Words inside other words do not count.
  assert.deepEqual(summingNotes({ ...monthly, data: { ...monthly.data, measure: { field: "operations", format: "count" } } }), [])
})

test("the timeline layout needs a long enough period and enough things to race", async () => {
  const timeline: Recipe = { ...recipe, layout: "timeline" }
  assert.deepEqual(recipeProblems(timeline, fields), [])
  const short = recipeProblems({ ...timeline, data: { ...recipe.data, periodDays: 5 } }, fields).join("\n")
  assert.ok(short.includes(`needs a period of at least ${LIMITS.timeline.steps} days`), short)
  const race = recipeProblems({ ...recipe, views: [{ id: "race", form: "race", by: { field: "store" } }, ...recipe.views] }, fields)
  assert.ok(race.some((p) => p.includes('form "race" is the timeline layout')))

  const good = await modelFor(timeline)
  assert.deepEqual(good.dataProblems().errors, [])
  const fewThings: Recipe = { ...timeline, data: { ...timeline.data, ranking: { field: "region" } } }
  const few = await modelFor(fewThings)
  assert.ok(few.dataProblems().errors.some((e) => e.includes('only 3 values of "region"')))
})

test("goal and What-if: recipe rules", () => {
  const base: Recipe = { ...recipe, layout: "timeline" }
  assert.deepEqual(recipeProblems({ ...base, data: { ...base.data, goal: { total: 1_000_000 } }, whatIf: { with: ["transactions"] } }, fields), [])
  const bad = recipeProblems(
    { ...base, data: { ...base.data, goal: { total: -1 } }, whatIf: { with: ["sales", "payment", "nope"] } },
    fields
  ).join("\n")
  for (const expected of ["data.goal.total must be a number above 0", "whatIf.with: the measure always moves", 'whatIf.with: "payment" is in no KPI', '"nope" is not a field'])
    assert.ok(bad.includes(expected), `missing: ${expected}\n${bad}`)
  const goalMoves = recipeProblems(
    { ...base, data: { ...base.data, goal: { field: "transactions" } }, whatIf: { with: ["transactions"] } },
    fields
  ).join("\n")
  assert.ok(goalMoves.includes("a goal never moves with an assumption"), goalMoves)
  const sameAsMeasure = recipeProblems({ ...base, data: { ...base.data, goal: { field: "sales" } } }, fields).join("\n")
  assert.ok(sameAsMeasure.includes("the goal field must be its own column"))
})

test("a goal column is summed like the measure: per thing and in the KPIs, to any step", async () => {
  // The synthetic rows with a goal column: 5% above each row's sales.
  const withGoal = records.map((r) => ({ ...r, salesGoal: String(Math.round(Number(r.sales) * 1.05 * 100) / 100) }))
  const goalFields = { ...RETAIL_FIELDS, salesGoal: "salesGoal" }
  const goalSource: DataSource = { query: async (q) => runQuery(withGoal, q, goalFields) }
  const r: Recipe = { ...recipe, layout: "timeline", data: { ...recipe.data, goal: { field: "salesGoal" } } }
  assert.deepEqual(recipeProblems(r, Object.keys(goalFields)), [])
  const data = await loadShowcase(goalSource, r)
  assert.ok(data)
  const m = new ShowcaseModel(data, r)
  const all: Filter = { value: null, series: new Set(m.series) }
  const t = m.timeline(all)!
  const k = t.kpis(t.last)
  // Rounded to cents per row: within a cent per row of 5% above the sales.
  assert.ok(Math.abs(k.current.salesGoal - k.current.sales * 1.05) < 0.01 * withGoal.length)
  const perThing = t.fieldTotals("salesGoal", t.last)
  close([...perThing.values()].reduce((a, b) => a + b, 0), k.current.salesGoal)
  // Leaving a store out leaves its goal out too.
  const [first] = t.race(t.last, 1)
  close(t.kpis(t.last, { without: first.id }).current.salesGoal, k.current.salesGoal - perThing.get(first.id)!)
})
