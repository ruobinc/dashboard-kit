import assert from "node:assert/strict"
import { test } from "node:test"

import { leadChanges, runningGap, swing } from "./zipper.ts"

test("the gap is the difference of the running totals, from 0", () => {
  assert.deepEqual(runningGap([5, 1, 1], [2, 6, 1]), [0, 3, -2, -2])
})

test("a tie is no change of the lead, and one after it counts once", () => {
  assert.deepEqual(leadChanges([0, 3, 0, 2, -1, 0, 4]), [4, 6])
  assert.deepEqual(leadChanges([0, 3, 0, 2, -1, 0, 4], 4), [4])
  assert.deepEqual(leadChanges([0, 0, 0]), [])
})

test("the swing is 1 when both led by as much, 0 when one always led", () => {
  assert.equal(swing([0, 4, -4]), 1)
  assert.equal(swing([0, 4, 6]), 0)
  assert.equal(swing([0, 0]), 0)
})
