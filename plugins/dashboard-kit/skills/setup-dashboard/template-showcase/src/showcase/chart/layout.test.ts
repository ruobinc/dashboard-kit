import assert from "node:assert/strict"
import { test } from "node:test"

import type { Bucket } from "../data/model.ts"
import { bubbleCircles, layoutBars, layoutBubbles, layoutTreemap, type Rect } from "./layout.ts"

const rect: Rect = { x: 304, y: 96, width: 832, height: 716 }
const fmt = { bucket: (b: Bucket) => b.id, value: (v: number) => String(Math.round(v)) }

function seeded(n: number, seed = 1) {
  let a = seed
  const random = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: n }, (_, i) => ({
    id: `b${i}`,
    values: Array.from({ length: 6 }, () => 100 + random() * 900 * (1 + (n - i) / n)),
  }))
}

const inside = (r: Rect, x: number, y: number, w: number, h: number) =>
  x >= r.x - 1e-6 && y >= r.y - 1e-6 && x + w <= r.x + r.width + 1e-6 && y + h <= r.y + r.height + 1e-6

test("every view gives one finite mark per product × bucket, inside the plot area", () => {
  for (const [layout, n] of [[layoutBars, 30], [layoutBars, 14], [layoutTreemap, 45], [layoutBubbles, 5]] as const) {
    const buckets = seeded(n)
    const { marks } = layout(buckets, rect, fmt)
    assert.equal(marks.length, n * 6)
    assert.equal(new Set(marks.map((m) => m.key)).size, n * 6)
    for (const m of marks) {
      assert.ok([m.x, m.y, m.w, m.h, m.rx].every(Number.isFinite), `${m.key} has a non-finite value`)
      assert.ok(inside(rect, m.x, m.y, m.w, m.h), `${m.key} is outside the plot area`)
    }
  }
})

test("bar heights are proportional to values", () => {
  const buckets = seeded(14)
  const { marks } = layoutBars(buckets, rect, fmt)
  const ratios = marks.filter((m) => m.h > 2).map((m) => (m.h + 1) / buckets[m.slot].values[m.product])
  assert.ok(Math.max(...ratios) / Math.min(...ratios) < 1 + 1e-9)
})

test("treemap store areas are proportional to sales (gaps compensated)", () => {
  const buckets = seeded(45)
  const { marks } = layoutTreemap(buckets, rect, fmt)
  const area = new Map<number, number>()
  for (const m of marks) area.set(m.slot, (area.get(m.slot) ?? 0) + m.w * m.h)
  const ratios = buckets.map((b, slot) => (area.get(slot) ?? 0) / b.values.reduce((a, v) => a + v, 0))
  const spread = Math.max(...ratios) / Math.min(...ratios)
  assert.ok(spread < 1.02, `store area / sales varies by ${spread.toFixed(2)}×`)
})

test("payment circles are area-true: outer ∝ method total, inner ∝ product value with one factor", () => {
  const buckets = seeded(5)
  buckets[3].values = buckets[3].values.map((v, i) => (i === 0 ? v * 6 : v * 0.3)) // a lopsided mix
  const circles = bubbleCircles(buckets, rect)
  const outer = circles.map((c) => (c.r * c.r) / c.total)
  assert.ok(Math.max(...outer) / Math.min(...outer) < 1 + 1e-9)
  const inner = circles.flatMap((c) => c.inner.map((i) => (i.r * i.r) / i.value))
  assert.ok(Math.max(...inner) / Math.min(...inner) < 1 + 1e-9)
  for (const c of circles) for (const i of c.inner) assert.ok(Math.hypot(i.cx - c.cx, i.cy - c.cy) + i.r <= c.r + 1e-6)
})

test("hidden products collapse to zero size without NaN", () => {
  const buckets = seeded(5).map((b) => ({ ...b, values: b.values.map((v, i) => (i === 2 ? 0 : v)) }))
  for (const layout of [layoutBars, layoutTreemap, layoutBubbles]) {
    const { marks } = layout(buckets, rect, fmt)
    for (const m of marks.filter((m) => m.product === 2)) assert.ok(m.w * m.h === 0 || m.h === 0)
    for (const m of marks) assert.ok([m.x, m.y, m.w, m.h].every(Number.isFinite))
  }
  const empty = seeded(5).map((b) => ({ ...b, values: b.values.map(() => 0) }))
  for (const layout of [layoutBars, layoutTreemap, layoutBubbles]) {
    for (const m of layout(empty, rect, fmt).marks) assert.ok([m.x, m.y, m.w, m.h].every(Number.isFinite))
  }
})
