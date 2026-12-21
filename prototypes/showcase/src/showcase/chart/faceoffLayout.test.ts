import assert from "node:assert/strict"
import { test } from "node:test"

import { LOOK_MOTION } from "../looks.ts"
import type { Win } from "../data/versus.ts"
import { faceoffFrame, layoutFaceoff, moveMs, tickStep, type FaceoffLayout } from "./faceoffLayout.ts"

const plot = { x: 0, y: 130, width: 1440, height: 680 }
const steps = Array.from({ length: 28 }, (_, i) => `d${i}`)
const wins = steps.map((step, i): Win => ({ step, values: [1, 2], winner: i === 5 ? null : i % 3 === 0 ? 0 : 1 }))
const at = (values: [number[], number[]], area = plot) => layoutFaceoff({ values, names: values[0].map((_, i) => `Row ${i}`), wins, steps, plot: area })
const motion = LOOK_MOTION["obsidian-stage"]
const plain = (l: FaceoffLayout) => ({ bars: l.bars, dots: l.dots, shift: 0 })

test("both sides share one scale, grow from the spine and stay inside the plot", () => {
  for (const area of [plot, { x: 0, y: 80, width: 844, height: 250 }, { x: 0, y: 110, width: 390, height: 600 }]) {
    const l = at([[100, 50, 0], [25, 80, 10]], area)
    const [a, b] = l.bars
    assert.ok(Math.abs(a[0].w / b[0].w - 4) < 1e-9)
    for (const bar of a) assert.ok(Math.abs(bar.x + bar.w - (a[0].x + a[0].w)) < 1e-9 && bar.x >= area.x)
    for (const bar of b) assert.ok(bar.x === b[0].x && bar.x + bar.w <= area.x + area.width)
    assert.ok(l.rows.at(-1)!.y + l.rows.at(-1)!.height <= l.strip.y)
    for (const t of l.ticks) assert.ok(t.y < l.strip.y)
  }
})

test("one dot per day on its winner's side, none for a tie, none on another", () => {
  const l = at([[1], [1]], { x: 0, y: 110, width: 390, height: 600 })
  const shown = l.dots.filter((d) => d.o > 0)
  assert.equal(shown.length, 27)
  assert.equal(shown.filter((d) => d.x < l.center).length, 10)
  assert.equal(new Set(shown.map((d) => `${d.x.toFixed(2)},${d.y.toFixed(2)}`)).size, 27)
  assert.ok(l.lines > 1 && l.gap >= 6)
})

test("the label in the middle never covers a dot", () => {
  const l = layoutFaceoff({ values: [[1], [1]], names: ["A"], wins, steps, plot: { x: 0, y: 80, width: 734, height: 210 }, labelWidth: 130 })
  for (const d of l.dots.filter((d) => d.o > 0)) assert.ok(Math.abs(d.x - l.center) >= 65 + l.dotSize / 2)
})

test("ticks are round and few", () => {
  assert.equal(tickStep(61_000, 4), 20_000)
  assert.equal(tickStep(4, 4), 1)
  assert.equal(tickStep(0, 4), 1)
})

test("another breakdown closes every bar before new ones open: no bar is both", () => {
  const from = at([[100, 50, 20], [25, 80, 10]])
  const to = at([[70, 60], [90, 30]])
  const mid = faceoffFrame(plain(from), to, "rows", 199, motion, 0)
  assert.equal(mid.bars[0].length, 3)
  assert.ok(Math.max(...mid.bars[0].map((b) => b.w)) < 0.03 * from.bars[0][0].w)
  const open = faceoffFrame(plain(from), to, "rows", 201, motion, 0)
  assert.equal(open.bars[0].length, 2)
  assert.ok(Math.max(...open.bars[0].map((b) => b.w)) < 0.05 * to.bars[0][0].w)
})

test("every move ends exactly on the layout, with the line back in the middle; the winner pushes first", () => {
  const from = at([[100, 50], [25, 80]])
  const to = at([[70, 60], [90, 30]])
  for (const move of ["enter", "swap", "rows", "fit"] as const)
    assert.deepEqual(faceoffFrame(plain(from), to, move, moveMs(move, motion), motion, 1), plain(to))
  const early = moveMs("swap", motion) * 0.2
  assert.ok(faceoffFrame(plain(from), to, "swap", early, motion, 0).shift > 5)
  assert.ok(faceoffFrame(plain(from), to, "swap", early, motion, 1).shift < -5)
})
