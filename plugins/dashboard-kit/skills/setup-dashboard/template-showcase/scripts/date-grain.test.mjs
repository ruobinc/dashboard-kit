import assert from "node:assert/strict"
import { test } from "node:test"

import { grainOf, spanOf } from "./date-grain.mjs"

const dates = (count, at) => Array.from({ length: count }, (_, i) => new Date(at(i)).toISOString().slice(0, 10))

test("the profile names the period key that goes with the dates", () => {
  assert.match(grainOf(dates(60, (i) => Date.UTC(2026, 0, 1 + i))), /daily, use periodDays/)
  assert.match(grainOf(dates(30, (i) => Date.UTC(2026, 0, 5 + 7 * i))), /30 weeks\): use periodWeeks/)
  assert.match(grainOf(dates(30, (i) => Date.UTC(2026, 0, 5 + 7 * i)).filter((_, i) => i !== 9)), /use periodWeeks/)
  assert.match(grainOf(dates(12, (i) => Date.UTC(2026, i, 1))), /12 months\): use periodMonths/)
  assert.match(grainOf(dates(8, (i) => Date.UTC(2024, 3 * i, 1))), /8 quarters\): use periodQuarters/)
  assert.match(grainOf(dates(8, (i) => Date.UTC(2024, 3 * i + 3, 0))), /8 quarters\): use periodQuarters/)
  assert.match(grainOf(["2026-01-01"]), /monthly/)
})

test("a period is named by the months it covers, not by the date of its last step", () => {
  assert.equal(spanOf(dates(12, (i) => Date.UTC(2023, 3 + 3 * i, 1))), "2023-04 to 2026-03 (by quarter)")
  assert.equal(spanOf(dates(12, (i) => Date.UTC(2023, 6 + 3 * i, 0))), "2023-04 to 2026-03 (by quarter)")
  assert.equal(spanOf(dates(12, (i) => Date.UTC(2026, i, 1))), "2026-01 to 2026-12 (by month)")
  assert.equal(spanOf(dates(60, (i) => Date.UTC(2026, 0, 1 + i))), "2026-01-01 to 2026-03-01")
})
