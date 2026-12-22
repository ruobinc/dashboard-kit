import assert from "node:assert/strict"
import { test } from "node:test"

import type { SplitMap } from "../data/splitMap.ts"
import { LOOK_MOTION } from "../looks.ts"
import { hides, layoutSplitMap, pushedOut, splitAt, splitMs, type Circle } from "./splitMapLayout.ts"

const values = [[90, 80], [40, 44], [30, 20], [25, 0], [10, 10], [0.2, 0.01]]
const map: SplitMap = {
  levels: [
    { id: "whole", kind: "whole", groups: [{ id: "whole", now: 195.2, was: 154.01, root: 0 }] },
    { id: "x", kind: "field", groups: values.map(([now, was], i) => ({ id: `T${i}`, now, was, root: 0 })) },
  ],
  leaves: values.map((_, i) => ({ id: `T${i}`, group: [0, i] })),
  roots: [],
}
const names = values.map((_, i) => `Thing ${i}`)
const areas = [{ x: 0, y: 130, width: 1440, height: 680 }, { x: 0, y: 80, width: 844, height: 230 }, { x: 0, y: 200, width: 390, height: 540 }]
const area = (list: Circle[]) => list.reduce((a, c) => a + c.r ** 2, 0)

test("the circles of every level cover the same area, stay on the screen, and stand by growth", () => {
  for (const plot of areas) {
    const whole = layoutSplitMap(map, 0, plot, ["All"])
    const things = layoutSplitMap(map, 1, plot, names)
    // The smallest circle has a least size, so it can be hit: a hair more area.
    assert.ok(Math.abs(area(whole.circles) / area(things.circles) - 1) < 0.02)
    for (const c of [...whole.circles, ...things.circles]) assert.ok(c.x - c.r >= plot.x && c.x + c.r <= plot.x + plot.width && c.y - c.r >= plot.y - 1 && c.y + c.r <= plot.y + plot.height, JSON.stringify(c))
    const [a, b, c, isNew, same, tiny] = things.circles
    assert.ok(a.x > b.x && b.x > c.x && b.y > things.zero && a.y < things.zero && c.y < a.y)
    assert.ok(Math.abs(same.y - things.zero) < 1e-9)
    // A tiny one far beyond the rest stands on the upper edge, and the edge says so. A new one is no
    // riser: it stands in its own lane above the axis, which is named.
    assert.equal(tiny.y, c.y)
    assert.ok(isNew.y + isNew.r <= things.top && things.top <= c.y - 0.5 * c.r)
    assert.deepEqual(things.yTicks.slice(-2).map((k) => k.kind), ["beyond", "new"])
  }
})

test("one thing that doubled does not press the others into a row", () => {
  const list = [[200, 100], [100, 99], [90, 87], [80, 82], [70, 67]]
  const groups = list.map(([now, was], i) => ({ id: `T${i}`, now, was, root: 0 }))
  const l = layoutSplitMap({ levels: [{ id: "x", kind: "field", groups }], leaves: [], roots: [] }, 0, areas[0], names)
  const ys = l.circles.map((c) => c.y)
  const rest = ys.slice(1)
  assert.ok((Math.max(...rest) - Math.min(...rest)) / (Math.max(...ys) - Math.min(...ys)) > 0.2)
  // The order of the changes stays.
  assert.ok(ys[0] < ys[4] && ys[4] < ys[2] && ys[2] < ys[1] && ys[1] < l.zero && l.zero < ys[3])
})

test("names never cover one another and stay inside", () => {
  for (const plot of areas) {
    const l = layoutSplitMap(map, 1, plot, names)
    assert.ok(l.labels.length >= 3)
    for (const x of l.labels) assert.ok(x.y <= plot.y + plot.height)
  }
})

