import assert from "node:assert/strict"
import { test } from "node:test"

import { placePin, placeTooltip, spotlightTarget } from "./tooltipPlace.ts"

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

test("the pin sits centered above the thing, below it at the top edge, always inside the plot", () => {
  const pin = { width: 200, height: 32 }
  assert.deepEqual(placePin({ x: 600, y: 400, w: 40, h: 40 }, pin, plot), { x: 520, y: 360, side: "above" })
  assert.deepEqual(placePin({ x: 600, y: 100, w: 40, h: 40 }, pin, plot), { x: 520, y: 148, side: "below" })
  assert.equal(placePin({ x: 1100, y: 400, w: 20, h: 20 }, pin, plot).x, plot.x + plot.width - pin.width)
  assert.equal(placePin({ x: 312, y: 400, w: 20, h: 20 }, pin, plot).x, plot.x)
})

test("the pin points at the topmost dot in a beeswarm, else at all lit marks", () => {
  const m = (x: number, y: number) => ({ key: `${x}`, product: 0, slot: 0, x, y, w: 10, h: 10, rx: 5 })
  assert.deepEqual(spotlightTarget([m(500, 300), m(400, 200), m(450, 0 + 600)], "beeswarm"), m(400, 200))
  assert.deepEqual(spotlightTarget([m(500, 300), m(400, 200)], "treemap"), { x: 400, y: 200, w: 110, h: 110 })
  assert.equal(spotlightTarget([], "treemap"), null)
})

test("a race pin sits right of the row when it fits, else above it, never over the key", () => {
  const pin = { width: 200, height: 32 }
  // Room on the right: beside the row, centered on it.
  assert.deepEqual(placePin({ x: 400, y: 140, w: 300, h: 30 }, pin, plot, { beside: true, ceiling: plot.y + 28 }), { x: 712, y: 139, side: "right" })
  // A full-width row (index view): above it, unless that crosses the key; then below.
  assert.equal(placePin({ x: 400, y: 300, w: 720, h: 30 }, pin, plot, { beside: true, ceiling: plot.y + 28 }).side, "above")
  const first = placePin({ x: 400, y: 134, w: 720, h: 30 }, pin, plot, { beside: true, ceiling: plot.y + 28 })
  assert.equal(first.side, "below")
  assert.ok(first.y >= 134 + 30)
})

test("the hover details move off the pin", () => {
  const pinBox = { x: 452, y: 300, width: 200, height: 32 }
  const p = placeTooltip({ x: 400, y: 300, w: 40, h: 30 }, size, plot, pinBox)
  assert.ok(p.y >= 330 || p.y + size.height <= 300, JSON.stringify(p))
})

test("a top row's pin below its bar: the details clear it too (Gemini H1)", () => {
  // Row 1 at the top of the plot: no room above the mark, and the pin sits just below it.
  const mark = { x: 504, y: 140, w: 160, h: 28 }
  const pinBox = { x: 590, y: 176, width: 250, height: 32 }
  const p = placeTooltip(mark, size, plot, pinBox)
  assert.ok(inside(p), JSON.stringify(p))
  const clear = p.x >= pinBox.x + pinBox.width || p.x + size.width <= pinBox.x || p.y >= pinBox.y + pinBox.height || p.y + size.height <= pinBox.y
  assert.ok(clear, JSON.stringify(p))
})
