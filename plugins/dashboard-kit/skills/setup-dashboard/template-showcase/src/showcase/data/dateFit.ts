import { PERIOD_KEYS, type PeriodUnit } from "../recipe.types.ts"
import { monthEnd, monthStart, quarterStart, shiftDays, type Periods } from "./queries.ts"
import { stepOf, stepsIn } from "./steps.ts"

// Whether the dates of the data fit the period of the recipe. A period that mixes a whole step with a part of one,
// or two dates with one, would show a change that never happened.

/** The longest run of days without rows at the start or the end of the data that still counts as whole. */
const QUIET_DAYS = 3
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)

type Dates = {
  /** The distinct days with rows in the current period. */
  dates: Iterable<string>
  periods: Periods
  /** The last and the first date of the whole file. */
  asOf?: string
  since?: string
  /** Whether the period before has any rows. */
  before: boolean
}

export function dateProblems({ dates: given, periods, asOf, since, before }: Dates, unit: PeriodUnit, length: number): { errors: string[]; notes: string[] } {
  const errors: string[] = []
  const notes: string[] = []
  const { current, previous } = periods
  const dates = [...new Set(given)].sort()
  const span = `${length} ${unit}s`
  const step = (day: string) => stepOf(day, unit, current.to)
  const filled = new Set(dates.map(step))
  /** One date stands for a whole step: weekly, monthly or quarterly data, not days. */
  const single = unit !== "day" && dates.length === filled.size

  if (unit === "day") {
    if (dates.length < Math.ceil(length / 2))
      errors.push(
        `only ${dates.length} date${dates.length === 1 ? "" : "s"} in the current ${span}: the data is not daily. For one date a week, month or quarter use periodWeeks, periodMonths or periodQuarters, and { date: "week" }, { date: "month" } or { date: "quarter" }`
      )
  } else if (filled.size < length) errors.push(`only ${filled.size} of the current ${span} have rows: every ${unit} needs data`)
  if (unit === "week" && !single)
    errors.push(`${dates.length} dates in ${filled.size} weeks: periodWeeks needs one date a week, the same weekday for every row. For daily data use periodDays (or periodMonths for whole months)`)

  // Days without rows at an edge of the data are quiet days, not missing ones, when the data
  // has gaps as long as that inside too (a shop closed on New Year's Day).
  const gap = Math.min(QUIET_DAYS, Math.max(0, ...dates.slice(1).map((d, i) => daysBetween(dates[i], d) - 1)))
  const quiet = (from: string, to: string) => daysBetween(from, to) <= gap
  const late = since !== undefined && (single ? step(since) > stepsIn(previous, unit)[0] : since > previous.from)
  if (late && before)
    if (!single && quiet(previous.from, since)) notes.push(`the data starts on ${since}, not on ${previous.from}: read as days without rows, because the data has such gaps inside too`)
    else
      errors.push(
        `the data starts on ${since}, inside the previous ${span} (${previous.from} to ${previous.to}): the change would compare a whole period with a part. Shorten the period or add earlier data`
      )

  if (unit === "quarter") errors.push(...quarterProblems(dates, single))
  // With one date a step nothing tells here whether the last one is whole (check-showcase.mjs, lastStepNote).
  if ((unit === "month" || unit === "quarter") && !single && asOf) {
    const months = new Set(dates.map((d) => d.slice(0, 7)))
    const daily = dates.length > months.size
    const end = unit === "month" ? monthEnd(asOf) : shiftDays(monthStart(quarterStart(asOf), 3), -1)
    if (daily ? asOf < end : asOf.slice(0, 7) < end.slice(0, 7))
      if (daily && quiet(asOf, end)) notes.push(`the data ends on ${asOf}, not on ${end}: read as days without rows, because the data has such gaps inside too`)
      else errors.push(`the data ends on ${asOf}, inside its ${unit}: the last ${unit} is partial and would be compared with whole ${unit}s`)
  }
  return { errors, notes }
}

/** Quarters are the calendar's: January to March, April to June, and so on. */
function quarterProblems(dates: string[], single: boolean): string[] {
  const place = (day: string) => (Number(day.slice(5, 7)) - 1) % 3
  if (single) {
    // The first day or month of a quarter, or its last; anything else belongs to quarters that start in another month.
    const other = dates.find((d) => place(d) === 1 || (place(d) === 0 && Number(d.slice(8, 10)) >= 28) || (place(d) === 2 && d.slice(8, 10) === "01"))
    return other ? [`the date ${other} is neither the start nor the end of a calendar quarter (January to March, …): ${PERIOD_KEYS.quarter} would show it under the wrong months. Ask the user which months each quarter covers and write the first day of the calendar quarter that fits; without one, say that this data cannot be shown by quarter`] : []
  }
  const months = [...new Set(dates.map((d) => d.slice(0, 7)))]
  const quarters = [...new Set(months.map((m) => quarterStart(`${m}-01`).slice(0, 7)))]
  // The last one is a part when the data ends inside it, which is said above.
  return quarters.slice(0, -1).flatMap((q) => {
    const count = months.filter((m) => quarterStart(`${m}-01`).slice(0, 7) === q).length
    return count < 3 ? [`the quarter from ${q} has rows in ${count} of its 3 months only: every month needs data`] : []
  })
}
