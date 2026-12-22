import assert from "node:assert/strict"
import { test } from "node:test"

import { knockoutData, left, moves, nextPart, places } from "./knockout.ts"
import { ShowcaseModel } from "./model.ts"
import type { Recipe } from "../recipe.types.ts"

const towers = [{ values: [80, 10, 10] }, { values: [30, 30, 20] }, { values: [5, 30, 25] }]

test("a part that is out leaves every tower, and they are ranked by what is left", () => {
  const out = new Set([0])
  assert.deepEqual(towers.map((o) => left(o, out)), [20, 50, 55])
  assert.deepEqual(places(towers, out), [2, 1, 0])
  assert.deepEqual(places(towers, new Set()), [0, 1, 2])
})

test("the largest climb and the largest fall are named; nothing when all keep their places", () => {
  assert.deepEqual(moves(towers, new Set([0])), { up: { tower: 2, from: 2, to: 0 }, down: { tower: 0, from: 0, to: 2 } })
  assert.deepEqual(moves(towers, new Set([2])), { up: null, down: null })
})

test("the next part is the one that stirs the places most, and the last one stays", () => {
  const all = { sums: [115, 70, 55] }
  assert.equal(nextPart(all, towers, 3, new Set()), 0)
  assert.equal(nextPart(all, towers, 3, new Set([0, 1])), null)
})

const recipe: Recipe = {
  layout: "knockout",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }, { id: "tags", form: "bars", by: { field: "tag" } }],
  kpis: [],
}

test("towers hold every part; a field that holds one part each is no scene", () => {
  const row = (store: string, kind: string, v: number) => ({ store, kind, tag: `${kind}!`, v })
  const split = [row("a", "x", 60), row("a", "y", 40), row("b", "x", 80), row("b", "z", 50), row("c", "y", 20), row("c", "z", 5)]
  const data = { asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: split, previous: [], groups: {}, previousGroups: {}, split, previousSplit: [] } }
  const all = knockoutData(new ShowcaseModel(data as never, recipe))!
  assert.deepEqual(all.parts, ["x", "y", "z"])
  assert.deepEqual([all.sums, all.total], [[140, 60, 55], 255])
  assert.deepEqual(all.scenes.map((s) => s.id), ["stores"])
  assert.deepEqual(all.scenes[0].towers.map((o) => [o.id, o.total]), [["b", 130], ["a", 100], ["c", 25]])
})
