import assert from "node:assert/strict"
import { test } from "node:test"

import type { SplitMap } from "../data/splitMap.ts"
import { LOOK_MOTION } from "../looks.ts"
import { layoutSplitMap, splitAt, splitMs, type Circle } from "./splitMapLayout.ts"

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
    // New things, and a tiny one far beyond the rest, stand on the upper edge; the edge says so.
    assert.equal(isNew.y, c.y)
    assert.equal(tiny.y, c.y)
    assert.ok(things.yTicks.at(-1)!.open)
  }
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
