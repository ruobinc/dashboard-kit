import assert from "node:assert/strict"
import { test } from "node:test"

import type { Mark } from "./layout.ts"
import { buildTransition, frameAt, labelOpacity, MORPH_MS, SWITCH_MS } from "./morph.ts"

const mark = (product: number, slot: number, x: number, y: number, w = 10, h = 10): Mark => ({
  key: `${product}:${slot}`,
  product,
  slot,
  x,
  y,
  w,
  h,
  rx: 2,
})

test("unmatched marks shrink into, and grow from, the nearest same-product survivor", () => {
  // Old view: product 0 in slots 0–3 along a row; new view keeps slots 0 and 1, far apart.
  const from = [mark(0, 0, 0, 0), mark(0, 1, 100, 0), mark(0, 2, 200, 0), mark(0, 3, 300, 0)]
  const to = [mark(0, 0, 0, 100), mark(0, 1, 300, 100)]
  const items = buildTransition(from, to)
  const exit2 = items.find((i) => i.key === "0:2")!
  const exit3 = items.find((i) => i.key === "0:3")!
  assert.equal(exit2.kind, "exit")
  // Slot 2 (x 200) is nearer slot 1's new place (x 300) than slot 0's (x 0).
  assert.deepEqual([exit2.to.x, exit3.to.x], [300, 300])
  const back = buildTransition(to, from)
  const enter2 = back.find((i) => i.key === "0:2")!
  assert.equal(enter2.kind, "enter")
  assert.equal(enter2.from.x, 300)
})

test("pairing stays within a product and is deterministic", () => {
  const from = [mark(0, 0, 0, 0), mark(1, 0, 0, 0), mark(1, 1, 500, 0)]
  const to = [mark(0, 0, 400, 0), mark(1, 0, 0, 0)]
  const items = buildTransition(from, to)
  assert.equal(items.find((i) => i.key === "1:1")!.to.x, 0) // into product 1's survivor, not product 0's
  assert.deepEqual(buildTransition(from, to), items)
})

test("every key of both views is in the transition exactly once", () => {
  const from = Array.from({ length: 45 * 6 }, (_, i) => mark(i % 6, Math.floor(i / 6), (i * 7) % 600, (i * 13) % 400))
  const to = Array.from({ length: 5 * 6 }, (_, i) => mark(i % 6, Math.floor(i / 6), i * 20, 50))
  const items = buildTransition(from, to)
  assert.equal(items.length, 45 * 6)
  assert.equal(new Set(items.map((i) => i.key)).size, 45 * 6)
  assert.equal(items.filter((i) => i.kind === "stay").length, 30)
})

test("frames start at the old geometry, end at the new one, and fade on schedule", () => {
  const [item] = buildTransition([mark(0, 0, 0, 0, 10, 10)], [mark(0, 0, 100, 50, 30, 30)])
  assert.deepEqual(frameAt(item, 0), { x: 0, y: 0, w: 10, h: 10, rx: 2, opacity: 1 })
  assert.deepEqual(frameAt(item, MORPH_MS), { x: 100, y: 50, w: 30, h: 30, rx: 2, opacity: 1 })
  const exit = buildTransition([mark(0, 0, 0, 0), mark(0, 1, 50, 0)], [mark(0, 0, 0, 0)]).find((i) => i.kind === "exit")!
  assert.equal(frameAt(exit, 0).opacity, 1)
  assert.equal(frameAt(exit, 200).opacity, 0.5)
  assert.equal(frameAt(exit, 400).opacity, 0)
  const enter = buildTransition([mark(0, 0, 0, 0)], [mark(0, 0, 0, 0), mark(0, 1, 50, 0)]).find((i) => i.kind === "enter")!
  assert.equal(frameAt(enter, 300).opacity, 0)
  assert.equal(frameAt(enter, 525).opacity, 0.5)
  assert.equal(frameAt(enter, MORPH_MS).opacity, 1)
  assert.deepEqual(labelOpacity(0), { old: 1, next: 0 })
  assert.deepEqual(labelOpacity(SWITCH_MS), { old: 0, next: 1 })
  assert.ok(MORPH_MS >= 600 && MORPH_MS <= 900)
})
