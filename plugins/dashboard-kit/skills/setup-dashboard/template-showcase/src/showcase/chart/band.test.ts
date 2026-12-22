import assert from "node:assert/strict"
import { test } from "node:test"

import { aligned, bandAt, caught, evenly, inShape, isLoop, outline, pulled, snapAt, type Spot } from "./band.ts"

const ring = (x: number, y: number, r: number, turn = 1): Spot[] => Array.from({ length: 24 }, (_, i) => ({ x: x + Math.cos((i / 24) * 6.283 * turn) * r, y: y + Math.sin((i / 24) * 6.283 * turn) * r }))
const circles = [{ x: 100, y: 100, r: 20 }, { x: 200, y: 100, r: 30 }, { x: 150, y: 105, r: 8 }, { x: 400, y: 300, r: 40 }]

test("a loop is told from a swipe, a scribble along one line and a slip", () => {
  assert.ok(isLoop(ring(100, 100, 60)))
  // Not quite closed is still a loop.
  assert.ok(isLoop(ring(100, 100, 60, 0.8)))
  assert.ok(!isLoop(Array.from({ length: 20 }, (_, i) => ({ x: i * 20, y: 100 + (i % 3) * 4 }))))
  assert.ok(!isLoop([0, 60, 120, 60, 0, 60, 0].map((x) => ({ x, y: 100 }))))
  assert.ok(!isLoop(ring(100, 100, 10)))
})

test("the band holds what is in the loop, and everything that lies in the tight band", () => {
  // The small circle between the two others is left out of the loop, but lies in the band.
  const loop = [{ x: 70, y: 70 }, { x: 240, y: 70 }, { x: 240, y: 140 }, { x: 175, y: 140 }, { x: 150, y: 90 }, { x: 130, y: 140 }, { x: 70, y: 140 }]
  assert.ok(!inShape(loop, circles[2]))
  assert.deepEqual(caught(circles, loop, 8), [0, 1, 2])
  assert.deepEqual(caught(circles, ring(300, 50, 30), 8), [])
})

test("the outline lies around the circles, a gap away", () => {
  const band = outline(circles.slice(0, 2), 8)
  assert.equal(band.length, 72)
  for (const c of circles.slice(0, 2)) for (const p of band) assert.ok(Math.hypot(p.x - c.x, p.y - c.y) > c.r + 6)
})

test("snapping ends exactly on the band, in an order that does not twist", () => {
  const from = evenly(ring(150, 100, 120))
  const band = aligned(from, outline(circles.slice(0, 2), 8))
  assert.deepEqual(snapAt(from, band, 1), band)
  assert.deepEqual(snapAt(from, band, 0).map((p) => Math.round(p.x)), from.map((p) => Math.round(p.x)))
  // Every point goes to its own side.
  from.forEach((p, i) => assert.ok(Math.abs(p.x - 150) < 100 || Math.sign(p.x - 150) === Math.sign(band[i].x - 150)))
})

test("a pulled point goes to the finger, and the far side stays", () => {
  const band = outline(circles.slice(0, 2), 8)
  const i = bandAt(band, { x: 238, y: 100 }, 14)
  assert.ok(i >= 0 && bandAt(band, { x: 300, y: 300 }, 14) === -1)
  const out = pulled(band, i, { x: 460, y: 320 })
  assert.deepEqual(out[i], { x: 460, y: 320 })
  assert.deepEqual(out[(i + 36) % 72], band[(i + 36) % 72])
  assert.ok(caught(circles, out, 8).length >= 3)
})
