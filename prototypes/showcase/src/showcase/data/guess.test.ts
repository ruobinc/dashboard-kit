import assert from "node:assert/strict"
import { test } from "node:test"

import { drawOn, emptyStroke, filled, FINE, reachesEnd, stepValues, strokeOf } from "../chart/stroke.ts"
import { hiddenSteps, samePace, scoreOf } from "./guess.ts"

test("the hidden part is whole weeks when two fit, else half", () => {
  assert.deepEqual([7, 10, 14, 21, 28, 30].map((n) => hiddenSteps(n, "day")), [3, 5, 7, 7, 14, 14])
  assert.deepEqual([6, 7, 12].map((n) => hiddenSteps(n, "month")), [3, 3, 6])
})

test("the same pace repeats the weekdays, or the mean without a week", () => {
  const week = [10, 10, 10, 10, 10, 2, 0]
  assert.deepEqual(samePace([...week, ...week.map((v) => 3 * v), ...week.map(() => 99)], 14, "day"), week.map((v) => 2 * v))
  assert.deepEqual(samePace([2, 4, 6, 9, 9, 9], 3, "month"), [4, 4, 4])
})

test("the score is the share that was missed, and names the worst step", () => {
  const s = scoreOf([10, 10, 10], [10, 30, 10])
  assert.deepEqual({ ...s, error: Math.round(s.error * 100) }, { error: 40, guessed: 30, actual: 50, worst: 1 })
  assert.equal(scoreOf([5, 6], [5, 6]).error, 0)
})

test("a stroke passes every point between two positions of the pen, in either direction", () => {
  const right = drawOn(emptyStroke(4, 100), { step: 1, value: 10 }, { step: 3, value: 30 })
  assert.equal(right[0], 100)
  assert.equal(right[2 * FINE], 20)
  assert.equal(right[FINE - 1], null)
  assert.ok(!reachesEnd(right))
  const back = drawOn(right, { step: 4, value: 40 }, { step: 2, value: 60 })
  assert.equal(back[3 * FINE], 50)
  assert.ok(reachesEnd(back))
  // A pen outside the frame stays on its edge and never goes below zero.
  assert.equal(drawOn(emptyStroke(2, 1), { step: -3, value: -5 }, { step: -3, value: -5 })[1], 0)
})

test("what was not drawn is filled in, and a stroke through values gives them back", () => {
  const line = filled(drawOn(emptyStroke(3, 10), { step: 2, value: 30 }, { step: 2, value: 30 }))
  assert.deepEqual(stepValues(line), [20, 30, 30])
  assert.deepEqual(stepValues(filled(strokeOf(5, [7, 9, 4]))), [7, 9, 4])
  assert.ok(!reachesEnd(strokeOf(5, [7, 9, 4], 0.5)))
})
