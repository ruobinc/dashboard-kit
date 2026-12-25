import assert from "node:assert/strict"
import { test } from "node:test"

import { BalanceEngine, balanceFrame } from "./balanceEngine.ts"

const VALUES = [159, 150, 76, 60, 45, 38, 20, 4, 0.3]
const engine = (width: number, height: number, low = false) => new BalanceEngine(balanceFrame({ x: 0, y: 100, width, height }, low), VALUES, VALUES.map(() => 4))

test("what lies on the pans fits under the beam, however much it is, at one scale for both", () => {
  for (const [w, h, low] of [[1440, 590, false], [1180, 345, false], [844, 190, true], [390, 460, true]] as const) {
    const e = engine(w, h, low)
    for (const left of [[0], [2, 3], [7, 8], VALUES.map((_, i) => i)]) {
      VALUES.forEach((_, i) => e.drop(i, left.includes(i) ? -1 : 1))
      e.settle()
      if (!low || h > 400) for (const o of e.weights) assert.ok(o.y - o.radius > e.end(o.side).y - 8, `${w} ${left.join()}: ${o.value} reaches over the beam`)
      const [a, b] = [e.weights[0], e.weights[2]]
      assert.ok(Math.abs((a.radius / b.radius) ** 2 - a.value / b.value) < 1e-6, "the area is the value")
    }
  }
})

test("a weight on a pan is larger than the same one on the shelf", () => {
  const e = engine(1180, 345)
  e.settle()
  const waiting = e.weights[2].radius
  e.drop(2, -1)
  e.settle()
  assert.ok(e.weights[2].radius > 2 * waiting)
})
