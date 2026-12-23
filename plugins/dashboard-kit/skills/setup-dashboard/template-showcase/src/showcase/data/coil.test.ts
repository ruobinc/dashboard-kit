import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { aligned, coilData, LINED, placeOf, topPlaces } from "./coil.ts"
import { ShowcaseModel } from "./model.ts"
import { shiftDays } from "./queries.ts"

const recipe: Recipe = { layout: "coil", look: "aurora-night", data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", ranking: { field: "store" } }, views: [], kpis: [] }
const make = (of: (day: number) => number, since = "2026-01-01") => {
  const coil = Array.from({ length: 56 }, (_, i) => ({ day: shiftDays("2026-01-01", i), v: of(i) })).filter((r) => r.day >= since)
  return coilData(new ShowcaseModel({ asOf: "2026-02-25", since, periods: { current: { from: "2026-01-29", to: "2026-02-25" }, previous: { from: "2026-01-01", to: "2026-01-28" } }, rows: { base: [], previous: [], groups: {}, previousGroups: {}, coil } } as never, recipe))
}

test("the last step has place 0, and a turn later the same place comes back", () => {
  assert.deepEqual([placeOf(55, 56, 7), placeOf(48, 56, 7), placeOf(54, 56, 7)], [0, 0, 1])
})

test("a weekly habit falls into line at seven, and opens the screen", () => {
  const coil = make((i) => (i % 7 > 4 ? 30 : 10) + (i % 3))!
  assert.equal(coil.steps.length, 56)
  assert.equal(coil.turns[0].length, 7)
  assert.ok(coil.turns[0].aligned > 0.9)
  assert.ok(coil.turns.slice(1).every((t) => t.aligned < 0.2))
  assert.equal(coil.total, coil.steps.reduce((s, o) => s + o.value, 0))
})

test("places that are as good as the highest are named together, in the order of time", () => {
  assert.deepEqual(topPlaces([4, 3, 100, 99, 98, 5, 4]), [4, 3, 2])
  assert.deepEqual(topPlaces([4, 100, 60]), [1])
})

test("noise falls into line nowhere, however many places a turn has", () => {
  const noise = Array.from({ length: 56 }, (_, i) => Math.abs(Math.sin(i * 127.1) * 43758.5) % 1)
  for (const length of [5, 6, 7, 8, 9]) assert.ok(aligned(noise, length) < LINED / 2)
  assert.equal(aligned(Array(56).fill(4), 7), 0)
})

test("where the file starts later, the tape is shorter; with less than four weeks there is none", () => {
  assert.equal(make(() => 5, "2026-01-11")!.steps.length, 46)
  assert.equal(make(() => 5, "2026-02-10"), null)
})
