import assert from "node:assert/strict"
import { test } from "node:test"

import { bodyAt, scatterOf } from "./balls.ts"
import { DropEngine, dropShape } from "./dropEngine.ts"

const plot = { x: 0, y: 100, width: 1200, height: 600 }
const amounts = Array.from({ length: 40 }, (_, i) => 10 + scatterOf(i) * 90)
const binsOf = (n: number) => Array.from({ length: n }, (_, b) => amounts.map((_, i) => i).filter((i) => i % n === b))

/** Steps at 60 a second until it rests; the seconds it took. */
function rest(e: DropEngine, from = 0) {
  let t = from
  while (e.step(t) && t - from < 20_000) t += 1000 / 60
  return (t - from) / 1000
}

test("a ball's area is its amount", () => {
  const { radius } = dropShape(plot, binsOf(3), amounts, 34)
  radius.forEach((r, i) => assert.ok(Math.abs((r * r) / (radius[0] * radius[0]) - amounts[i] / amounts[0]) < 1e-9))
})

test("the balls come to rest in their own bins, under the headline, without lying in one another", () => {
  for (const n of [1, 3, 8, 12]) {
    const shape = dropShape(plot, binsOf(n), amounts, 34)
    const e = new DropEngine(shape)
    assert.ok(rest(e) < 9, `${n} bins`)
    e.balls.forEach((b, i) => {
      const box = shape.bins[i % n]
      assert.ok(b.x - b.r >= box.x0 && b.x + b.r <= box.x1 && b.y + b.r <= shape.floor + 0.5 && b.y - b.r >= shape.top - 1, `ball ${i} of ${n} bins`)
      for (const o of e.balls) if (o !== b) assert.ok(Math.hypot(o.x - b.x, o.y - b.y) > (o.r + b.r) * 0.9)
    })
  }
})

test("a ball thrown into another bin flies home; so do all after a shake or another sort", () => {
  const shape = dropShape(plot, binsOf(3), amounts, 34)
  const e = new DropEngine(shape)
  e.settle()
  e.grab(0, { x: e.balls[0].x, y: e.balls[0].y })
  for (let i = 1; i <= 10; i++) {
    e.moveTo({ x: 100 + i * 100, y: 300 })
    e.step(i * 17)
  }
  e.release()
  assert.ok(e.balls[0].x > shape.bins[0].x1)
  e.settle()
  assert.ok(e.balls[0].x < shape.bins[0].x1)
  e.shake()
  assert.ok(e.step(0))
  e.settle()
  const other = dropShape(plot, binsOf(8), amounts, 34)
  e.sort(other)
  e.settle()
  e.balls.forEach((b, i) => assert.ok(b.x > other.bins[i % 8].x0 && b.x < other.bins[i % 8].x1))
  assert.equal(bodyAt(e.balls, e.balls[7].x, e.balls[7].y), 7)
  assert.equal(bodyAt(e.balls, 600, -500), -1)
})
