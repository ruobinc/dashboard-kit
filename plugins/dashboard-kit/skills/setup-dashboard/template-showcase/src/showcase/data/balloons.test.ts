import assert from "node:assert/strict"
import { test } from "node:test"

import { balloonsData, closest, closestUnder, outcome } from "./balloons.ts"
import { ShowcaseModel } from "./model.ts"
import type { Recipe } from "../recipe.types.ts"

const things = [{ now: 100 }, { now: 80 }, { now: 50 }, { now: 45 }]

test("a thing that grows takes the place of those it passes", () => {
  const o = outcome(things, 2, 0.7, 275)
  assert.deepEqual([o.value, o.before, o.after, o.passed], [85, 3, 2, 1])
  assert.equal(o.next?.thing, 0)
  assert.equal(o.next?.growth, 1)
  assert.ok(Math.abs(o.all - 35 / 275) < 1e-9)
})

test("at the top nobody is above it, and unchanged it keeps its place", () => {
  assert.deepEqual([outcome(things, 3, 2, 275).after, outcome(things, 3, 2, 275).next, outcome(things, 3, 2, 275).passed], [1, null, 0])
  assert.deepEqual([outcome(things, 1, 0, 275).after, outcome(things, 1, 0, 275).passed], [2, null])
})

test("a thing that shrinks falls behind the one that passes it", () => {
  const o = outcome(things, 1, -0.4, 275)
  assert.deepEqual([o.after, o.passed], [3, 2])
})

test("the closest race is the one that needs the least growth", () => {
  assert.equal(closest(things, 10), 3)
  assert.equal(closest(things, 3), 1)
  assert.equal(closest([{ now: 5 }, { now: 5 }], 10), null)
})

test("where less is better, the next one below is what counts", () => {
  assert.equal(closestUnder(things, 10), 2)
  const o = outcome(things, 2, 0, 275)
  assert.equal(o.under?.thing, 3)
  assert.ok(Math.abs(o.under!.growth + 0.1) < 1e-9)
  assert.equal(outcome(things, 3, 0, 275).under, null)
})

const recipe: Recipe = {
  layout: "balloons",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
const row = (store: string, region: string, kind: string, v: number) => ({ store, region, kind, v })

test("things take the color of what they belong to, and the largest growth seen is kept", () => {
  const split = [row("a", "n", "x", 60), row("a", "n", "y", 40), row("b", "s", "x", 80), row("c", "n", "z", 50)]
  const previousSplit = [row("a", "n", "x", 80), row("b", "s", "x", 100), row("c", "n", "z", 25)]
  const data = { asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: [], previous: [], groups: {}, previousGroups: {}, split, previousSplit } }
  const { scenes, total } = balloonsData(new ShowcaseModel(data as never, recipe))!
  assert.equal(total, 230)
  const stores = scenes.find((s) => s.kind === "field")!
  assert.deepEqual(stores.things.map((o) => [o.id, o.now, o.color]), [["a", 100, 0], ["b", 80, 1], ["c", 50, 0]])
  assert.deepEqual(stores.colors, ["n", "s"])
  assert.equal(stores.seen, 1)
})
