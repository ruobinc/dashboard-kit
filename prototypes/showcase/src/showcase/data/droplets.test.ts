import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { amountOf, cutInto, dropletsData, partsOf } from "./droplets.ts"

const recipe: Recipe = {
  layout: "droplets",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
const row = (store: string, region: string, v: number) => ({ store, region, kind: "x", v })
const split = [row("a", "n", 100), row("b", "n", 50), row("c", "s", 80), row("d", "s", 20), row("e", "s", 10)]
const data = { rows: { split, previousSplit: [...split, row("gone", "s", 5)] } }
const drops = dropletsData(data as never, recipe)!
const ids = (set: number[]) => set.map((i) => drops.map.levels.at(-1)!.groups[i].id).sort()
const set = (...names: string[]) => names.map((n) => drops.map.levels.at(-1)!.groups.findIndex((g) => g.id === n))

test("levels are sets of the things that have something now, and add up to the total", () => {
  assert.equal(drops.total, 260)
  for (const level of drops.scenes) assert.equal(level.sets.reduce((s, l) => s + amountOf(drops.now, l), 0), 260)
  assert.equal(drops.scenes[0].sets.length, 5)
})

test("a set is named by the largest groups it holds", () => {
  assert.deepEqual(partsOf(drops, set("a", "b", "c")).map((p) => ids(p.things)), [["a", "b"], ["c"]])
})

test("a cut parts what was put together by hand, else it goes one level down", () => {
  assert.deepEqual(cutInto(drops, set("a", "c")).map(ids), [["a"], ["c"]])
  assert.deepEqual(cutInto(drops, set("a", "b")).map(ids).sort(), [["a"], ["b"]])
  assert.deepEqual(cutInto(drops, set("a")).map(ids), [["a"]])
})
