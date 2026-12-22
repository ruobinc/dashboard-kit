import assert from "node:assert/strict"
import { test } from "node:test"

import { scatterOf } from "./balls.ts"
import { freePlace, MagnetEngine, magnetPlaces, magnetRadii, type Magnet } from "./magnetEngine.ts"

const field = { x: 0, y: 100, width: 1200, height: 560 }
const amounts = Array.from({ length: 40 }, (_, i) => 10 + scatterOf(i) * 90)
const radii = magnetRadii(field, amounts)
const magnet = (id: string, x: number, y: number, pull: number[], on = true): Magnet => ({ id, x, y, width: 100, height: 34, on, pull })
const rank = amounts.map((_, i) => i / 39)

/** Of all pairs that differ in pull, the share in which the stronger one lies closer. */
function order(e: MagnetEngine, x: number, y: number) {
  const d = e.balls.map((b) => Math.hypot(b.x - x, b.y - y))
  const pairs = rank.flatMap((a, i) => rank.map((b, j) => [a, b, i, j]).filter(([a, b]) => b - a > 0.15))
  return pairs.filter(([, , i, j]) => d[j] < d[i]).length / pairs.length
}

test("the more a thing has of it, the closer it lies; nothing lies in another or on a magnet", () => {
  const e = new MagnetEngine(field, radii, [magnet("a", 1030, 380, rank)])
  e.settle()
  assert.ok(order(e, 1030, 380) > 0.95)
  const near = e.balls.map((b) => Math.hypot(b.x - Math.max(997, Math.min(1063, b.x)), b.y - 380) - b.r)
  assert.ok(near[39] < Math.min(...near) + 3)
  const far = (from: number) => e.balls.slice(from, from + 10).reduce((s, b) => s + Math.hypot(b.x - 1030, b.y - 380), 0) / 10
  assert.ok(far(30) < far(20) && far(20) < far(10) && far(10) < far(0))
  for (const b of e.balls) {
    assert.ok(b.x - b.r >= -1 && b.x + b.r <= 1201 && b.y - b.r >= 99 && b.y + b.r <= 661)
    const nearest = Math.max(1030 - 33, Math.min(1030 + 33, b.x))
    assert.ok(Math.hypot(b.x - nearest, b.y - 380) > b.r + 15)
    for (const o of e.balls) if (o !== b) assert.ok(Math.hypot(o.x - b.x, o.y - b.y) > o.r + b.r)
  }
})

test("a dragged magnet takes its things along; one on the shelf pulls nothing", () => {
  const e = new MagnetEngine(field, radii, [magnet("a", 1030, 380, rank), magnet("b", 600, 640, rank.map((r) => 1 - r), false)])
  e.settle()
  const right = e.balls[39].x
  e.drag("a", { x: 170, y: 380 })
  e.settle()
  assert.ok(e.balls[39].x < right - 300)
  // Let go on the other side, the strong ones pass the weak ones and end up closer again.
  e.arrange(field, radii, [magnet("a", 170, 380, rank), magnet("b", 600, 640, rank.map((r) => 1 - r), false)])
  e.settle()
  assert.ok(order(e, 170, 380) > 0.85)
  const left = e.balls[0].x
  e.arrange(field, radii, [magnet("a", 170, 380, rank), magnet("b", 1000, 380, rank.map((r) => 1 - r))])
  e.settle()
  assert.ok(Math.abs(e.balls[0].x - 1000) < Math.abs(left - 1000) + 80)
  assert.ok(e.balls[39].x < 500 && e.balls[0].x > 700)
})

test("it comes to rest, whatever the crowd", () => {
  for (const n of [8, 45, 150]) {
    const am = Array.from({ length: n }, (_, i) => 10 + scatterOf(i, 9) * 100)
    const places = magnetPlaces(4, false)
    const e = new MagnetEngine(field, magnetRadii(field, am), places.map((p, j) => magnet(`m${j}`, p.x * 1200, 100 + p.y * 560, am.map((_, i) => scatterOf(i, j)))))
    let t = 0
    while (e.step(t) && t < 20_000) t += 1000 / 60
    assert.ok(t < 3000, `${n}: ${t}`)
  }
})

test("a new magnet goes where there is room", () => {
  assert.deepEqual(freePlace([{ x: 0.86, y: 0.5 }]).x, 0.16)
  const four = magnetPlaces(4, false)
  assert.ok(four.every((p) => Math.hypot(p.x - freePlace(four).x, p.y - freePlace(four).y) > 0.3))
})
