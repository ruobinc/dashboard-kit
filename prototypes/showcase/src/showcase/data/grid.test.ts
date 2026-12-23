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

test("a change that one of them made is not called common, and of two alike neither is named", () => {
  const says = (...changes: number[]) => verdict(changes.map((change) => ({ cells: [{ now: 0, was: 0, change }] })), 0).says
  // All went up, but one did nearly all of it.
  assert.equal(says(1000, 1, 1, 1), "one")
  assert.equal(says(6, 2, 2, 1), "one")
  assert.equal(says(5, 2, 2, 1), "shared")
  // Three of four went up, and the fourth took most of it back.
  assert.equal(says(2, 2, 1, -4), "mixed")
  assert.equal(says(4, 3, 3, -4), "shared")
  assert.equal(says(10, 10, -19), "mixed")
  assert.equal(says(10, 7, -5), "mixed")
  assert.equal(says(10, 6, -5), "one")
  // Three quarters are enough, less is not.
  assert.equal(says(3, 3, 3, -1), "shared")
  assert.equal(says(3, 3, 3, -1, -1), "mixed")
})

test("with more things than stand there, the pace is still that of all of them", () => {
  const stores = Array.from({ length: 20 }, (_, i) => `s${String(i).padStart(2, "0")}`)
  const grid = make(stores.flatMap((s, i) => [row(s, "n", "x", 200 - i), row(s, "n", "y", 10)]), stores.flatMap((s, i) => [row(s, "n", "x", i < 16 ? 100 : 500), row(s, "n", "y", 10)]))!
  const [s] = grid.scenes
  assert.deepEqual([s.things.length, s.of], [16, 20])
  const [now, before] = [stores.reduce((a, _, i) => a + 200 - i, 0), 16 * 100 + 4 * 500]
  assert.equal(grid.pace.get("x"), now / before - 1)
  const x = s.parts.findIndex((p) => p.id === "x")
  assert.deepEqual(apart(grid, s, 0, x), { shared: 100 * (now / before - 1), own: 100 - 100 * (now / before - 1) })
  // So what is their own does not add up to nothing here: those that shrank are not on the screen.
  assert.ok(s.things.reduce((a, _, i) => a + apart(grid, s, i, x).own, 0) > 0)
})

test("a part that was not there before has no pace: all of it is a thing's own", () => {
  const grid = make(now, was.filter((r) => r.kind !== "y"))!
  const [s] = grid.scenes
  const y = s.parts.findIndex((p) => p.id === "y")
  assert.equal(grid.pace.get("y"), 0)
  assert.deepEqual(apart(grid, s, 0, y), { shared: 0, own: 40 })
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

test("an amount below zero in the period before keeps the layout out, as one in this period does", () => {
  const model = (before: object[]) =>
    new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: now, previous: was, groups: {}, previousGroups: {}, split: now, previousSplit: before } } as never, recipe)
  const below = (before: object[]) => model(before).dataProblems().errors.some((e) => e.includes("below zero"))
  assert.equal(below(was), false)
  assert.equal(below([...was, row("c", "s", "y", -5)]), true)
})

test("nothing to compare with, no picture", () => {
  assert.equal(make(now, []), null)
  assert.equal(make(was, was), null)
})
