import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { clearFrom, diceData, matchWithin, orderMatch, partner, ranks } from "./dice.ts"
import { ShowcaseModel } from "./model.ts"

const recipe: Recipe = { layout: "dice", look: "aurora-night", data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", ranking: { field: "store" } }, views: [], kpis: [] }
/** `of(i)`: a store's two series now, and its total before. */
const make = (n: number, of: (i: number) => [number, number, number]) => {
  const split = Array.from({ length: n }, (_, i) => of(i)).flatMap(([x, y], i) => [{ store: `s${i}`, kind: "x", v: x }, { store: `s${i}`, kind: "y", v: y }])
  const previousSplit = Array.from({ length: n }, (_, i) => ({ store: `s${i}`, kind: "x", v: of(i)[2] })).filter((r) => r.v > 0)
  const base = split.map((r) => ({ ...r, day: "2026-02-01" }))
  return diceData(new ShowcaseModel({ asOf: "2026-02-25", periods: { current: { from: "2026-01-29", to: "2026-02-25" }, previous: { from: "2026-01-01", to: "2026-01-28" } }, rows: { base, previous: [], groups: {}, previousGroups: {}, split, previousSplit } } as never, recipe))
}

test("the order counts, not the amounts; equal values share their place", () => {
  assert.deepEqual(ranks([5, 1, 5, 9]), [1.5, 0, 1.5, 3])
  assert.equal(orderMatch([1, 2, 3, 1000], [1, 2, 3, 4]), 1)
  assert.equal(orderMatch([1, 2, 3], [3, 2, 1]), -1)
  assert.equal(orderMatch([1, 1, 1], [3, 2, 1]), 0)
})

test("a match that only comes from groups lying apart is gone within them", () => {
  const [a, b, groups] = [[1, 2, 3, 11, 12, 13], [2, 1, 2.5, 12, 14, 11], [0, 0, 0, 1, 1, 1]]
  assert.ok(orderMatch(a, b) > 0.7)
  assert.ok(Math.abs(matchWithin(a, b, groups)) < 0.3)
  assert.equal(matchWithin([1, 2, 3], [1, 2, 3], [0, 0, 0]), 1)
})

test("few things need a clearer match", () => {
  assert.equal(clearFrom(100), 0.3)
  assert.ok(clearFrom(9) > 0.6)
})

test("size and growth that go together open the screen, and two shares of one whole do not", () => {
  const dice = make(16, (i) => [10 + i * 5, 40 + ((i * 7) % 11), 50])!
  assert.equal(dice.sides.length, 4)
  const [a, b] = [dice.sides[0], dice.sides[partner(dice, 0)]]
  assert.ok(!(a.kind === "series" && b.kind === "series"))
  const [size, growth] = ["size", "growth"].map((id) => dice.sides.findIndex((s) => s.id === id))
  assert.ok(dice.pairs[size][growth].match > 0.99)
  assert.deepEqual([dice.pairs[size][growth].upper, dice.pairs[size][growth].both], [8, 8])
})

test("a store that is new has no growth: it is left out, and counted", () => {
  const dice = make(12, (i) => [10 + i * 5, 40 + ((i * 7) % 11), i === 3 ? 0 : 50])!
  assert.deepEqual([dice.things.length, dice.of], [11, 12])
  assert.equal(make(5, (i) => [i + 1, 3, 2]), null)
})
