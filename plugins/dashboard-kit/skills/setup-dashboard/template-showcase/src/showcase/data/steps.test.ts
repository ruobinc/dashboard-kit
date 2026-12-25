import assert from "node:assert/strict"
import { test } from "node:test"

import type { PeriodUnit } from "../recipe.types.ts"
import { dateProblems } from "./dateFit.ts"
import { periodsOf, shiftDays } from "./queries.ts"
import { stepOf, stepsIn } from "./steps.ts"

test("the steps of a period, and the step of a date", () => {
  assert.deepEqual(stepsIn({ from: "2026-02-27", to: "2026-03-01" }, "day"), ["2026-02-27", "2026-02-28", "2026-03-01"])
  assert.deepEqual(stepsIn({ from: "2026-02-01", to: "2026-03-31" }, "month"), ["2026-02", "2026-03"])
  assert.deepEqual(stepsIn({ from: "2025-10-01", to: "2026-06-30" }, "quarter"), ["2025-10", "2026-01", "2026-04"])
  // Weeks end on the last day of the period, whatever weekday that is; a part of one at the start is no week.
  assert.deepEqual(stepsIn({ from: "2025-12-20", to: "2026-01-07" }, "week"), ["2025-12-24", "2025-12-31", "2026-01-07"])
  assert.equal(stepOf("2026-01-01", "week", "2026-01-07"), "2026-01-07")
  assert.equal(stepOf("2025-12-31T10:00", "week", "2026-01-07"), "2025-12-31")
  assert.equal(stepOf("2025-12-31", "quarter", "2026-01-07"), "2025-10")
})

test("two periods of the same length, side by side", () => {
  assert.deepEqual(periodsOf("2026-05-20", "quarter", 4), { current: { from: "2025-07-01", to: "2026-06-30" }, previous: { from: "2024-07-01", to: "2025-06-30" } })
  assert.deepEqual(periodsOf("2026-01-05", "week", 4), { current: { from: "2025-12-09", to: "2026-01-05" }, previous: { from: "2025-11-11", to: "2025-12-08" } })
  for (const unit of ["day", "week", "month", "quarter"] as PeriodUnit[]) {
    const { current, previous } = periodsOf("2026-01-31", unit, 5)
    assert.equal(shiftDays(previous.to, 1), current.from)
    assert.equal(stepsIn(current, unit).length, 5)
    assert.equal(stepsIn(previous, unit).length, 5)
  }
})

/** The problems of a file with these dates, as the model would ask. */
function problems(all: string[], unit: PeriodUnit, length: number) {
  const sorted = [...all].sort()
  const asOf = sorted.at(-1)!
  const periods = periodsOf(asOf, unit, length)
  const dates = sorted.filter((d) => d >= periods.current.from)
  const { errors, notes } = dateProblems({ dates, periods, asOf, since: sorted[0], before: sorted[0] < periods.current.from }, unit, length)
  return { errors: errors.join("\n"), notes: notes.join("\n") }
}
const series = (count: number, date: (i: number) => string) => Array.from({ length: count }, (_, i) => date(i))
const utc = (...at: [number, number, number]) => new Date(Date.UTC(...at)).toISOString().slice(0, 10)
const none = { errors: "", notes: "" }

test("weekly data fits weeks on any weekday; a missing week, mixed weekdays and daily data do not", () => {
  const weeks = series(16, (i) => utc(2026, 0, 7 + 7 * i))
  assert.deepEqual(problems(weeks, "week", 8), none)
  assert.match(problems(weeks.filter((_, i) => i !== 12), "week", 8).errors, /only 7 of the current 8 weeks have rows/)
  assert.match(problems(weeks.slice(2), "week", 8).errors, /inside the previous 8 weeks/)
  assert.match(problems(series(112, (i) => utc(2026, 0, 1 + i)), "week", 8).errors, /periodWeeks needs one date a week/)
  assert.match(problems(weeks, "day", 28).errors, /the data is not daily.*periodWeeks/)
})

test("one date a month fits months, at the start or at the end of each", () => {
  assert.deepEqual(problems(series(12, (i) => utc(2025, i, 1)), "month", 6), none)
  assert.deepEqual(problems(series(12, (i) => utc(2025, i + 1, 0)), "month", 6), none)
  assert.match(problems(series(11, (i) => utc(2025, i + 2, 0)), "month", 6).errors, /inside the previous 6 months/)
})

test("quarters are the calendar's, whole, and complete", () => {
  assert.deepEqual(problems(series(8, (i) => utc(2024, 3 * i, 1)), "quarter", 4), none)
  assert.deepEqual(problems(series(8, (i) => utc(2024, 3 * i + 3, 0)), "quarter", 4), none)
  assert.deepEqual(problems(series(24, (i) => utc(2024, i, 1)), "quarter", 4), none)
  assert.deepEqual(problems(series(731, (i) => utc(2024, 0, 1 + i)), "quarter", 4), none)
  // A business year from February: February to April is no calendar quarter, by its first or by its last day.
  assert.match(problems(series(8, (i) => utc(2024, 1 + 3 * i, 1)), "quarter", 4).errors, /neither the start nor the end/)
  assert.match(problems(series(8, (i) => utc(2024, 4 + 3 * i, 0)), "quarter", 4).errors, /neither the start nor the end/)
  assert.match(problems(series(8, (i) => utc(2024, 2 + 3 * i, 1)), "quarter", 4).errors, /neither the start nor the end/)
  assert.match(problems(series(23, (i) => utc(2024, i, 1)), "quarter", 4).errors, /inside its quarter/)
  assert.match(problems(series(700, (i) => utc(2024, 0, 1 + i)), "quarter", 4).errors, /inside its quarter/)
  assert.match(problems(series(24, (i) => utc(2024, i, 1)).filter((d) => d !== "2025-05-01"), "quarter", 4).errors, /from 2025-04 has rows in 2 of its 3 months/)
  assert.match(problems(series(8, (i) => utc(2024, 3 * i, 1)).filter((_, i) => i !== 6), "quarter", 4).errors, /only 3 of the current 4 quarters/)
})
