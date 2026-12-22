import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import type { ShowcaseData } from "./queries.ts"
import { childrenOf, isMain, nests, splitInside, splitMap } from "./splitMap.ts"

const recipe = (extra: Partial<Recipe["data"]> = {}): Recipe => ({
  look: "blueprint",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" }, ...extra },
  kpis: [],
  views: [
    { id: "store", form: "treemap", by: { field: "store" } },
    { id: "country", form: "bubbles", by: { field: "country" } },
    { id: "pay", form: "waffle", by: { field: "pay" } },
  ],
})
const stores = [["s1", "JP", "Asia"], ["s2", "JP", "Asia"], ["s3", "KR", "Asia"], ["s4", "FR", "Europe"], ["s5", "DE", "Europe"]]
const rows = (v: (i: number) => number) => stores.flatMap(([store, country, region], i) => ["a", "b"].flatMap((kind) => ["card", "cash"].map((pay) => ({ store, country, region, kind, pay, v: v(i) }))))
const data = (now: (i: number) => number, was: (i: number) => number) => ({ rows: { split: rows(now), previousSplit: rows(was) } }) as unknown as ShowcaseData

test("nesting is read from the data: one outer value per inner value", () => {
  assert.equal(nests(rows(() => 1), "store", "country")?.get("s3"), "KR")
  assert.equal(nests(rows(() => 1), "store", "pay"), null)
})

test("the levels are the nested fields, few groups first, and each adds up to the same total", () => {
  const map = splitMap(data((i) => i + 1, () => 2), recipe())!
  assert.deepEqual(map.levels.map((l) => l.id), ["filter", "country", "store"])
  assert.deepEqual(map.roots, ["Europe", "Asia"])
  for (const l of map.levels) {
    assert.equal(l.groups.reduce((a, g) => a + g.now, 0), 60)
    assert.equal(l.groups.reduce((a, g) => a + g.was, 0), 40)
  }
  // Every thing sits in the groups that hold it, with their color.
  for (const leaf of map.leaves) {
    const [store, country, region] = stores.find((s) => s[0] === leaf.id)!
    assert.deepEqual(leaf.group.map((g, l) => map.levels[l].groups[g].id), [region, country, store])
    leaf.group.forEach((g, l) => assert.equal(map.roots[map.levels[l].groups[g].root], region))
  }
})

test("a thing that is gone stays in its groups' past; things without parents start from the whole", () => {
  const map = splitMap(data((i) => (i === 0 ? 0 : 1), () => 1), recipe())!
  assert.equal(map.leaves.length, 5)
  assert.deepEqual(map.levels.at(-1)!.groups.at(-1), { id: "s1", now: 0, was: 4, root: map.roots.indexOf("Asia") })
  assert.equal(map.levels[0].groups.find((g) => g.id === "Asia")!.was, 12)
  const flat = splitMap(data(() => 1, () => 1), { ...recipe({ filter: undefined }), views: [{ id: "store", form: "treemap", by: { field: "store" } }] })!
  assert.deepEqual(flat.levels.map((l) => l.id), ["whole", "store"])
  assert.deepEqual(flat.roots, [])
})

test("inside a group: its parts only, adding up to it, and the things keep their order", () => {
  const map = splitMap(data((i) => i + 1, () => 2), recipe())!
  const asia = map.levels[0].groups.findIndex((g) => g.id === "Asia")
  assert.deepEqual(childrenOf(map, 0, asia).map((g) => map.levels[1].groups[g].id).sort(), ["JP", "KR"])
  assert.deepEqual(childrenOf(map, 2, 0), [])
  const inner = splitInside(map, 0, asia)
  assert.deepEqual(inner.leaves.map((l) => l.id), map.leaves.map((l) => l.id))
  for (const l of inner.levels.slice(1)) assert.equal(l.groups.reduce((a, g) => a + g.now, 0), map.levels[0].groups[asia].now)
  for (const leaf of inner.leaves) {
    const [store, country, region] = stores.find((s) => s[0] === leaf.id)!
    const ids = leaf.group.map((g, l) => inner.levels[l].groups[g]?.id)
    assert.deepEqual(ids, region === "Asia" ? [region, country, store] : [region, undefined, undefined])
  }
})

test("the ranked field opens a screen when all of it can be taken in", () => {
  const recipe = { data: { series: "kind", filter: "region", ranking: { field: "store" } }, views: [{ id: "shops", form: "bars", by: { field: "store" } }] } as unknown as Recipe
  assert.equal(isMain(recipe, "shops", 11), true)
  assert.equal(isMain(recipe, "shops", 45), false)
  assert.equal(isMain(recipe, "filter", 5), false)
})
