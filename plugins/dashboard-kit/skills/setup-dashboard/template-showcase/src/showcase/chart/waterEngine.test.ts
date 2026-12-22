import assert from "node:assert/strict"
import { test } from "node:test"

import { knockoutFrame } from "./knockoutEngine.ts"
import { WaterEngine, waterFrame } from "./waterEngine.ts"

test("a box that is still too small to draw in turns nothing upside down", () => {
  const plot = { x: 0, y: 0, width: 40, height: 10 }
  const e = new WaterEngine(waterFrame(plot), [4, 9], 0)
  assert.ok(e.y(9) < e.y(4) && e.y(4) < e.y(0))
  assert.ok(knockoutFrame(plot, 3, 100).unit > 0)
})
