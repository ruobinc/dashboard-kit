import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { dropData } from "./drop.ts"
import { OTHER, ShowcaseModel, sum } from "./model.ts"
import type { ShowcaseData } from "./queries.ts"

const recipe: Recipe = {
  look: "blueprint",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  kpis: [],
  views: [
    { id: "store", form: "treemap", by: { field: "store" } },
    { id: "country", form: "bubbles", by: { field: "country" } },
    { id: "pay", form: "waffle", by: { field: "pay" } },
  ],
}
const stores = Array.from({ length: 12 }, (_, i) => ({ store: `s${i}`, country: `c${i % 6}`, region: i % 2 ? "West" : "East" }))
type Of = (i: number, kind: string) => number
const rows = (v: Of) => stores.flatMap((s, i) => ["a", "b"].flatMap((kind) => ["card", "cash"].map((pay) => ({ ...s, kind, pay, day: "2026-01-28", v: v(i, kind) }))))
const drop = (now: Of, was: Of, extra: Partial<Recipe["data"]> = {}, most?: number) => {
  const r = { ...recipe, data: { ...recipe.data, ...extra } }
  const data = { rows: { base: rows(now), previous: rows(was), groups: {}, previousGroups: {}, split: rows(now), previousSplit: rows(was) } } as unknown as ShowcaseData
  return dropData(new ShowcaseModel(data, r), most)
}
const kinds = (d: ReturnType<typeof drop>) => d!.scenes.map((s) => s.id)

test("the bins are the fields with one value per thing, then growth, then where a thing stands out", () => {
  const d = drop((i, kind) => (i % 3 ? 2 : 1) + (kind === (i < 5 ? "a" : "b") ? 3 : 0), () => 2)!
  assert.deepEqual(kinds(d), ["filter", "country", "growth", "feature"])
  assert.deepEqual(new Set(d.roots), new Set(["East", "West"]))
  for (const s of d.scenes) assert.equal(sum(s.bins.map((b) => b.balls.length)), 12)
  for (const [i, b] of d.balls.entries()) assert.equal(d.scenes[0].bins.find((x) => x.balls.includes(i))!.id, d.roots[b.root])
})

test("growth is measured against the total, in a rise and in a fall", () => {
  const up = drop((i) => [40, 21, 10, 5][i % 4], (i) => (i === 3 ? 0 : [20, 20, 20, 5][i % 4]))!
  assert.equal(up.rose, true)
  const bins = up.scenes.find((s) => s.kind === "growth")!.bins
  assert.deepEqual(bins.map((b) => b.id), ["ahead", "behind", "against", "new"])
  assert.deepEqual(bins[3].balls.map((i) => up.balls[i].id), ["s3"])
  const down = drop((i) => [21, 18, 5, 5][i % 4], () => 20)!
  assert.equal(down.rose, false)
  assert.deepEqual(down.scenes.find((s) => s.kind === "growth")!.bins.map((b) => b.balls.length), [3, 3, 6])
})

test("narrow screens fold the smallest bins; a scene that is mostly Other goes", () => {
  const folded = drop((i) => (i % 6 < 3 ? 20 : 1), () => 2, {}, 4)!
  const country = folded.scenes.find((s) => s.id === "country")!
  assert.equal(country.bins.length, 4)
  assert.equal(country.bins.at(-1)!.id, OTHER)
  assert.ok(!kinds(drop(() => 2, () => 2, {}, 3)).includes("country"))
})

test("a thing stands out in the series it has more of than the others, not in the largest one", () => {
  // "a" is the largest everywhere; the first four things have twice the usual share of "b".
  const d = drop((i, kind) => (kind === "a" ? 10 : i < 4 ? 4 : 1), () => 2)!
  assert.deepEqual(d.scenes.find((s) => s.kind === "feature")!.bins.map((b) => [b.id, b.balls.length]), [["a", 8], ["b", 4]])
})

test("without a field above the things the series give the colors; too few things make no pile", () => {
  const flat = drop((i, kind) => (kind === "a" ? i + 1 : 6), () => 2, { filter: undefined, ranking: { field: "store" } })!
  assert.deepEqual(new Set(flat.roots), new Set(["c0", "c1", "c2", "c3", "c4", "c5"]))
  assert.equal(drop((i) => (i < 5 ? 1 : 0), () => 1), null)
})
