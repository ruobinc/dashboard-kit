import assert from "node:assert/strict"
import test from "node:test"

import {
  firstClear,
  labelBox,
  overlaps,
  placeLabel,
  pointBoxes,
  pointsOfPath,
  segmentBoxes,
  type Box,
} from "./annotation-placement.ts"

const bounds: Box = { x0: 0, y0: 0, x1: 400, y1: 200 }
const size = { width: 60, height: 12 }

test("labelBox puts the label on the requested side with a gap", () => {
  const p = { x: 100, y: 100 }
  assert.deepEqual(labelBox(p, size, "above"), { x0: 70, x1: 130, y0: 82, y1: 94 })
  assert.deepEqual(labelBox(p, size, "below"), { x0: 70, x1: 130, y0: 106, y1: 118 })
  assert.deepEqual(labelBox(p, size, "left"), { x0: 34, x1: 94, y0: 94, y1: 106 })
})

test("placeLabel keeps the preferred side when it is clear", () => {
  const r = placeLabel({ point: { x: 200, y: 100 }, size, prefer: "below", obstacles: [], bounds })
  assert.equal(r.placement, "below")
})

test("placeLabel moves off a line that crosses the preferred side", () => {
  // A second line runs just under the point, across the whole width.
  const under = segmentBoxes([{ x: 0, y: 112 }, { x: 400, y: 112 }])
  const r = placeLabel({ point: { x: 200, y: 100 }, size, prefer: "below", obstacles: under, bounds })
  assert.equal(r.placement, "above")
  assert.ok(!under.some((b) => overlaps(r.box, b)))
})

test("placeLabel uses a side when above and below are both taken", () => {
  const lines = [
    ...segmentBoxes([{ x: 0, y: 88 }, { x: 400, y: 88 }]),
    ...segmentBoxes([{ x: 0, y: 112 }, { x: 400, y: 112 }]),
  ]
  const r = placeLabel({ point: { x: 200, y: 100 }, size, prefer: "below", obstacles: lines, bounds })
  assert.ok(r.placement === "right" || r.placement === "left")
  assert.ok(!lines.some((b) => overlaps(r.box, b)))
})

test("placeLabel never lets a label run past the plot edge", () => {
  const r = placeLabel({ point: { x: 395, y: 50 }, size, prefer: "above", obstacles: [], bounds })
  assert.ok(r.box.x1 <= 400 && r.box.x0 >= 0)
  assert.equal(r.placement, "left")
})

test("placeLabel falls back to the least-covered spot inside the bounds", () => {
  const everywhere: Box[] = [{ x0: 0, y0: 0, x1: 400, y1: 200 }]
  const r = placeLabel({ point: { x: 200, y: 100 }, size, prefer: "above", obstacles: everywhere, bounds })
  assert.ok(r.box.x0 >= 0 && r.box.x1 <= 400 && r.box.y0 >= 0 && r.box.y1 <= 200)
})

test("segmentBoxes skips gaps", () => {
  const boxes = segmentBoxes([{ x: 0, y: 0 }, { x: 10, y: 5 }, null, { x: 30, y: 5 }, { x: 40, y: 0 }], 0)
  assert.deepEqual(boxes, [
    { x0: 0, x1: 10, y0: 0, y1: 5 },
    { x0: 30, x1: 40, y0: 0, y1: 5 },
  ])
})

test("placeLabel steps further out when every spot next to the point is taken", () => {
  // Points ring the dot at the first gap only.
  const ring = pointBoxes(
    Array.from({ length: 72 }, (_, i) => ({
      x: 200 + 40 * Math.cos((i / 72) * 2 * Math.PI),
      y: 100 + 16 * Math.sin((i / 72) * 2 * Math.PI),
    }))
  )
  const r = placeLabel({ point: { x: 200, y: 100 }, size: { width: 20, height: 8 }, prefer: "above", obstacles: ring, bounds })
  assert.ok(!ring.some((b) => overlaps(r.box, b)))
})

test("firstClear takes the first free box, else the least covered", () => {
  const blocked: Box = { x0: 0, y0: 0, x1: 10, y1: 10 }
  const free: Box = { x0: 20, y0: 0, x1: 30, y1: 10 }
  assert.deepEqual(firstClear([blocked, free], [blocked], bounds), free)
  const half: Box = { x0: 5, y0: 0, x1: 15, y1: 10 }
  assert.deepEqual(firstClear([blocked, half], [blocked], bounds), half)
})

test("placeLabel may cross a reference line, never a data line, when it must choose", () => {
  // Data lines just above and below; a reference line through the right and left spots' far ends.
  const data = [
    ...segmentBoxes([{ x: 0, y: 88 }, { x: 400, y: 88 }]),
    ...segmentBoxes([{ x: 0, y: 112 }, { x: 400, y: 112 }]),
    ...segmentBoxes([{ x: 0, y: 74 }, { x: 400, y: 74 }]),
    ...segmentBoxes([{ x: 0, y: 126 }, { x: 400, y: 126 }]),
  ]
  const reference = [
    ...segmentBoxes([{ x: 250, y: 0 }, { x: 250, y: 200 }]),
    ...segmentBoxes([{ x: 150, y: 0 }, { x: 150, y: 200 }]),
  ]
  const r = placeLabel({ point: { x: 200, y: 100 }, size, prefer: "above", obstacles: data, soft: reference, bounds })
  assert.ok(!data.some((b) => overlaps(r.box, b)))
})

test("pointsOfPath samples a Recharts line path at the requested spacing, ending on its last point", () => {
  const d = "M10,50C20,40,30,40,40,50C50,60,60,60,70,50"
  const points = pointsOfPath(d, 2)!
  assert.deepEqual(points[0], { x: 10, y: 50 })
  assert.deepEqual(points[points.length - 1], { x: 70, y: 50 })
  // The curve is about 62 px long: no two neighbours are further apart than the step.
  for (let i = 1; i < points.length; i++) {
    assert.ok(Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) <= 2 + 1e-9)
  }
})

test("pointsOfPath follows the curve: a symmetric bump peaks at its middle", () => {
  const points = pointsOfPath("M0,100C0,0,100,0,100,100", 1)!
  const top = points.reduce((a, b) => (b.y < a.y ? b : a))
  assert.ok(Math.abs(top.x - 50) < 2)
  assert.ok(Math.abs(top.y - 25) < 1) // the curve's apex is at y = 100 - 0.75 * 100
})

test("pointsOfPath reads straight segments, implicit lines after M and negative numbers", () => {
  const points = pointsOfPath("M0,0 10,0L10,-10", 5)!
  assert.deepEqual(points[0], { x: 0, y: 0 })
  assert.deepEqual(points[points.length - 1], { x: 10, y: -10 })
  assert.equal(points.length, 1 + 2 + 2)
})

test("pointsOfPath gives up on commands it does not know, so the caller can ask the browser", () => {
  assert.equal(pointsOfPath("M0,0A5,5,0,0,1,10,10", 2), null)
  assert.equal(pointsOfPath("M0,0Q5,5,10,10", 2), null)
  assert.equal(pointsOfPath("", 2), null)
  assert.equal(pointsOfPath("C1,2,3,4,5,6", 2), null) // a curve with no start point
})
