import assert from "node:assert/strict"
import { test } from "node:test"

import type { ViewSpec } from "../recipe.types.ts"
import { keepMover, sameThings, sceneFact } from "./deck.ts"
import { NET, OTHER } from "./model.ts"

const view = (form: string, by: object) => ({ id: "v", form, by }) as unknown as ViewSpec
const stores = view("treemap", { field: "store" })
const totals = { now: 100, was: 80 }

test("the first scene is the total, whatever its form", () => {
  assert.deepEqual(sceneFact(stores, true, [], totals), { kind: "total", now: 100, was: 80 })
})

test("the largest thing is never Other", () => {
  const buckets = [{ id: "A", values: [10, 10] }, { id: "B", values: [30, 0] }, { id: OTHER, values: [25, 25] }]
  assert.deepEqual(sceneFact(stores, false, buckets, totals), { kind: "top", of: "thing", id: "B", value: 30, share: 0.3, count: 2 })
  assert.equal(sceneFact(stores, false, [{ id: "A", values: [0, 0] }], totals), null)
})

test("a beeswarm says where the middle is", () => {
  const swarm = view("beeswarm", { field: "store" })
  const buckets = [4, 1, 3, 10].map((v, i) => ({ id: String(i), values: [v] }))
  assert.deepEqual(sceneFact(swarm, false, buckets, totals), { kind: "middle", value: 3.5, low: 1, high: 10, count: 4 })
})

test("a bridge names the step that moved most, falls included, never the net bar or Other", () => {
  const bridge = view("bridge", { field: "team" })
  const b = (id: string, now: number, was: number) => ({ id, values: [now], previous: [was] })
  assert.deepEqual(sceneFact(bridge, false, [b("A", 30, 10), b("B", 10, 40), b(OTHER, 60, 0), b(NET, 100, 50)], totals), { kind: "net", net: 20, id: "B", step: -30 })
})

test("marks travel to their namesakes only between views of the same things", () => {
  const days = view("bars", { date: "day" })
  assert.equal(sameThings(days, view("calendar", { date: "day" })), true)
  assert.equal(sameThings(days, view("bars", { date: "weekday" })), false)
  assert.equal(sameThings(days, stores), false)
  assert.equal(sameThings(stores, view("beeswarm", { field: "store" })), true)
  assert.equal(sameThings(stores, view("treemap", { field: "country" })), false)
})

test("a dumbbell names the thing whose amount moved most, never Other", () => {
  const pairs = view("dumbbell", { field: "country" })
  const b = (id: string, now: number, was: number) => ({ id, values: [now], previous: [was] })
  assert.deepEqual(sceneFact(pairs, false, [b("A", 12, 10), b("B", 60, 75), b("New", 40, 0), b(OTHER, 90, 40)], totals), { kind: "mover", id: "B", now: 60, was: 75 })
  assert.deepEqual(sceneFact(pairs, false, [b(OTHER, 9, 4)], totals), { kind: "change", ...totals })
})

test("the thing that moved most has a row, and the rows still add up", () => {
  const b = (id: string, now: number, was: number) => ({ id, values: [now], previous: [was] })
  const all = [b("A", 50, 49), b("B", 40, 41), b("C", 9, 30), b("D", 5, 5)]
  const shown = [all[0], all[1], b(OTHER, 14, 35)]
  assert.deepEqual(keepMover(shown, all), [all[0], all[2], b(OTHER, 45, 46)])
  assert.equal(keepMover([all[2], b(OTHER, 95, 95)], all).length, 2)
})
