import assert from "node:assert/strict"
import { test } from "node:test"

import { crosses, openingPair, winsBetween, type Versus } from "./versus.ts"

const versus = (bySteps: Record<string, number[]>): Versus => ({
  things: Object.entries(bySteps)
    .map(([id, v]) => ({ id, total: v.reduce((a, b) => a + b, 0), previous: 0 }))
    .sort((a, b) => b.total - a.total),
  breakdowns: [],
  steps: ["d1", "d2", "d3", "d4", "d5"],
  bySteps: new Map(Object.entries(bySteps)),
})

test("a day goes to the larger value; ties go to nobody; a day without either is not played", () => {
  const v = versus({ A: [5, 1, 3, 0, 2], B: [1, 4, 3, 0, 0] })
  assert.deepEqual(winsBetween(v, "A", "B").map((w) => [w.step, w.winner]), [["d1", 0], ["d2", 1], ["d3", null], ["d5", 0]])
})

test("when less is better, the smaller value wins; swapping the sides swaps the winners", () => {
  const v = versus({ A: [5, 1, 3, 0, 2], B: [1, 4, 3, 0, 0] })
  assert.deepEqual(winsBetween(v, "A", "B", "down").map((w) => w.winner), [1, 0, null, 1])
  assert.deepEqual(winsBetween(v, "B", "A").map((w) => w.winner), [1, 0, null, 1])
})

test("the screen opens on the largest neighbors that make a contest, else on the two largest", () => {
  assert.deepEqual(openingPair(versus({ A: [9, 9, 9, 9, 9], B: [5, 1, 5, 1, 5], C: [1, 5, 1, 5, 1] })), ["B", "C"])
  assert.deepEqual(openingPair(versus({ A: [9, 9, 9, 9, 9], B: [5, 5, 5, 5, 5] })), ["A", "B"])
  // Eight things in fixed order but for the last two, one of which is on its way up.
  const steady = Object.fromEntries([90, 80, 70, 60, 50, 40].map((v, i) => [`S${i}`, [v, v, v, v, v]]))
  assert.deepEqual(openingPair(versus({ ...steady, Old: [20, 20, 20, 20, 20], New: [5, 10, 18, 25, 30] })), ["Old", "New"])
})

test("fields cross only when both sides can share values", () => {
  const all = ["JP", "BR", "US"].flatMap((c) => ["Card", "Cash"].map((p): [string, string] => [c, p]))
  assert.equal(crosses(all), true)
  assert.equal(crosses([["JP", "Tokyo"], ["JP", "Osaka"], ["BR", "Rio"], ["BR", "Recife"]]), false)
  assert.equal(crosses([["Tokyo", "JP"], ["Osaka", "JP"], ["Rio", "BR"], ["Recife", "BR"]]), false)
  assert.equal(crosses([["JP", "Card"], ["BR", "Card"]]), false)
})
