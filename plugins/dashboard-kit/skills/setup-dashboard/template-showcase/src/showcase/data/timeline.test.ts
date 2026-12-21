import assert from "node:assert/strict"
import { test } from "node:test"

import { runningSum, Timeline, type TimelineInput } from "./timeline.ts"

// Three stores, two series, four days. A leads early, C overtakes at the end.
// "tx" (transactions) is one per sale unit of 2, so sales / tx = 2 everywhere.
const sales: TimelineInput["current"][string] = [
  [[5, 1, 0, 0], [1, 0, 0, 0]],
  [[2, 2, 2, 2], [0, 0, 0, 0]],
  [[0, 0, 1, 9], [0, 1, 1, 1]],
]
const salesBefore: TimelineInput["current"][string] = [
  [[3, 3, 3, 3], [0, 0, 0, 0]],
  [[1, 1, 1, 1], [0, 0, 0, 0]],
  [[0, 0, 0, 0], [0, 0, 0, 0]],
]
const half = (byThing: number[][][]) => byThing.map((bySeries) => bySeries.map((v) => v.map((x) => x / 2)))
const input = (shown = [true, true]): TimelineInput => ({
  steps: ["d1", "d2", "d3", "d4"],
  things: ["A", "B", "C"],
  measure: "sales",
  current: { sales, tx: half(sales) },
  previous: { sales: salesBefore, tx: half(salesBefore) },
  shown,
})
const timeline = () => new Timeline(input())

test("running sums add up step by step", () => {
  assert.deepEqual(runningSum([1, 2, 3]), [1, 3, 6])
})

test("the race orders things by their running total and carries last period's pace", () => {
  const t = timeline()
  assert.deepEqual(t.race(0, 3).map((b) => b.id), ["A", "B", "C"])
  assert.deepEqual(t.race(3, 3).map((b) => b.id), ["C", "B", "A"])
  const a = t.race(1, 1)[0]
  assert.deepEqual(a.values, [6, 1])
  assert.deepEqual(a.previous, [6, 0])
  assert.equal(t.max(), 13)
})

test("KPIs sum to the step in both periods; series totals follow the step", () => {
  const t = timeline()
  assert.deepEqual(t.kpis(1), { current: { sales: 12, tx: 6 }, previous: { sales: 8, tx: 4 } })
  assert.deepEqual(t.seriesValues(3), [24, 4])
  assert.deepEqual(t.kpis(99), t.kpis(3))
})

test("movers: rank changes between two steps, a thing with nothing yet is not a climber", () => {
  const t = timeline()
  const { up, down } = t.movers(1, 3)
  assert.deepEqual(up.map((m) => [m.id, m.was, m.rank, m.change]), [["C", 3, 1, 2]])
  assert.deepEqual(down.map((m) => m.id), ["A"])
  assert.deepEqual(t.movers(0, 3).up, [])
})

test("an unchecked series races at 0, leaves the KPIs, but keeps its own total", () => {
  const t = new Timeline(input([true, false]))
  assert.deepEqual(t.race(0, 1)[0].values, [5, 0])
  assert.deepEqual(t.seriesValues(0), [7, 1])
  assert.equal(t.kpis(0).current.sales, 7)
})

test("index: each thing against its own total at the same point last period; no base, no index", () => {
  const t = timeline()
  // Day 2: A 7 vs 6 → 117, B 4 vs 2 → 200, C 1 vs 0 → none.
  const race = t.race(1, 3, { index: true })
  assert.deepEqual(race.map((b) => b.id), ["B", "A"])
  assert.deepEqual(race[0].values, [4, 0])
  // C has no base, so no rank: the pin's count is the two that have one.
  assert.deepEqual([...t.ranks(1, { index: true })], [["B", 1], ["A", 2]])
  assert.equal(t.max({ index: true }), undefined)
  // C has no index at day 2, so it is no mover in index mode.
  assert.ok(!t.movers(1, 3, 4, { index: true }).up.some((m) => m.id === "C"))
})

test("without: one thing leaves every sum, rank and KPI", () => {
  const t = timeline()
  const a = { without: "C" }
  assert.deepEqual(t.race(3, 3, a).map((b) => b.id), ["B", "A"])
  assert.deepEqual([...t.ranks(3, a)], [["B", 1], ["A", 2]])
  assert.deepEqual(t.kpis(3, a).current, { sales: 15, tx: 7.5 })
  assert.deepEqual(t.kpis(3, a).previous, { sales: 16, tx: 8 })
  assert.deepEqual(t.seriesValues(3, a), [14, 1])
})

test("What-if: one series lifted now, with the declared fields; the past never moves", () => {
  const t = timeline()
  // Series 0 of the current period +50%; tx moves with it.
  const a = { lift: { series: 0, by: 0.5, fields: ["tx"] } }
  const k = t.kpis(3, a)
  assert.equal(k.current.sales, 24 * 1.5 + 4)
  assert.equal(k.current.tx, (24 * 1.5 + 4) / 2)
  assert.deepEqual(k.previous, t.kpis(3).previous)
  assert.deepEqual(t.seriesValues(3, a), [36, 4])
  assert.deepEqual(t.race(1, 1, a)[0].values, [9, 1])
  assert.deepEqual(t.race(1, 1, a)[0].previous, [6, 0])
  // Without "tx" in the declaration, only sales move: sales per transaction rises.
  const only = t.kpis(3, { lift: { series: 0, by: 0.5, fields: [] } })
  assert.equal(only.current.tx, 14)
  // The fixed axis grows with the lift.
  assert.equal(t.max(a), 18)
})
