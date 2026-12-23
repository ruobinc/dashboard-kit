import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { apart, gridData, leading, standouts, verdict } from "./grid.ts"
import { OTHER, ShowcaseModel } from "./model.ts"

const recipe: Recipe = {
  layout: "town",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
const row = (store: string, region: string, kind: string, v: number) => ({ store, region, kind, v })
const make = (now: object[], was: object[]) =>
  gridData(
    new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: now, previous: was, groups: {}, previousGroups: {}, split: now, previousSplit: was } } as never, recipe),
    "town"
  )
const was = [row("a", "n", "x", 100), row("a", "n", "y", 50), row("b", "n", "x", 40), row("b", "n", "y", 50), row("c", "s", "x", 60), row("c", "s", "z", 10)]
const now = [row("a", "n", "x", 130), row("a", "n", "y", 40), row("b", "n", "x", 50), row("b", "n", "y", 60), row("c", "s", "x", 70), row("c", "s", "y", 5)]

test("every thing by every part, and both ways of adding come to the same", () => {
  const { scenes, change } = make(now, was)!
  const [s] = scenes
  assert.equal(s.id, "stores")
  assert.deepEqual(s.things.map((o) => o.id), ["a", "b", "c"])
  assert.deepEqual(s.parts.map((p) => [p.id, p.change]), [["x", 50], ["y", 5], [OTHER, -10]])
  assert.deepEqual(s.things[0].cells.map((c) => c.change), [30, -10, 0])
  assert.equal(s.things.reduce((a, o) => a + o.change, 0), change)
  assert.equal(s.parts.reduce((a, p) => a + p.change, 0), change)
  // The stores lie in regions: those are the groups.
  assert.deepEqual(s.roots, ["n", "s"])
  assert.deepEqual(s.things.map((o) => o.root), [0, 0, 1])
})

test("a change is common to most, the work of one, or neither", () => {
  const things = (...changes: number[]) => changes.map((change) => ({ cells: [{ now: 0, was: 0, change }] }))
  assert.deepEqual(verdict(things(5, 4, 3, -1), 0), { way: 1, count: 3, of: 4, top: 0, says: "shared" })
  assert.equal(verdict(things(-1, 20, 2, -3), 0).says, "one")
  assert.deepEqual(verdict(things(4, -9, 3, -8, -7, 2), 0), { way: -1, count: 3, of: 6, top: 1, says: "mixed" })
  assert.equal(verdict(things(4, -4), 0).way, 0)
})

test("what is common is the growth of the part everywhere, and the rest is a thing's own", () => {
  const grid = make(now, was)!
  const [s] = grid.scenes
  // x grew from 200 to 250.
  assert.deepEqual(apart(grid, s, 0, 0), { shared: 25, own: 5 })
  // Each part's own changes add up to nothing: they are what differs.
  for (const [part] of s.parts.entries()) assert.ok(Math.abs(s.things.reduce((a, _, i) => a + apart(grid, s, i, part).own, 0)) < 1e-9)
  assert.deepEqual(standouts(grid, s, 1).map((o) => [o.thing, o.part]), [[0, 1]])
})

test("a bundle is named only when there is nothing else", () => {
  assert.equal(leading([{ id: OTHER, change: 90 }, { id: "x", change: -3 }, { id: "y", change: 2 }]), 1)
  assert.equal(leading([{ id: OTHER, change: 90 }]), 0)
})

test("nothing to compare with, no picture", () => {
  assert.equal(make(now, []), null)
  assert.equal(make(was, was), null)
})
