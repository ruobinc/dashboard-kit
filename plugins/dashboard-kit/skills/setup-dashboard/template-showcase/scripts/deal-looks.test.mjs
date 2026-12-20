import assert from "node:assert/strict"
import { test } from "node:test"

import { deal, readLooks } from "./deal-looks.mjs"

const looks = readLooks()

test("a deal has three different looks and exactly one dark look", () => {
  for (const purpose of ["", "customer demo", "役員向けの月次報告", "keynote at a conference", "workshop for store managers"]) {
    const cards = deal(looks, { purpose })
    assert.equal(cards.length, 3)
    assert.equal(new Set(cards.map((c) => c.look)).size, 3)
    assert.equal(cards.filter((c) => c.tone === "dark").length, 1, purpose)
    assert.equal(cards.filter((c) => c.recommended).length, 1)
    assert.ok(cards[0].recommended)
  }
})

test("the purpose decides the order and the recommendation", () => {
  assert.equal(deal(looks, { purpose: "役員向けの月次報告" })[0].look, "editorial-paper")
  assert.equal(deal(looks, { purpose: "keynote at a conference with a projector" })[0].look, "obsidian-stage")
  assert.equal(deal(looks, { purpose: "workshop", show: "store sales" })[0].look, "tactile-pop")
  assert.equal(deal(looks, { purpose: "SaaS product demo for engineers" })[0].look, "precision-glass")
})

test("the same input always deals the same cards", () => {
  assert.deepEqual(deal(looks, { purpose: "demo" }), deal(looks, { purpose: "demo" }))
})

test("data no layout fits is refused", () => {
  assert.throws(() => deal(looks, { grain: "weekly" }), /no layout fits/)
})

test("a deal needs a dark look", () => {
  assert.throws(() => deal(looks.filter((l) => l.tone !== "dark")), /dark look/)
})
