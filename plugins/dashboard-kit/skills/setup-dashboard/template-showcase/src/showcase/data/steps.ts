import type { PeriodUnit } from "../recipe.types.ts"
import { monthStart, quarterStart, shiftDays, type Period } from "./queries.ts"

// The steps of a period: its days, weeks, months or quarters, as ids that sort in the order of time.
// - day:     the day, "2026-12-01"
// - week:    the week's last day, counted back from the last day of the period. With one date a week in the file, that is
//            the file's own date, whatever weekday it falls on.
// - month:   "2026-12"
// - quarter: its first month, "2026-10"

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

/** The step a date lies in. `to`: the last day of a period (weeks are counted back from it). */
export function stepOf(date: string, unit: PeriodUnit, to: string): string {
  const day = date.slice(0, 10)
  if (unit === "week") return shiftDays(to, -7 * Math.floor(days(day, to) / 7))
  if (unit === "quarter") return quarterStart(day).slice(0, 7)
  return unit === "month" ? day.slice(0, 7) : day
}

/** The steps of a period, in order. */
export function stepsIn({ from, to }: Period, unit: PeriodUnit): string[] {
  const out: string[] = []
  if (unit === "day") for (let d = from; d <= to; d = shiftDays(d, 1)) out.push(d)
  else if (unit === "week") for (let d = to; d >= from; d = shiftDays(d, -7)) out.unshift(d)
  else for (let d = stepOf(from, unit, to); d <= to; d = monthStart(`${d}-01`, unit === "month" ? 1 : 3).slice(0, 7)) out.push(d)
  return out
}
