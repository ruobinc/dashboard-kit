import assert from "node:assert/strict"
import { test } from "node:test"

import { bestLag, matchOf, shapeOf, usualOf, withoutShared } from "./strings.ts"

const week = [1, 1, 1, 1, 2, 4, 3]
const noise = (seed: number) => Array.from({ length: 56 }, (_, i) => ((Math.sin((i + 1) * 12.9898 * seed) * 43758.5453) % 1) * 0.2)

test("a shared weekly rhythm alone does not make two lines alike", () => {
  const line = (seed: number) => noise(seed).map((n, i) => 100 * week[i % 7] * (1 + n))
  const [a, b] = [line(1), line(2)]
  assert.ok(matchOf(a, b) > 0.9)
  assert.ok(Math.abs(matchOf(shapeOf(a, "day"), shapeOf(b, "day"))) < 0.4)
})

test("the same movement three days later is found at that shift", () => {
  const base = noise(3)
  const a = shapeOf(base.map((n) => 100 * (1 + n)), "month")
  const b = shapeOf(base.map((_, i) => 100 * (1 + (base[i - 3] ?? 0))), "month")
  const found = bestLag(a, b, 5)
  assert.equal(found.lag, 3)
  assert.ok(found.match > 0.95)
})

test("a line that never moves matches nothing", () => {
  assert.equal(matchOf(shapeOf([5, 5, 5, 5], "month"), [1, 2, 3, 4]), 0)
})

test("two lines that both just grow are not alike", () => {
  const grow = (seed: number, by: number) => shapeOf(noise(seed).map((n, i) => (100 + by * i) * (1 + n)), "month")
  assert.ok(Math.abs(matchOf(grow(1, 2), grow(2, 3))) < 0.4)
})

test("a season that all lines share makes no two of them alike once it is taken out", () => {
  const season = (i: number) => 1 + 0.4 * Math.sin((i / 12) * 2 * Math.PI)
  const lines = [1, 2, 3, 4, 5, 6].map((seed) => {
    const values = noise(seed).slice(0, 24).map((n, i) => 100 * season(i) * (1 + n))
    return { id: String(seed), values, usual: usualOf(values, "month"), shape: shapeOf(values, "month") }
  })
  assert.ok(matchOf(lines[0].shape, lines[1].shape) > 0.85)
  const own = withoutShared(lines, "month")
  assert.ok(matchOf(own[0].shape, own[1].shape) < 0.6)
})
