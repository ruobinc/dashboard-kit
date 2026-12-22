import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { causesData, mainParts, openingThing, wholes, without } from "./causes.ts"
import { OTHER, ShowcaseModel } from "./model.ts"

test("whole numbers add up to the rounded sum, below zero too", () => {
  assert.deepEqual(wholes([1.4, 1.4, 1.4]), [2, 1, 1])
  assert.deepEqual(wholes([-1.5, 3.7, -0.4]), [-2, 4, 0])
  for (const list of [[0.5, 0.5, 0.5], [-2.2, -2.2, -2.2], [99.9, -0.1, 7.33]]) assert.equal(wholes(list).reduce((a, b) => a + b, 0), Math.round(list.reduce((a, b) => a + b, 0)))
})

const recipe: Recipe = {
  layout: "hops",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
const row = (store: string, region: string, kind: string, v: number) => ({ store, region, kind, v })
const make = (now: object[], was: object[]) =>
  causesData(
    new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: now, previous: was, groups: {}, previousGroups: {}, split: now, previousSplit: was } } as never, recipe)
  )

const now = [row("a", "n", "x", 60), row("a", "n", "y", 40), row("b", "n", "x", 80), row("b", "n", "y", 10), row("c", "s", "y", 20), row("c", "s", "x", 5)]
const was = [row("a", "n", "x", 30), row("a", "n", "y", 45), row("b", "n", "x", 80), row("b", "n", "z", 20), row("c", "s", "y", 25), row("c", "s", "x", 15)]

test("every thing's change is the sum of its parts, a series that is gone among them", () => {
  const all = make(now, was)!
  assert.equal(all.change, 0)
  assert.equal(all.scenes[0].id, "stores")
  const [a, b, c] = all.scenes[0].things
  assert.deepEqual([a, b, c].map((o) => [o.id, o.change]), [["a", 25], ["b", -10], ["c", -15]])
  assert.deepEqual(a.parts.map((p) => [p.id, p.change]), [["x", 30], ["y", -5]])
  // "x" of b did not change and is no part; "z" sold in the period before only.
  assert.deepEqual(b.parts.map((p) => p.change), [10, -20])
  assert.equal(all.scenes[0].rose, 1)
  assert.equal(without(a, new Set([0])), -5)
  assert.deepEqual(mainParts(a), { most: 0, against: 1 })
  assert.deepEqual(mainParts(c), { most: 1, against: null })
})

test("a bundle of small parts is never the reason named, and stands after the named ones", () => {
  const many = (scale: number) => ["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9"].flatMap((s, i) => [row(s, s, "x", scale * (100 + i)), row(s, s, "y", 50), row(s, s, "z", 50 - scale)])
  const scene = make(many(2), many(1))!.scenes.find((s) => s.kind === "series")!
  const { parts, written } = scene.things.find((o) => o.id === "x")!
  assert.equal(parts.at(-1)!.id, OTHER)
  assert.ok(parts.at(-1)!.change > parts[0].change)
  assert.equal(mainParts({ parts, written }).most, 0)
})

test("the screen opens on what moved most the way everything went", () => {
  const { things } = make(now, was)!.scenes[0]
  assert.equal(things[openingThing(things, 1)].id, "a")
  assert.equal(things[openingThing(things, -1)].id, "c")
})

test("nothing to compare with, no picture", () => {
  assert.equal(make(now, []), null)
})
