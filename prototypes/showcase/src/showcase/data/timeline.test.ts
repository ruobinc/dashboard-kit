import assert from "node:assert/strict"
import { test } from "node:test"

import { runningSum, Timeline } from "./timeline.ts"

// Three stores, two series, four days. A leads early, C overtakes at the end.
const timeline = () =>
  new Timeline({
    steps: ["d1", "d2", "d3", "d4"],
    things: ["A", "B", "C"],
    current: [
      [[5, 1, 0, 0], [1, 0, 0, 0]],
      [[2, 2, 2, 2], [0, 0, 0, 0]],
      [[0, 0, 1, 9], [0, 1, 1, 1]],
    ],
    previous: [
      [[3, 3, 3, 3], [0, 0, 0, 0]],
      [[1, 1, 1, 1], [0, 0, 0, 0]],
      [[0, 0, 0, 0], [0, 0, 0, 0]],
    ],
    shown: [true, true],
    fieldsCurrent: { sales: [8, 4, 4, 12] },
    fieldsPrevious: { sales: [4, 4, 4, 4] },
  })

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
  assert.equal(t.max, 13)
})

test("KPIs sum to the step in both periods; series totals follow the step", () => {
  const t = timeline()
  assert.deepEqual(t.kpis(1), { current: { sales: 12 }, previous: { sales: 8 } })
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

test("an unchecked series races at 0 but keeps its own total", () => {
  const t = new Timeline({ ...{ steps: ["d1"], things: ["A"], current: [[[2], [3]]], previous: [[[1], [1]]] }, shown: [true, false], fieldsCurrent: {}, fieldsPrevious: {} })
  assert.deepEqual(t.race(0, 1)[0].values, [2, 0])
  assert.deepEqual(t.seriesValues(0), [2, 3])
})
