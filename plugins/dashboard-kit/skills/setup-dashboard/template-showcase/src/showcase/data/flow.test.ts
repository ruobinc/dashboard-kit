import assert from "node:assert/strict"
import { test } from "node:test"

import type { Recipe } from "../recipe.types.ts"
import { ballOf, ballsOf, flowData, hardest, passing, uneven, widest } from "./flow.ts"
import { OTHER, ShowcaseModel } from "./model.ts"

const recipe: Recipe = {
  layout: "flow",
  look: "aurora-night",
  data: { date: "day", periodDays: 28, measure: { field: "v", format: "count" }, series: "kind", filter: "region", ranking: { field: "store" } },
  views: [{ id: "stores", form: "bars", by: { field: "store" } }],
  kpis: [],
}
const row = (region: string, kind: string, store: string, v: number) => ({ region, kind, store, v })
const make = (split: object[], r = recipe) =>
  flowData(new ShowcaseModel({ asOf: "2026-01-28", periods: { current: { from: "2026-01-01", to: "2026-01-28" }, previous: { from: "2025-12-04", to: "2025-12-31" } }, rows: { base: split, previous: split, groups: {}, previousGroups: {}, split } } as never, r))
const rows = [row("n", "x", "a", 60), row("n", "y", "a", 20), row("s", "x", "b", 10), row("s", "y", "b", 30), row("s", "y", "a", 5)]

test("every column carries the whole total, and every way is one of its rows", () => {
  const { total, scenes } = make(rows)!
  assert.equal(total, 125)
  const [s] = scenes
  assert.deepEqual(s.columns.map((c) => c.id), ["filter", "series", "stores"])
  for (const c of s.columns) assert.equal(c.nodes.reduce((a, n) => a + n.value, 0), 125)
  assert.equal(s.cells.reduce((a, c) => a + c.value, 0), 125)
  assert.equal(s.cells.length, 5)
})

test("a store that belongs to one region never stands at the other end: it gets a river of its own", () => {
  const own = rows.filter((r) => r.region === "n" || r.store === "b")
  const { scenes } = make(own)!
  assert.deepEqual(scenes.map((s) => s.columns.map((c) => c.id)), [["filter", "series"], ["stores", "series"]])
  for (const s of scenes) assert.equal(s.cells.reduce((a, c) => a + c.value, 0), 120)
})

test("on a screen too narrow for a stream one ball still stands for something", () => {
  for (const most of [0, -20, 0.5]) {
    assert.equal(ballOf(1000, most), 1000)
    assert.equal(ballsOf([500, 500], ballOf(1000, most)).length, 1)
  }
})

test("the widest stream is named by its two ends", () => {
  const [s] = make(rows)!.scenes
  const { from, to, value } = widest(s)
  const id = (g: { column: number; node: number }) => s.columns[g.column].nodes[g.node].id
  assert.deepEqual([id(from), id(to), value], ["n", "x", 60])
})

test("a closed gate takes out what runs through it, once, however many gates it meets", () => {
  const [s] = make(rows)!.scenes
  const x = { column: 1, node: s.columns[1].nodes.findIndex((n) => n.id === "x") }
  const a = { column: 2, node: s.columns[2].nodes.findIndex((n) => n.id === "a") }
  assert.equal(passing(s, []), 125)
  assert.equal(passing(s, [x]), 55)
  assert.equal(passing(s, [x, a]), 30)
  assert.equal(passing(s, [x], a), 25)
  const hit = hardest(s, [x])!
  assert.deepEqual([s.columns[hit.column].nodes[hit.node].id, hit.share], ["n", 0.75])
  assert.equal(hardest(s, []), null)
})

test("many values: the smallest go together, and the sums still hold", () => {
  const many = Array.from({ length: 16 }, (_, i) => [row("n", "x", `s${i}`, 10 + i), row("s", "y", `s${i}`, 5)]).flat()
  const [s] = make(many)!.scenes
  const last = s.columns[2].nodes
  assert.equal(last.length, 12)
  assert.equal(last.at(-1)!.id, OTHER)
  assert.equal(last.reduce((a, n) => a + n.value, 0), many.reduce((a, r) => a + r.v, 0))
})

test("a ball is a round amount, and no stream has more of them than there is room for", () => {
  assert.equal(ballOf(1505763, 1600), 1000)
  assert.equal(ballOf(900, 1600), 1)
  for (const most of [4, 7, 20]) assert.ok(80 / ballOf(80, most) <= most)
})

test("the balls of a stream are its amount to the last part, and even the smallest has one", () => {
  const all = (values: number[], ball: number) => ballsOf(values, ball).reduce((s, b) => s + b.part * ball, 0)
  for (const values of [[60], [60, 25], [3], [0.4, 0.2], [100, 33, 7.5]]) assert.ok(Math.abs(all(values, 10) - values.reduce((a, b) => a + b, 0)) < 1e-9)
  assert.equal(ballsOf([3], 10).length, 1)
  // Three quarters and one quarter: mixed, not one after the other.
  assert.deepEqual(ballsOf([60, 20], 10).map((b) => b.of), [0, 0, 1, 0, 0, 0, 1, 0])
})

test("without a second field there is nowhere to run; two columns still say something", () => {
  assert.equal(make(rows.map((r) => ({ ...r, region: "n", store: "a" }))), null)
  assert.equal(make(rows.map((r) => ({ ...r, store: "a" })))!.scenes[0].columns.length, 2)
  assert.ok(uneven(make(rows)!.scenes[0]) > 0.15)
})
