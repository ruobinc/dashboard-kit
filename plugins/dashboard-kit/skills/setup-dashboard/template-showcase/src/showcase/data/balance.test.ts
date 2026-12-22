import assert from "node:assert/strict"
import { test } from "node:test"

import { heavier, match, openingPans, weigh } from "./balance.ts"

const things = [100, 61, 45, 39, 30, 25].map((now) => ({ now }))

test("the fewest that weigh the same are found, else the closest", () => {
  // 61 + 39 = 100 beats 45 + 30 + 25.
  assert.deepEqual(match(things, 100, [1, 2, 3, 4, 5]), [1, 3])
  assert.deepEqual(match(things, 100, [2, 4, 5]), [2, 4, 5])
  assert.deepEqual(match(things, 100, [4, 5]), [4, 5])
  assert.deepEqual(weigh(things, 1), { left: [1], right: [3, 5] })
})

test("the screen opens on the largest thing that several others come close to", () => {
  assert.deepEqual(openingPans(things), { left: [0], right: [1, 3] })
  // Nothing comes near the first: the second meets the next ones.
  assert.deepEqual(openingPans([{ now: 900 }, { now: 50 }, { now: 30 }, { now: 20 }]), { left: [1], right: [2, 3] })
  assert.deepEqual(openingPans([{ now: 900 }, { now: 5 }, { now: 1 }, { now: 1 }]), { left: [0], right: [1, 2, 3] })
})

test("things of one size meet in twos and threes", () => {
  const even = [70, 68, 47, 46, 45, 44].map((now) => ({ now }))
  const { left, right } = openingPans(even)
  assert.deepEqual(left, [0, 1])
  assert.equal(right.length, 3)
})

test("how much heavier one side is", () => {
  assert.equal(heavier(125, 100), 0.25)
  assert.equal(heavier(0, 5), Infinity)
  assert.equal(heavier(0, 0), 0)
})
