// Every example data set on every dealt layout: the numbers on the screen against the rows of the CSV, and
// proof that the comparison notices a number that is wrong.

import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"

import { LAYOUTS } from "./deal-looks.mjs"
import { CLAIMS, reconcile } from "./reconcile.mjs"

const root = fileURLToPath(new URL("..", import.meta.url))
const load = (path) => import(pathToFileURL(join(root, path)).href)
const { parseCsv, runQuery } = await load("src/lib/data/csv.ts")
const { loadShowcase } = await load("src/showcase/data/queries.ts")
const { ShowcaseModel } = await load("src/showcase/data/model.ts")
const { buildSyntheticRecords } = await load("src/showcase/data/synthetic.ts")

const dealt = LAYOUTS.filter((l) => l.dealt !== false).map((l) => l.name)

async function example(name) {
  const { recipe } = await load(`examples/${name}/recipe.ts`)
  const { showcaseCsvFields: fields } = await load(`examples/${name}/fields.ts`)
  const csv = join(root, "examples", name, "data.csv")
  const records = existsSync(csv) ? parseCsv(readFileSync(csv, "utf8")) : buildSyntheticRecords()
  return { recipe, fields, records }
}

async function modelFor(layout, { recipe, fields, records }) {
  const own = { ...recipe, layout }
  return new ShowcaseModel(await loadShowcase({ query: async (q) => runQuery(records, q, fields) }, own), own)
}

test("every dealt layout says which numbers it draws", () => {
  assert.deepEqual(dealt.filter((name) => !CLAIMS[name]), [])
})

for (const name of readdirSync(join(root, "examples"))) {
  test(`example ${name}: every layout draws what the rows add up to`, async () => {
    const data = await example(name)
    for (const layout of dealt) {
      const { compared, wrong } = await reconcile(layout, { ...data, model: await modelFor(layout, data) })
      assert.deepEqual(wrong.slice(0, 5), [], layout)
      assert.ok(compared >= 10, `${layout}: only ${compared} numbers compared`)
    }
  })
}

/** The monthly example told in other steps: its months become the dates `dateOf(0)`, `dateOf(1)` … up to `count`, over again when it has fewer. */
async function retold(count, dateOf, period) {
  const data = await example("hr-monthly")
  const column = data.fields.date
  const months = Object.values(Object.groupBy(data.records, (r) => r[column].slice(0, 7)))
  const records = Array.from({ length: count }, (_, i) => months[i % months.length].map((r) => ({ ...r, [column]: dateOf(i) }))).flat()
  const { periodMonths: _, ...rest } = data.recipe.data
  const [unit] = Object.keys(period)
  const views = data.recipe.views.map((v) => (v.by.date ? { ...v, by: { date: { periodWeeks: "week", periodQuarters: "quarter" }[unit] } } : v))
  return { ...data, records, recipe: { ...data.recipe, data: { ...rest, ...period }, views } }
}
const day = (ms) => new Date(ms).toISOString().slice(0, 10)
const others = {
  "weeks, dated by their Mondays": [26, (i) => day(Date.UTC(2025, 5, 30) + i * 7 * 86400000), { periodWeeks: 13 }],
  "weeks, dated by their Sundays": [30, (i) => day(Date.UTC(2025, 5, 29) + i * 7 * 86400000), { periodWeeks: 13 }],
  "quarters, dated by their first day": [16, (i) => day(Date.UTC(2022, 3 * i, 1)), { periodQuarters: 8 }],
  "quarters, dated by their last day": [17, (i) => day(Date.UTC(2022, 3 * i + 3, 0)), { periodQuarters: 8 }],
  "quarters of monthly rows": [48, (i) => day(Date.UTC(2022, i, 1)), { periodQuarters: 7 }],
}
for (const [name, given] of Object.entries(others))
  test(`${name}: every layout draws what the rows add up to`, async () => {
    const data = await retold(...given)
    for (const layout of dealt) {
      const model = await modelFor(layout, data)
      assert.deepEqual(model.dataProblems().errors, [], layout)
      const { compared, wrong } = await reconcile(layout, { ...data, model })
      assert.deepEqual(wrong.slice(0, 5), [], layout)
      assert.ok(compared >= 10, `${layout}: only ${compared} numbers compared`)
    }
  })

test("a row the kit would lose is noticed on every layout", async () => {
  const data = await example("support-desk")
  const last = data.records.reduce((a, r) => (r[data.fields.date] > a ? r[data.fields.date] : a), "")
  // A large row of the last day, in every layout's queries.
  const lost = data.records.filter((r) => r[data.fields.date] === last).sort((a, b) => b[data.fields[data.recipe.data.measure.field]] - a[data.fields[data.recipe.data.measure.field]])[0]
  const kept = data.records.filter((r) => r !== lost)
  for (const layout of dealt) {
    const { wrong } = await reconcile(layout, { ...data, model: await modelFor(layout, { ...data, records: kept }) })
    assert.ok(wrong.length > 0, layout)
  }
})

