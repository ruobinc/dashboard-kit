import assert from "node:assert/strict"
import { test } from "node:test"

import type { Mark } from "./chart/layout.ts"
import type { ViewSpec } from "./recipe.types.ts"
import { brightMarks, findThings, rankingRows, standing, toggleSelection } from "./select.ts"

const mark = (product: number, slot: number, w = 10): Mark => ({ key: `${product}:${slot}`, product, slot, x: 0, y: 0, w, h: 10, rx: 0 })
const marks = [mark(0, 0), mark(1, 0), mark(0, 1), mark(1, 1)]
const buckets = [{ id: "Kochi", values: [1, 2] }, { id: "Leeds", values: [3, 4] }]
const store: ViewSpec = { id: "store", form: "treemap", by: { field: "store" } }
const day: ViewSpec = { id: "day", form: "bars", by: { date: "day" } }
const series = ["Coffee", "Tea"]

test("a series keeps its marks bright in every view", () => {
  const bright = brightMarks(marks, buckets, day, { kind: "series", series: "Tea" }, series, "store")!
  assert.deepEqual(marks.map(bright), [false, true, false, true])
})

test("a thing is matched only in views grouped by the ranking field", () => {
  const bright = brightMarks(marks, buckets, store, { kind: "thing", id: "Leeds" }, series, "store")!
  assert.deepEqual(marks.map(bright), [false, false, true, true])
  assert.equal(brightMarks(marks, buckets, day, { kind: "thing", id: "Leeds" }, series, "store"), null)
})

test("nothing dims when the view does not show the selection", () => {
  assert.equal(brightMarks(marks, buckets, store, null, series, "store"), null)
  assert.equal(brightMarks(marks, buckets, store, { kind: "thing", id: "Gone" }, series, "store"), null)
  assert.equal(brightMarks([mark(0, 0), mark(1, 0, 0)], buckets, day, { kind: "series", series: "Tea" }, series, "store"), null)
})

test("selecting the same thing again clears it", () => {
  const a = { kind: "series" as const, series: "Tea" }
  assert.equal(toggleSelection(a, { kind: "series", series: "Tea" }), null)
  assert.deepEqual(toggleSelection(a, { kind: "thing", id: "Leeds" }), { kind: "thing", id: "Leeds" })
})

const ranked = Array.from({ length: 48 }, (_, i) => ({ id: `S${i + 1}`, rank: i + 1 }))

test("standing gives the rank, the count and the top share, never top 0%", () => {
  assert.deepEqual(standing(ranked, "S12"), { rank: 12, count: 48, top: 0.25 })
  assert.equal(standing(ranked, "S1")?.top, 0.03)
  assert.equal(standing(ranked, "S48")?.top, 1)
  assert.equal(standing(ranked, "nope"), null)
})

test("the ranking panel keeps a lower-ranked selection in its last row", () => {
  assert.deepEqual(rankingRows(ranked, null).map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.deepEqual(rankingRows(ranked, "S3").map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.deepEqual(rankingRows(ranked, "S23").map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 23])
  assert.deepEqual(rankingRows(ranked, "gone").map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 8])
})

test("finding things matches display names and raw values, in rank order", () => {
  const names: Record<string, string> = { S2: "Kochi Park", S9: "Kobe Market", S30: "渋谷店" }
  const name = (id: string) => names[id] ?? id
  assert.deepEqual(findThings(ranked, "ko", name).map((r) => r.id), ["S2", "S9"])
  assert.deepEqual(findThings(ranked, "ＫＯＢＥ", name).map((r) => r.id), ["S9"])
  assert.deepEqual(findThings(ranked, "渋谷", name).map((r) => r.id), ["S30"])
  assert.equal(findThings(ranked, "  ", name).length, 8)
})

test("a bridge grouped by the series field keeps that series' row bright; other bridges do not dim", () => {
  const steps = [0, 1, 2].map((slot): Mark => ({ ...mark(-1, slot), key: `step:${slot}`, tone: "good" }))
  const bridge: ViewSpec = { id: "change", form: "bridge", by: { field: "product" } }
  const rows = [{ id: "Tea", values: [0, 5] }, { id: "Coffee", values: [3, 0] }, { id: "__net__", values: [3, 5] }]
  const bright = brightMarks(steps, rows, bridge, { kind: "series", series: "Tea" }, series, "store")!
  assert.deepEqual(steps.map(bright), [true, false, false])
  const byStore = [{ id: "Kochi", values: [1, 2] }, { id: "Leeds", values: [3, 4] }, { id: "__net__", values: [4, 6] }]
  assert.equal(brightMarks(steps, byStore, { ...bridge, by: { field: "store" } }, { kind: "series", series: "Tea" }, series, "store"), null)
})