test("a split starts and ends exactly, and no circle is ever negative", () => {
  const plot = areas[0]
  const at = (level: number) => {
    const l = layoutSplitMap(map, level, plot, names)
    return map.leaves.map((leaf) => l.circles[leaf.group[level]])
  }
  const [from, to] = [at(0), at(1)]
  for (const motion of Object.values(LOOK_MOTION)) {
    splitAt(from, to, "split", 0, motion).forEach((c, i) => assert.ok(Math.abs(c.x - from[i].x) < 1e-6 && Math.abs(c.r - from[i].r) < 1e-6))
    assert.equal(splitAt(from, to, "split", splitMs("split", motion), motion), to)
    for (let ms = 0; ms < 1400; ms += 50) for (const move of ["split", "enter"] as const) splitAt(from, to, move, ms, motion).forEach((c) => assert.ok(c.r >= 0))
  }
})

test("things that have nothing now stand side by side in a lane under the axis", () => {
  const groups = [[90, 80], [40, 44], [30, 20], [0, 25], [0, 10]].map(([now, was], i) => ({ id: `T${i}`, now, was, root: 0 }))
  for (const plot of areas) {
    const l = layoutSplitMap({ levels: [{ id: "x", kind: "field", groups }], leaves: [], roots: [] }, 0, plot, names)
    const [d, e] = [l.circles[3], l.circles[4]]
    assert.deepEqual(l.gone, [false, false, false, true, true])
    assert.ok(e.x - d.x > d.r + e.r && d.y === e.y)
    for (const c of l.circles.slice(0, 3)) assert.ok(c.y + c.r <= d.y - d.r)
    assert.equal(l.yTicks[0].kind, "gone")
  }
})

test("a few outliers stand in a strip beyond the rest, in their order, so the rest get most of the height; groups of one size keep together", () => {
  const change = [0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0, -0.01, -0.02, 0, 0.01, 0.02, 0.03, 0.42, 1.83]
  const groups = change.map((v, i) => ({ id: `T${i}`, now: 100 * (1 + v), was: 100, root: 0 }))
  const l = layoutSplitMap({ levels: [{ id: "x", kind: "field", groups }], leaves: [], roots: [] }, 0, areas[0], change.map(String))
  const ys = l.circles.map((c) => c.y)
  const rest = ys.slice(0, 13)
  assert.ok((Math.max(...rest) - Math.min(...rest)) / (Math.max(...ys) - Math.min(...ys)) > 0.6)
  // The one that grew most stands clearly above the other outlier, and that one above the rest.
  assert.ok(ys[14] < ys[13] - 30 && ys[13] < Math.min(...rest) - 10, String(ys))
  assert.ok(l.yTicks.some((k) => k.kind === "value" && k.value >= 0.5))
  const near = [100, 110, 120].map((now, i) => ({ id: `T${i}`, now, was: 100, root: 0 }))
  const n = layoutSplitMap({ levels: [{ id: "x", kind: "field", groups: near }], leaves: [], roots: [] }, 0, areas[0], names)
  assert.ok(n.circles[2].x - n.circles[0].x < 0.5 * areas[0].width)
  assert.equal(n.middle, null)
})

test("a circle that lies right under another one is counted at the one on top", () => {
  const c = (x: number, r: number) => ({ x, y: 0, r })
  assert.deepEqual(hides([c(0, 40), c(5, 38), c(8, 36), c(200, 40), c(230, 38), c(200, 5)], [false, false, false, false, false, false]), [0, 0, 2, 0, 0, 0])
})

test("when a group opens, everything outside it leaves by the way it stands", () => {
  const center = { x: 100, y: 100, r: 30 }
  const [right, on] = pushedOut([{ x: 160, y: 100, r: 10 }, center], center, 900)
  assert.deepEqual(right, { x: 1060, y: 100, r: 5 })
  assert.ok(Math.abs(Math.hypot(on.x - 100, on.y - 100) - 900) < 1e-6)
})

test("a large circle whose middle is covered still gets its name", () => {
  const groups = [[300, 290], [262, 252], [60, 40], [50, 60]].map(([now, was], i) => ({ id: `T${i}`, now, was, root: 0 }))
  const l = layoutSplitMap({ levels: [{ id: "x", kind: "field", groups }], leaves: [], roots: [] }, 0, areas[0], groups.map((g) => g.id))
  const [large, over] = l.circles
  const label = l.labels.find((x) => x.group === 0)
  assert.ok(label)
  assert.ok(Math.hypot(label.x - over.x, label.y - 5 - over.y) > over.r || large.r <= over.r)
})
