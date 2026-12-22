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
