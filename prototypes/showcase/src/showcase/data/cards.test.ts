import assert from "node:assert/strict"
import { test } from "node:test"

import { apartness, differences, mostUnlike, openingCards, type CardScene } from "./cards.ts"

const scene: CardScene = {
  id: "series",
  kind: "series",
  rows: ["x", "y", "z"],
  shares: [
    [0.5, 0.3, 0.2],
    [0.45, 0.35, 0.2],
    [0.2, 0.2, 0.6],
  ],
  mostShare: 0.6,
  mostGap: 0.4,
}

test("differences come largest first, with the side that has more", () => {
  const [first, second] = differences(scene, 0, 2)
  assert.deepEqual([first.row, Math.round(first.gap * 100)], [2, -40])
  assert.deepEqual([second.row, Math.round(second.gap * 100)], [0, 30])
})

test("apartness is the part that would have to change", () => {
  assert.ok(Math.abs(apartness(scene, 0, 2) - 0.4) < 1e-9)
  assert.equal(apartness(scene, 1, 1), 0)
})

test("the screen opens on the two that differ most", () => {
  assert.equal(mostUnlike(scene, 0), 2)
  assert.deepEqual(openingCards(scene), [0, 2])
  assert.deepEqual(openingCards(scene, [1, 0]), [1, 0])
  assert.deepEqual(openingCards(scene, [1, -1]), [0, 2])
})
