import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { ShowcaseModel } from "./model.ts"
import { shiftDays } from "./queries.ts"
import { growth, rolling, trailData, turnOf, wanderer } from "./trail.ts"

const recipe: Recipe = {
  layout: "trail",
  look: "aurora-night",
  data: { date: "day", periodDays: 14, measure: { field: "v", format: "count" }, series: "kind", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
/** `of(store, day)`: the amount of a store on a day, 0–27; the period starts on day 14. */
const make = (stores: string[], of: (store: string, day: number) => number) => {
  const rows = stores.flatMap((store) => Array.from({ length: 28 }, (_, i) => ({ day: shiftDays("2026-01-01", i), store, kind: "k", v: of(store, i) })))
  const trails = { store: rows, kind: rows }
  return trailData(new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-15", to: "2026-01-28" }, previous: { from: "2026-01-01", to: "2026-01-14" } }, rows: { base: [], previous: [], groups: {}, previousGroups: {}, trails } } as never, recipe))
}

test("a moment is seven days in a row", () => {
  assert.deepEqual(rolling([1, 2, 3, 4], 2), [3, 5, 7])
  const trail = make(["a", "b", "c"], (s, day) => (s === "a" ? day : 10))!
  assert.equal(trail.moments.length, 8)
  assert.deepEqual(trail.moments[0], { from: "2026-01-15", to: "2026-01-21" })
  assert.deepEqual(trail.moments.at(-1), { from: "2026-01-22", to: "2026-01-28" })
  const a = trail.scenes[0].things.find((o) => o.id === "a")!
  // Days 14–20 against days 0–6.
  assert.deepEqual([a.now[0], a.was[0]], [119, 21])
  assert.equal(growth(a, 0), 119 / 21 - 1)
  assert.equal(trail.now[0], 119 + 140)
})

test("the one that turned most opens the screen", () => {
  const { things } = make(["a", "b", "c"], (s, day) => (s === "b" ? 10 + day : s === "c" ? 9 : 20))!.scenes[0]
  assert.equal(things[wanderer(things)].id, "b")
})

test("a thing that was not there all the time is left out, and counted", () => {
  const [scene] = make(["a", "b", "c", "d"], (s, day) => (s === "d" && day < 10 ? 0 : 10))!.scenes
  assert.deepEqual([scene.things.length, scene.of], [3, 4])
  assert.equal(make(["a", "b"], () => 10), null)
})

test("the whole comes from any field that has rows", () => {
  const day = (i: number) => shiftDays("2026-01-01", i)
  const rows = ["a", "b", "c"].flatMap((store) => Array.from({ length: 28 }, (_, i) => ({ day: day(i), store, kind: "k", v: 10 })))
  const trail = trailData(new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-15", to: "2026-01-28" }, previous: { from: "2026-01-01", to: "2026-01-14" } }, rows: { base: [], previous: [], groups: {}, previousGroups: {}, trails: { store: rows, kind: [] } } } as never, recipe))!
  assert.equal(trail.now[0], 210)
})

test("what became of the growth is one word", () => {
  const turn = (from: number, to: number) => turnOf({ now: [100 + from, 100 + to], was: [100, 100] })
  assert.deepEqual([turn(5, 11), turn(11, 5), turn(-5, 5), turn(5, -5), turn(-5, -11), turn(-11, -5), turn(5, 5.5)], ["faster", "slower", "toGrowth", "toLoss", "worse", "better", "same"])
  assert.equal(turn(0, 5), "faster")
})
