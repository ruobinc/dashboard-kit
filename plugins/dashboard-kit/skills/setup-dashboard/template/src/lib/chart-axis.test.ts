import assert from "node:assert/strict"
import test from "node:test"

import { fitAxis, niceStep, zeroAxis } from "./chart-axis.ts"

const isIncreasing = (ticks: number[]) => ticks.every((v, i) => i === 0 || v > ticks[i - 1])

test("niceStep: round steps, and 1 for zero, negative or non-finite input", () => {
  assert.equal(niceStep(0.6), 1)
  assert.equal(niceStep(1.3), 2)
  assert.equal(niceStep(2.2), 2.5)
  assert.equal(niceStep(3400), 5000)
  assert.equal(niceStep(0), 1)
  assert.equal(niceStep(-5), 1)
  assert.equal(niceStep(Number.NaN), 1)
  assert.equal(niceStep(Number.POSITIVE_INFINITY), 1)
})

test("fitAxis: covers the data with round ticks, and stays at or above zero for positive data", () => {
  const { domain, ticks } = fitAxis([38_200, 41_000, 49_900], 5)
  assert.ok(domain[0] <= 38_200 && domain[1] >= 49_900)
  assert.ok(domain[0] >= 0)
  assert.deepEqual([ticks[0], ticks.at(-1)], domain)
  assert.ok(isIncreasing(ticks))
})

test("fitAxis: no data gives 0–1", () => {
  assert.deepEqual(fitAxis([], 5), { domain: [0, 1], ticks: [0, 1] })
  assert.deepEqual(fitAxis([Number.NaN], 5), { domain: [0, 1], ticks: [0, 1] })
})

test("fitAxis: a single point or a flat series gets a span around its value", () => {
  for (const values of [[120], [120, 120, 120]]) {
    const { domain, ticks } = fitAxis(values, 5)
    assert.ok(domain[0] < 120 && domain[1] > 120, `domain ${domain}`)
    assert.ok(ticks.length >= 2 && ticks.length <= 12)
    assert.ok(isIncreasing(ticks))
  }
})

test("fitAxis: a flat zero series sits on a 0-based axis", () => {
  const { domain, ticks } = fitAxis([0, 0, 0], 5)
  assert.equal(domain[0], 0)
  assert.ok(domain[1] > 0)
  assert.ok(isIncreasing(ticks))
})

test("fitAxis: negative values are not clipped", () => {
  const { domain, ticks } = fitAxis([-42, -5, 18], 5)
  assert.ok(domain[0] <= -42 && domain[1] >= 18)
  assert.ok(ticks.includes(0))
  assert.ok(isIncreasing(ticks))
})

test("fitAxis: ticks carry no floating-point drift", () => {
  const { ticks } = fitAxis([0.1, 0.7], 5)
  for (const tick of ticks) assert.equal(tick, Number(tick.toPrecision(12)))
  assert.ok(ticks.every((t) => String(t).length < 8), `ticks ${ticks}`)
})

test("zeroAxis: starts at zero and covers the maximum; zero or negative maximum gives 0–1", () => {
  const { domain, ticks } = zeroAxis(870, 5)
  assert.equal(domain[0], 0)
  assert.ok(domain[1] >= 870)
  assert.ok(isIncreasing(ticks))
  assert.deepEqual(zeroAxis(0, 5).domain, [0, 1])
  assert.deepEqual(zeroAxis(-3, 5).domain, [0, 1])
})
