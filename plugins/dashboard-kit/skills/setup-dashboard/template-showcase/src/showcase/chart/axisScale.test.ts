import assert from "node:assert/strict"
import { test } from "node:test"

import { axisScale } from "./axisScale.ts"

test("things that spread keep an even scale", () => {
  const s = axisScale([0, 10, 20, 35, 50, 60, 75, 100])
  assert.equal(s.uneven, false)
  assert.equal(s.place(25), 0.25)
  assert.equal(axisScale([1, 1, 1, 1, 1, 1]).uneven, false)
})

test("one far-out value no longer pushes the others into a corner, at either end", () => {
  const values = [1, 2, 3, 5, 6, 8, 9, 12, 14, 200]
  const up = axisScale(values)
  assert.equal(up.uneven, true)
  assert.ok(up.place(12) > 0.4, String(up.place(12)))
  const down = axisScale(values.map((v) => -v))
  assert.ok(down.place(-12) < 0.6)
  assert.ok(Math.abs(down.place(-12) + up.place(12) - 1) < 1e-9)
})

test("the ends and the order stay, and the marks lie between the ends", () => {
  const values = [-0.3, -0.1, 0, 0.05, 0.1, 0.2, 0.3, 0.4, 5.1]
  const s = axisScale(values)
  assert.ok(s.uneven)
  assert.equal(s.place(-0.3), 0)
  assert.ok(Math.abs(s.place(5.1) - 1) < 1e-9)
  const places = values.map(s.place)
  assert.deepEqual([...places].sort((a, b) => a - b), places)
  assert.ok(s.round.flat().length > 0 && s.round.flat().every((r) => r.place > 0 && r.place < 1))
})