test("a thing the screen leaves out is noticed, and an average over too few", async () => {
  const data = await example("retail")
  for (const [layout, list] of [["balloons", "things"], ["knockout", "towers"], ["balance", "things"], ["water", "peaks"]]) {
    const model = await modelFor(layout, data)
    const { wrong } = await reconcile(layout, { ...data, model }, root, (kit) => {
      const make = kit[`${layout}Data`]
      return { ...kit, [`${layout}Data`]: (...args) => ({ ...make(...args), scenes: make(...args).scenes.map((s) => ({ ...s, [list]: s[list].slice(1), of: s[list].length - 1 })) }) }
    })
    assert.ok(wrong.some((w) => w.includes("how many")), layout)
    assert.ok(wrong.some((w) => w.includes("all that are shown")), layout)
  }
})

test("a word or a name that does not follow from the rows is noticed", async () => {
  const data = await example("retail")
  // Each breaks one thing the headline says, and leaves the amounts as they are.
  const breaks = [
    ["flow", "the largest loss", (kit) => ({ hardest: (...a) => ({ ...kit.hardest(...a), share: 0.5 }) })],
    ["trail", "the one that turned most", (kit) => ({ wanderer: (things) => (kit.wanderer(things) + 1) % things.length })],
    ["trail", '"', () => ({ turnOf: () => "nothing" })],
    ["dice", "how alike", (kit) => ({ diceData: (m) => ({ ...kit.diceData(m), pairs: kit.diceData(m).pairs.map((row) => row.map((p) => ({ ...p, match: -p.match }))) }) })],
    ["dice", "goes with it best", (kit) => ({ partner: (dice, i) => dice.sides.map((_, j) => j).filter((j) => j !== i && j !== kit.partner(dice, i))[0] })],
    ...["town", "curtain", "cloth"].flatMap((layout) => [
      [layout, '"', (kit) => ({ verdict: (...a) => ({ ...kit.verdict(...a), says: "nothing" }) })],
      [layout, "which way it went", (kit) => ({ verdict: (...a) => ({ ...kit.verdict(...a), way: -kit.verdict(...a).way }) })],
      [layout, "moved most", () => ({ leading: (parts) => parts.length - 1 })],
      [layout, "stands out", (kit) => ({ standouts: (g, s, n) => kit.standouts(g, s, n + 1).slice(1) })],
      [layout, "its pace", (kit) => ({ gridData: (...a) => ({ ...kit.gridData(...a), pace: new Map([...kit.gridData(...a).pace].map(([k, v]) => [k, v + 0.01])) }) })],
    ]),
  ]
  for (const [layout, says, broken] of breaks) {
    const { wrong } = await reconcile(layout, { ...data, model: await modelFor(layout, data) }, root, (kit) => ({ ...kit, ...broken(kit) }))
    assert.ok(wrong.some((w) => w.includes(says)), `${layout}: ${says}`)
  }
})

test("closed days, things that are new or gone, amounts of 0 and more things than fit", async () => {
  const at = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
  const stores = Array.from({ length: 30 }, (_, i) => `s${i}`)
  const records = Array.from({ length: 56 }, (_, d) => d).flatMap((d) =>
    new Date(`${at(d)}T00:00:00Z`).getUTCDay() === 0
      ? []
      : stores.flatMap((store, i) =>
          (i === 3 && d < 28) || (i === 4 && d >= 28)
            ? []
            : ["x", "y", "z"].map((kind, k) => ({ day: at(d), store, region: `r${i % 3}`, kind, v: i === 5 && kind === "x" ? 0 : ((i * 7 + d * (k + 2) + k * 13) % 41) / 4 + i, n: 1 + ((i + d) % 4) }))
        )
  )
  const fields = Object.fromEntries(["day", "store", "region", "kind", "v", "n"].map((f) => [f, f]))
  const recipe = {
    look: "aurora-night",
    data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
    views: [{ id: "stores", form: "bars", by: { field: "store" } }],
    kpis: [{ id: "each", formula: { divide: ["v", "n"] }, format: "decimal" }],
  }
  for (const layout of ["water", "flow", "trail", "dice", "town", "curtain", "cloth"]) {
    const { compared, wrong } = await reconcile(layout, { records, fields, model: await modelFor(layout, { recipe, fields, records }) })
    assert.deepEqual(wrong.slice(0, 5), [], layout)
    assert.ok(compared >= 50, layout)
  }
})
