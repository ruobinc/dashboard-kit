import assert from "node:assert/strict"
import { test } from "node:test"

import { placeTooltip } from "./tooltipPlace.ts"

// The plot safe area at 1440: between the left panels (to x 312) and the right panel (from x 1128).
const plot = { x: 312, y: 96, width: 816, height: 712 }
const size = { width: 160, height: 80 }
const inside = (p: { x: number; y: number }) =>
  p.x >= plot.x && p.x + size.width <= plot.x + plot.width && p.y >= plot.y && p.y + size.height <= plot.y + plot.height

test("the hover details go right of the mark when they fit in the plot", () => {
  assert.deepEqual(placeTooltip({ x: 400, y: 300, w: 40, h: 100 }, size, plot), { x: 452, y: 310 })
})

test("next to the right panel, they go left of the mark, never under the panel", () => {
  // The owner's case: the last bar (Sunday) sits at the plot's right edge.
  const p = placeTooltip({ x: 1060, y: 300, w: 60, h: 200 }, size, plot)
  assert.equal(p.x, 1060 - 12 - 160)
  assert.ok(inside(p))
})

test("they stay inside the plot at every edge", () => {
  for (const mark of [
    { x: 312, y: 96, w: 10, h: 10 },
    { x: 1118, y: 798, w: 10, h: 10 },
    { x: 330, y: 400, w: 780, h: 50 },
  ])
    assert.ok(inside(placeTooltip(mark, size, plot)), JSON.stringify(mark))
})

test("a wide mark that no side can clear gets the details below it, or above at the bottom", () => {
  const row = { x: 300, y: 200, w: 800, h: 12 }
  const size = { width: 200, height: 70 }
  const p = placeTooltip(row, size, plot)
  assert.ok(p.y >= row.y + row.h, "below the row")
  const low = { ...row, y: plot.y + plot.height - 20 }
  const q = placeTooltip(low, size, plot)
  assert.ok(q.y + size.height <= low.y, "above the row")
})
