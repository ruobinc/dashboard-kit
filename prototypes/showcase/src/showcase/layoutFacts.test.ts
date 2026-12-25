import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

import { pickText } from "../i18n/messages/pick.ts"
import { hasFilter, hasSeriesSwitch, LACKS, needsNumbers, switchLayouts } from "./layoutFacts.ts"
import { LAYOUTS, PERIOD_KEYS, recipeProblems, type LayoutName, type PeriodUnit, type Recipe } from "./recipe.types.ts"

// The facts are written once by hand; the parts and skeletons the screen is built from say whether they are true.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8")
const entry = (source: string, layout: LayoutName) => source.match(new RegExp(`^  ${layout}: (.*),$`, "m"))![1]
const registry = read("parts/registry.tsx").split("SLOT_PARTS")[1]
const skeletons = read("stage/skeletons.ts")

for (const layout of LAYOUTS)
  test(`${layout}: what it lacks is what its parts do not have`, () => {
    const slots = entry(registry, layout)
    assert.equal(hasFilter(layout), /"(topBar|deckFilter)"/.test(slots), "filter")
    assert.equal(hasSeriesSwitch(layout), /"series"/.test(slots), "series switch")
    // The KPI panel, or the KPI row of the wide layouts' headline (Headline.tsx); the layouts of plays.ts have their own headline.
    assert.equal(!LACKS[layout].includes("kpis"), /"kpi"/.test(slots) || (/"headline"/.test(slots.replace("headline:", "")) && !/"playKey"/.test(slots)), "kpis")
    assert.equal(LACKS[layout].includes("phone"), entry(skeletons, layout) === "Stage", "phone")
    assert.equal(new Set(LACKS[layout]).size, LACKS[layout].length)
  })

test("the pick page fills every number of the needs from LIMITS", () => {
  for (const text of Object.values(pickText))
    for (const layout of LAYOUTS)
      for (const unit of Object.keys(PERIOD_KEYS) as PeriodUnit[]) {
        assert.ok(text.units[unit])
        for (const [, key] of (text.layouts[layout].needs ?? "").matchAll(/\{(\w+)\}/g))
          if (key !== "unit") assert.equal(typeof needsNumbers(layout, unit)[key], "number", `${layout}, ${unit}: ${key}`)
      }
})

test("the switch holds two or three layouts, the recipe's own among them", () => {
  const recipe: Recipe = {
    look: "editorial-paper",
    layout: "magnets",
    data: { date: "d", periodDays: 28, measure: { field: "m", format: "count" }, series: "s", ranking: { field: "r" } },
    kpis: [{ id: "a", formula: { sum: "m" }, format: "count" }, { id: "b", formula: { sum: "n" }, format: "count" }],
    views: [{ id: "x", form: "bars", by: { date: "day" } }, { id: "y", form: "treemap", by: { field: "r" } }],
  }
  const problems = (switcher?: string[]) => recipeProblems({ ...recipe, switcher: switcher as LayoutName[] }, ["d", "m", "n", "s", "r"]).filter((p) => p.startsWith("switcher"))
  assert.deepEqual(problems(), [])
  assert.deepEqual(problems(["magnets", "drop"]), [])
  assert.deepEqual(problems(["splitmap", "magnets", "drop"]), [])
  assert.equal(problems(["magnets"]).length, 1)
  assert.equal(problems(["splitmap", "drop"]).length, 1)
  assert.equal(problems(["magnets", "magnets"]).length, 1)
  assert.ok(problems(["magnets", "nothing"]).length > 0)
  assert.deepEqual(switchLayouts({}), [])
})
