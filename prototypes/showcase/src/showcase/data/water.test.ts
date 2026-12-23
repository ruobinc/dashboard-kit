import assert from "node:assert/strict"
import { test } from "node:test"

import { ShowcaseModel } from "./model.ts"
import { above, waterData } from "./water.ts"
import type { Recipe } from "../recipe.types.ts"

test("what stays above the water, highest first; a peak just at the surface is under", () => {
  const scene = { peaks: [5, 9, 3, 7].map((value, i) => ({ id: String(i), value, color: 0 })) }
  assert.deepEqual(above(scene, 5), [1, 3])
  assert.deepEqual(above(scene, 0), [1, 3, 0, 2])
  assert.deepEqual(above(scene, 9), [])
})

test("the days come first, with weekends apart, and things stand by color, then by size", () => {
  const recipe: Recipe = {
    layout: "water",
    look: "aurora-night",
    data: { date: "day", periodDays: 7, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
    views: [{ id: "stores", form: "bars", by: { field: "store" } }],
    kpis: [],
  }
  const split = Array.from({ length: 8 }, (_, i) => ({ store: `s${i}`, region: i % 2 ? "n" : "s", kind: "x", v: 10 + i }))
  // 2026-01-05 was a Monday.
  const base = split.slice(0, 7).map((r, i) => ({ ...r, day: `2026-01-${String(5 + i).padStart(2, "0")}` }))
  const data = { asOf: "2026-01-11", periods: { current: { from: "2026-01-05", to: "2026-01-11" }, previous: { from: "2025-12-29", to: "2026-01-04" } }, rows: { base, previous: [], groups: {}, previousGroups: {}, split, previousSplit: [] } }
  const { scenes } = waterData(new ShowcaseModel(data as never, recipe))!
  assert.deepEqual(scenes.map((s) => [s.id, s.peaks.length]), [["day", 7], ["stores", 8]])
  assert.deepEqual(scenes[0].peaks.map((p) => p.color), [0, 0, 0, 0, 0, 1, 1])
  assert.equal(scenes[0].mean, 13)
  // Closed on one day: its peak is 0, but the average is that of the open days.
  const closed = waterData(new ShowcaseModel({ ...data, rows: { ...data.rows, base: base.slice(1) } } as never, recipe))!
  assert.deepEqual([closed.scenes[0].peaks.length, closed.scenes[0].mean], [7, 13.5])
  assert.deepEqual(scenes[1].peaks.map((p) => p.id), ["s7", "s5", "s3", "s1", "s6", "s4", "s2", "s0"])
})
