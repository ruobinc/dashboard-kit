import assert from "node:assert/strict"
import { test } from "node:test"

import type { GridScene } from "../data/grid"
import { TownEngine } from "./townEngine.ts"

const scene = (changes: number[][]) =>
  ({ things: changes.map((row, i) => ({ id: `t${i}`, change: 0, cells: row.map((change) => ({ change })) })), parts: changes[0].map((_, i) => ({ id: `p${i}`, change: 0 })) }) as unknown as GridScene
const town = (changes: number[][]) => {
  const e = new TownEngine(scene(changes), { area: { x: 0, y: 0, width: 1600, height: 560 }, foot: 52, small: false, upright: false, names: 80 }, false)
  e.settle()
  return e
}

test("it tells where a pillar hangs below the floor beside the names, and leaves out those that stand on it", () => {
  const fallen = town([[1, 1], [1, 1], [1, 1], [1, -8]])
  const c = fallen.camera()
  const box = fallen.box(fallen.pillars.find((p) => p.change < 0)!)
  const middle = box.y + box.height / 2
  const [[from, to]] = fallen.hanging(c, middle - 8, middle + 8)
  assert.ok(from >= box.x - 0.01 && to <= box.x + box.width + 0.01 && to - from > 10)
  assert.deepEqual(fallen.hanging(c, box.y + box.height + 1, box.y + box.height + 20), [])
  const grown = town([[1, 1], [1, 8]])
  assert.deepEqual(grown.hanging(grown.camera(), 0, 560), [])
})
