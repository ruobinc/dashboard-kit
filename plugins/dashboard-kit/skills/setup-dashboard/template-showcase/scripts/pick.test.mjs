import assert from "node:assert/strict"
import { test } from "node:test"

import { ASKS, candidates, FIRST, LAYOUTS, readLooks } from "./deal-looks.mjs"
import { WEAK } from "./layout-fit.mjs"
import { buttons, withChoice } from "./pick.mjs"

const looks = readLooks()
const dealt = LAYOUTS.filter((l) => l.dealt !== false).map((l) => l.name)
const fitsOf = (scores = {}, rest = 0.8) => Object.fromEntries(dealt.map((n) => [n, typeof scores[n] === "string" ? { error: scores[n] } : { score: scores[n] ?? rest, why: { en: n, ja: n } }]))
const names = (list) => list.map((c) => c.layout)

test("every layout stands in exactly one group, whatever the data", () => {
  for (const scores of [{}, { strings: 0.05, guess: 0.2 }, { splitmap: "below zero", drop: "too many", stage: 0.5 }]) {
    const found = candidates(looks, { asks: ["grew"], fits: fitsOf(scores) })
    assert.deepEqual([found.first, found.rest, found.weak, found.out].flatMap(names).sort(), [...dealt].sort())
  }
})

test("three to six come first, the ones that answer the question before the rest, none alike", () => {
  for (const ask of Object.keys(ASKS)) {
    const { first } = candidates(looks, { asks: [ask], fits: fitsOf() })
    assert.ok(first.length >= 3 && first.length <= FIRST, ask)
    assert.deepEqual(first.map((c) => c.recommended), first.map((_, i) => i < 3), ask)
    assert.equal(first[0].layout, ASKS[ask].layouts[0], ask)
    const family = (c) => LAYOUTS.find((l) => l.name === c.layout).family
    for (const c of first.slice(3)) assert.equal(first.filter((d) => family(d) === family(c)).length, 1, `${ask}: ${c.layout}`)
  }
})

test("a layout that would say little is never offered, and the page is told when it is the one asked for", () => {
  const found = candidates(looks, { asks: ["together"], fits: fitsOf({ strings: WEAK - 0.2, zipper: "below zero" }) })
  assert.ok(![...names(found.first), ...names(found.rest)].some((n) => n === "strings" || n === "zipper"))
  assert.equal(found.weak.find((c) => c.layout === "strings").missed, true)
  assert.equal(found.out.find((c) => c.layout === "zipper").missed, false)
})

test("the looks stand apart from the layouts, a light one first unless the words ask for a dark one", () => {
  const first = (purpose) => candidates(looks, { purpose, fits: fitsOf() }).looks[0]
  assert.equal(first("").tone, "light")
  assert.equal(first("keynote at a conference with a projector").tone, "dark")
  assert.equal(candidates(looks, { fits: fitsOf() }).looks.length, looks.length)
})

test("a choice changes three lines of the recipe and nothing else", () => {
  const recipe = `export const recipe = {\n  look: "editorial-paper",\n  data: {\n    series: "look: x",\n  },\n}\n`
  const all = withChoice(recipe, { layout: "magnets", look: "blueprint", switcher: ["magnets", "drop"] })
  assert.equal(all, `export const recipe = {\n  look: "blueprint",\n  layout: "magnets",\n  switcher: ["magnets", "drop"],\n  data: {\n    series: "look: x",\n  },\n}\n`)
  assert.equal(withChoice(all, { layout: "drop" }), all.replace('layout: "magnets"', 'layout: "drop"'))
  assert.equal(withChoice(all, { layout: "magnets", look: "editorial-paper", switcher: null }), recipe.replace("  data", '  layout: "magnets",\n  data'))
  assert.throws(() => withChoice("export const recipe = {}", { layout: "drop" }), /look/)
  assert.deepEqual(buttons("magnets", ["drop", "magnets"]), ["magnets", "drop"])
  assert.equal(buttons("magnets"), null)
})
