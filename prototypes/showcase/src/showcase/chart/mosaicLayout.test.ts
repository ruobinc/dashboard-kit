import assert from "node:assert/strict"
import { test } from "node:test"

import { LOOK_MOTION, MOSAIC_MOTION } from "../looks.ts"
import { levelled, mosaicAt, mosaicCells, mosaicFrame, mosaicMs, type MosaicFrame } from "./mosaicLayout.ts"

const byRegion = [[30, 10, 20], [5, 25, 10]]
// The same three series totals (35, 35, 30), cut in four.
const byWeek = [[10, 5, 5], [5, 10, 5], [15, 10, 10], [5, 10, 10]]
const area = { x: 48, y: 120, width: 1300, height: 640 }
const close = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`)
const colorArea = (f: MosaicFrame, s: number) => f.reduce((sum, c) => sum + c.w * c.share[s], 0)

test("a color's area is its amount in every cut", () => {
  for (const groups of [byRegion, byWeek]) {
    const f = mosaicFrame(groups)
    ;[0.35, 0.35, 0.3].forEach((share, s) => close(colorArea(f, s), share))
    close(f.reduce((a, c) => a + c.w, 0), 1)
    for (const c of f) close(c.share.reduce((a, b) => a + b, 0), 1)
  }
})

test("changing the cut never changes a color's area, and nothing jumps when the columns are cut anew", () => {
  const from = mosaicFrame(byRegion)
  const to = mosaicFrame(byWeek)
  const level = levelled(to, byWeek)
  for (const motion of [LOOK_MOTION["editorial-paper"], LOOK_MOTION.risograph]) {
    const end = mosaicMs("cut", motion)
    for (const ms of [0, 100, MOSAIC_MOTION.level - 1, MOSAIC_MOTION.level]) {
      const f = mosaicAt(from, to, level, "cut", ms, motion)
      ;[0.35, 0.35, 0.3].forEach((share, s) => close(colorArea(f, s), share))
    }
    // The last frame of the old columns and the first of the new ones look the same.
    const [a, b] = [MOSAIC_MOTION.level - 0.01, MOSAIC_MOTION.level].map((ms) => mosaicAt(from, to, level, "cut", ms, motion))
    ;[a, b].forEach((f) => f.forEach((c) => [0.35, 0.35, 0.3].forEach((share, s) => close(c.share[s], share, 1e-3))))
    assert.equal(mosaicAt(from, to, level, "cut", end, motion), to)
    // Every column is always full.
    for (let ms = 0; ms <= end; ms += 40) for (const c of mosaicAt(from, to, level, "cut", ms, motion)) close(c.share.reduce((x, y) => x + y, 0), 1)
  }
})

test("a lit series stands on the baseline; an opened column widens and the rest keep their proportions", () => {
  for (const c of mosaicFrame(byWeek, { lit: 2 })) assert.equal(c.base[2], 0)
  const f = mosaicFrame(byWeek, { open: 1 })
  close(f[1].w, 0.6)
  close(f[2].w / f[0].w, 35 / 20)
  // A column that is already wide stays as it is.
  close(mosaicFrame([[80], [20]], { open: 0 })[0].w, 0.8)
})

test("cells stay inside the area, apart, and none is negative", () => {
  for (const a of [area, { x: 12, y: 80, width: 820, height: 200 }, { x: 12, y: 150, width: 366, height: 560 }]) {
    const cells = mosaicCells(mosaicFrame([...byWeek, [0, 0.01, 0]], { lit: 1 }), a)
    cells.flat().forEach((c) => assert.ok(c.w >= 0 && c.h >= 0 && c.x >= a.x && c.x + c.w <= a.x + a.width + 1e-6 && c.y >= a.y && c.y + c.h <= a.y + a.height + 1e-6))
    for (let k = 1; k < cells.length; k++) assert.ok(cells[k][0].x >= cells[k - 1][0].x + cells[k - 1][0].w)
  }
})
