import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { magnetsData, pulls } from "./magnets.ts"
import { ShowcaseModel } from "./model.ts"
import type { ShowcaseData } from "./queries.ts"

const recipe: Recipe = {
  look: "blueprint",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  kpis: [
    { id: "n", formula: { sum: "n" }, format: "count" },
    { id: "per", formula: { divide: ["v", "n"] }, format: "decimal" },
  ],
  views: [
    { id: "store", form: "treemap", by: { field: "store" } },
    { id: "pay", form: "waffle", by: { field: "pay" } },
  ],
}
const rows = (v: (i: number, kind: string) => number) =>
  Array.from({ length: 10 }, (_, i) => i).flatMap((i) => ["a", "b"].map((kind) => ({ store: `s${i}`, region: i % 2 ? "West" : "East", kind, pay: "card", day: "2026-01-28", v: v(i, kind), n: 1 + i })))
const magnets = (now: (i: number, kind: string) => number, was: (i: number, kind: string) => number) => {
  const data = { rows: { base: rows(now), previous: rows(was), groups: {}, previousGroups: {}, split: rows(now), previousSplit: rows(was) } } as unknown as ShowcaseData
  return magnetsData(new ShowcaseModel(data, recipe))
}

test("the pull goes by order and amount: the most has 1, the least 0, equals the same, unknown 0", () => {
  assert.deepEqual(pulls([5, 1, 1000, 1, null]).map((v) => Math.round(v * 100)), [34, 0, 100, 0, 0])
  assert.deepEqual(pulls([0, 9, 10]), [0, 0.7, 1])
  assert.deepEqual(pulls([3, 3, 3]), [0, 0, 0])
})

test("properties are growth, size, ratio KPIs and the series' shares, per thing", () => {
  const m = magnets((i, kind) => (kind === "a" ? 10 + i : 20 - i), (i) => (i === 3 ? 0 : 10 + i))!
  // Every store sold 30, so size tells nothing.
  assert.deepEqual(m.properties.map((p) => p.id), ["growth", "kpi:per", "series:b", "series:a"])
  const of = (id: string) => m.properties.find((p) => p.id === id)!
  m.list.forEach((x, i) => {
    const n = Number(x.id.slice(1))
    assert.ok(Math.abs(of("series:a").values[i]! - (10 + n) / 30) < 1e-9)
    assert.ok(Math.abs(of("kpi:per").values[i]! - 30 / (2 * (1 + n))) < 1e-9)
    assert.equal(of("growth").values[i] === null, n === 3)
  })
})

test("a property that tells nothing apart is no magnet; one that does still starts a scene", () => {
  const same = magnets((_, kind) => (kind === "a" ? 1 : 2), () => 1)!
  assert.deepEqual(same.properties.map((p) => p.kind), ["kpi"])
  assert.deepEqual(same.scenes, [{ id: "mix", on: ["kpi:per"] }])
})

test("scenes open with growth, then size against growth, then the mix", () => {
  const m = magnets((i, kind) => (kind === "a" ? 10 + i * i : 20), () => 10)!
  assert.deepEqual(m.scenes.map((s) => [s.id, s.on.length]), [["growth", 1], ["sizeGrowth", 2], ["mix", 2]])
})
