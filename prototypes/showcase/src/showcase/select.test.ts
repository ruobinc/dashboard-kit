import assert from "node:assert/strict"
import { test } from "node:test"

import type { Mark } from "./chart/layout.ts"
import type { ViewSpec } from "./recipe.types.ts"
import { brightMarks, toggleSelection } from "./select.ts"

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
