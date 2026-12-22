import assert from "node:assert/strict"
import { test } from "node:test"

import type { Bucket } from "../data/model.ts"
import {
  bubbleCircles,
  dodge,
  layoutBars,
  layoutBeeswarm,
  layoutBridge,
  layoutBubbles,
  layoutCalendar,
  layoutDumbbell,
  layoutRace,
  layoutTreemap,
  layoutWaffle,
  markKey,
  textWidth,
  toIndex,
  toShares,
  niceUnit,
  WAFFLE_MAX_SQUARES,
  waffleCounts,
  type Rect,
} from "./layout.ts"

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

// New forms (stop F) --------------------------------------------------------------

const days = (n: number, from = "2026-11-23") =>
  seeded(n).map((b, i) => {
    const d = new Date(`${from}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + i)
    return { ...b, id: d.toISOString().slice(0, 10) }
  })

test("calendar: one mark per product × day, inside the plot, days in Monday-first columns", () => {
  for (const n of [7, 28, 31]) {
    const buckets = days(n, "2026-11-25") // a Wednesday
    const { marks, frames } = layoutCalendar(buckets, rect, fmt)
    assert.equal(marks.length, n * 6)
    for (const m of marks) assert.ok(inside(rect, m.x, m.y, m.w, m.h), `${m.key} outside`)
    assert.equal(frames?.length, n)
    // The first day is a Wednesday: two empty columns before it; the sixth day (Monday) starts row 2.
    const f = frames!
    assert.ok(f[0].x > f[5].x && f[5].y > f[0].y)
    assert.ok(Math.abs(f[5].x - (f[0].x - 2 * (f[1].x - f[0].x))) < 1e-6)
  }
})

test("calendar: fill heights are proportional to values", () => {
  const buckets = days(28)
  const { marks } = layoutCalendar(buckets, rect, fmt)
  const ratios = marks.filter((m) => m.h > 2).map((m) => (m.h + 1) / buckets[m.slot].values[m.product])
  assert.ok(Math.max(...ratios) / Math.min(...ratios) < 1 + 1e-9)
})

test("waffle: nice units, whole squares that add up, plain key on the first square", () => {
  assert.equal(niceUnit(1234), 2000)
  assert.equal(niceUnit(2000), 2000)
  assert.equal(niceUnit(0.3), 0.5)
  assert.deepEqual(waffleCounts([2.4, 2.6, 5], 1), [2, 3, 5])
  assert.deepEqual(waffleCounts([1.5, 1.5], 1), [2, 1])
  const buckets = seeded(5)
  const unit = niceUnit(Math.max(...buckets.map((b) => b.values.reduce((a, v) => a + v, 0))) / WAFFLE_MAX_SQUARES)
  const { marks, labels } = layoutWaffle(buckets, rect, { ...fmt, unit: (v) => `= ${v}` })
  assert.equal(new Set(marks.map((m) => m.key)).size, marks.length)
  for (const m of marks) assert.ok(inside(rect, m.x, m.y, m.w, m.h), `${m.key} outside`)
  buckets.forEach((b, slot) => {
    const squares = marks.filter((m) => m.slot === slot && m.w > 0).length
    assert.equal(squares, Math.round(b.values.reduce((a, v) => a + v, 0) / unit))
    for (let p = 0; p < 6; p++) assert.ok(marks.some((m) => m.key === markKey(p, slot)), `missing ${markKey(p, slot)}`)
  })
  assert.ok(labels.some((l) => l.text === `= ${unit}`))
})

test("beeswarm: dots never overlap, x follows the value, dots stay in the plot", () => {
  assert.deepEqual(dodge([0, 0, 0], 5, 100), [0, 11.5, -11.5])
  assert.equal(dodge([0, 0, 0], 5, 10), null)
  for (const n of [12, 45, 200]) {
    const buckets = seeded(n)
    const { marks } = layoutBeeswarm(buckets, rect, { ...fmt, series: (i) => `s${i}` })
    assert.equal(marks.length, n * 6)
    for (const m of marks) assert.ok(inside(rect, m.x, m.y, m.w, m.h), `${m.key} outside (n = ${n})`)
    for (let p = 0; p < 6; p++) {
      const lane = marks.filter((m) => m.product === p)
      // x is linear in the value: the slope between any two dots is the same.
      const slope = (a: (typeof lane)[number], b: (typeof lane)[number]) =>
        (a.x - b.x) / (buckets[a.slot].values[p] - buckets[b.slot].values[p])
      const s0 = slope(lane[0], lane[1])
      for (let i = 2; i < lane.length; i++) assert.ok(Math.abs(slope(lane[0], lane[i]) - s0) < 1e-6 * Math.abs(s0) + 1e-9)
      if (n <= 45)
        for (let i = 0; i < lane.length; i++)
          for (let j = i + 1; j < lane.length; j++) {
            const a = lane[i]
            const b = lane[j]
            const d = Math.hypot(a.x - b.x, a.y - b.y)
            assert.ok(d >= a.w - 1e-6, `${a.key} overlaps ${b.key}`)
          }
    }
  }
})

test("beeswarm: lanes of unchecked series are left out", () => {
  const buckets = seeded(20).map((b) => ({ ...b, values: b.values.map((v, i) => (i === 2 ? 0 : v)) }))
  const { marks, labels } = layoutBeeswarm(buckets, rect, { ...fmt, series: (i) => `s${i}` })
  assert.ok(!marks.some((m) => m.product === 2))
  assert.ok(!labels.some((l) => l.text === "s2"))
})

test("dumbbell: two dots per row at the totals, links colored by good news", () => {
  const buckets = seeded(8).map((b, i) => ({ ...b, previous: b.values.map((v) => v * (i % 2 ? 0.8 : 1.2)) }))
  for (const good of ["up", "down"] as const) {
    const { marks, rules } = layoutDumbbell(buckets, rect, { ...fmt, good })
    assert.equal(marks.length, 16)
    for (const m of marks) assert.ok(inside(rect, m.x, m.y, m.w, m.h), `${m.key} outside`)
    buckets.forEach((_, slot) => {
      const now = marks.find((m) => m.key === `now:${slot}`)!
      const was = marks.find((m) => m.key === `was:${slot}`)!
      assert.equal(now.tone, "now")
      assert.equal(was.tone, "was")
      assert.equal(now.y, was.y)
      const grew = slot % 2 === 1
      assert.equal(now.x > was.x, grew)
      const link = rules.find((r) => r.key === `link-${slot}`)!
      assert.equal(link.tone, grew === (good === "up") ? "good" : "bad")
    })
  }
})

test("dumbbell: no previous total gives a flat link; the key sits above the rows", () => {
  const buckets = [{ id: "new", values: [10, 10, 0, 0, 0, 0], previous: [0, 0, 0, 0, 0, 0] }, { id: "old", values: [5, 5, 0, 0, 0, 0], previous: [4, 4, 0, 0, 0, 0] }]
  const { rules, labels, marks } = layoutDumbbell(buckets, rect, { ...fmt, dumbbellKey: "key" })
  assert.equal(rules.find((r) => r.key === "link-0")!.tone, "flat")
  const key = labels.find((l) => l.key === "bell-key")!
  assert.ok(marks.every((m) => m.y > key.y), "every dot is below the key")
})

test("text width counts Japanese characters as a full em", () => {
  assert.equal(textWidth("決済", 12), 24)
  assert.ok(textWidth("ab", 12) < textWidth("決済", 12))
})

test("shares: each bar sums to 1, a dumbbell compares shares of each period's total", () => {
  const bars = toShares("bars", [{ id: "a", values: [1, 3] }, { id: "b", values: [0, 0] }])
  assert.deepEqual(bars.map((b) => b.values), [[0.25, 0.75], [0, 0]])
  const bells = toShares("dumbbell", [
    { id: "a", values: [30, 10], previous: [10, 10] },
    { id: "b", values: [60, 0], previous: [60, 20] },
  ])
  assert.deepEqual(bells.map((b) => b.values.reduce((x, v) => x + v, 0)), [0.4, 0.6])
  assert.deepEqual(bells.map((b) => b.previous!.reduce((x, v) => x + v, 0)), [0.2, 0.8])
})

test("100% bars top out at 100%, even when the shares sum to a hair over 1", () => {
  const bars = toShares("bars", [{ id: "a", values: [0.1, 0.2, 0.3, 0.4, 0.7, 0.9] }])
  const out = layoutBars(bars, { x: 0, y: 0, width: 400, height: 300 }, { bucket: () => "", value: (v) => `${v}` })
  assert.deepEqual(out.labels.filter((l) => l.key.startsWith("tick")).map((l) => l.text), ["0", "0.25", "0.5", "0.75", "1"])
})

test("the race: rows in order with a shadow each, names follow the shadow, the key sits above the rows", () => {
  const race: Bucket[] = [
    { id: "a", values: [30, 20], previous: [40, 10] },
    { id: "b", values: [10, 5], previous: [5, 5] },
  ]
  const { marks, labels } = layoutRace(race, rect, { ...fmt, raceMax: 60, raceKey: "key", rank: (_b, i) => i + 1 })
  const ghosts = marks.filter((m) => m.tone === "ghost")
  assert.deepEqual(ghosts.map((g) => g.key), ["ghost:@a", "ghost:@b"])
  const name = labels.find((l) => l.key === "row-a")
  assert.equal(name?.follow, "ghost:@a")
  const key = labels.find((l) => l.key === "race-key")
  assert.ok(key && key.y < ghosts[0].y, "the key is above the first row")
  // The shadow is the previous total on the same scale as the bars.
  const bars = marks.filter((m) => !m.tone && m.key.endsWith(":@a"))
  const barsWidth = bars.reduce((w, m) => w + m.w, 0)
  assert.ok(Math.abs(ghosts[0].w - barsWidth) < 3, `${ghosts[0].w} vs ${barsWidth}`)
})

test("the index race: every shadow ends at 100; goal marks sit at the goal and only with a goal", () => {
  const race: Bucket[] = [
    { id: "a", values: [30, 30], previous: [40, 10] },
    { id: "b", values: [10, 5], previous: [10, 5] },
  ]
  const index = toIndex(race)
  assert.deepEqual(index[0].values, [60, 60])
  assert.deepEqual(index[0].previous, [80, 20])
  assert.deepEqual(index[1].values, [200 / 3, 100 / 3])
  const withGoal = layoutRace(race, rect, { ...fmt, raceMax: 80, goal: (b) => (b.id === "a" ? 70 : undefined) })
  const goals = withGoal.marks.filter((m) => m.tone === "goal")
  assert.deepEqual(goals.map((g) => g.key), ["goal:@a"])
  const shadow = withGoal.marks.find((m) => m.key === "ghost:@a")!
  // The goal's center is at 70 on the same scale as the shadow (50).
  assert.ok(Math.abs(goals[0].x + goals[0].w / 2 - shadow.x - (shadow.w * 70) / 50) < 0.5)
  assert.equal(layoutRace(race, rect, fmt).marks.filter((m) => m.tone === "goal").length, 0)
})

test("the bridge: steps float from where the one above ended, the net bar starts at zero, tones follow good news", () => {
  const b = (id: string, now: number, was: number): Bucket => ({ id, values: [now], previous: [was] })
  // +30, +10, −15, net +25.
  const buckets = [b("a", 130, 100), b("b", 60, 50), b("c", 35, 50), b("__net__", 225, 200)]
  const out = layoutBridge(buckets, rect, { ...fmt, bridgeKey: "key" })
  const steps = out.marks
  assert.equal(steps.length, 4)
  const zero = out.rules.find((r) => r.tone === "zero")!
  assert.ok(zero, "a zero rule")
  const px = (steps[0].w) / 30
  // Each step starts where the one above ended.
  assert.ok(Math.abs(steps[0].x - zero.x1) < 1e-6)
  assert.ok(Math.abs(steps[1].x - (steps[0].x + steps[0].w)) < 1e-6)
  assert.ok(Math.abs(steps[2].x + steps[2].w - (steps[1].x + steps[1].w)) < 1e-6)
  assert.ok(Math.abs(steps[2].w - 15 * px) < 1e-6)
  // The net bar starts at zero and is as long as the sum of the steps.
  assert.ok(Math.abs(steps[3].x - zero.x1) < 1e-6)
  assert.ok(Math.abs(steps[3].w - 25 * px) < 1e-6)
  assert.deepEqual(steps.map((m) => m.tone), ["good", "good", "bad", "net"])
  // Fewer is better (tickets): a rise is bad news.
  const down = layoutBridge(buckets, rect, { ...fmt, good: "down" })
  assert.deepEqual(down.marks.map((m) => m.tone), ["bad", "bad", "good", "net"])
  // Joins between steps, none into the net bar; the key sits above the rows.
  assert.equal(out.rules.filter((r) => r.key.startsWith("join-")).length, 2)
  const key = out.labels.find((l) => l.key === "bridge-key")!
  assert.ok(key.y < steps[0].y)
  // A change of zero still marks its row.
  const flat = layoutBridge([b("a", 10, 10), b("__net__", 10, 10)], rect, fmt)
  assert.ok(flat.marks.every((m) => m.w >= 2))
  assert.equal(flat.marks[0].tone, "flat")
})

test("bubbles in a row stay inside a wide, low area, apart, and keep areas true", () => {
  const buckets = [90, 40, 10].map((v, i) => ({ id: String(i), values: [v * 0.6, v * 0.4] }))
  const rect = { x: 10, y: 100, width: 1200, height: 200 }
  const circles = bubbleCircles(buckets, rect, true)
  for (const c of circles) assert.ok(c.cx - c.r >= 10 && c.cx + c.r <= 1210 && c.cy - c.r >= 100 && c.cy + c.r + 24 <= 300.001)
  for (let i = 1; i < 3; i++) assert.ok(circles[i].cx - circles[i].r > circles[i - 1].cx + circles[i - 1].r)
  assert.ok(Math.abs((circles[0].r / circles[1].r) ** 2 - 90 / 40) < 1e-9)
})
