import { LIMITS, periodUnit, type PeriodUnit } from "../recipe.types.ts"
import { sum, type ShowcaseModel } from "./model.ts"
import { stepOf, stepsIn } from "./steps.ts"

// The coil layout's data: the days (weeks, months or quarters) of this period and the one before as one long tape, and how well
// its peaks fall into line when it is rolled up with a given number of them to a turn. The recipe adds nothing.

export type CoilTurn = {
  id: string
  /** Steps in one turn. */
  length: number
  /** How much of the ups and downs the place in the turn explains, 0–1, less what chance alone would give. */
  aligned: number
  /** Per place in the turn, from the last step backwards (0 is where the last step lies): the mean. */
  means: number[]
}
export type Coil = { unit: PeriodUnit; steps: { id: string; value: number }[]; total: number; mean: number; /** The one that falls into line best first. */ turns: CoilTurn[] }

/** The place in the turn of a step; the last step has place 0. */
export const placeOf = (step: number, steps: number, length: number) => (steps - 1 - step) % length

/**
 * The share of the variance that lies between the places of the turn, corrected for the number of places:
 * with more places any noise looks lined up.
 */
export function aligned(values: readonly number[], length: number): number {
  const n = values.length
  const mean = sum([...values]) / n
  const all = sum(values.map((v) => (v - mean) ** 2))
  if (all <= 0 || n <= length) return 0
  const means = placeMeans(values, length)
  const within = sum(values.map((v, i) => (v - means[placeOf(i, n, length)]) ** 2))
  return Math.max(0, 1 - within / (n - length) / (all / (n - 1)))
}

export function placeMeans(values: readonly number[], length: number): number[] {
  return Array.from({ length }, (_, place) => {
    const own = values.filter((_, i) => placeOf(i, values.length, length) === place)
    return sum(own) / own.length
  })
}

/** The places whose mean is as good as the highest: within a tenth of the way down to the lowest. In the order of time. */
export function topPlaces(means: readonly number[]): number[] {
  const most = Math.max(...means)
  const near = most - (most - Math.min(...means)) / 10
  return means.flatMap((v, place) => (v >= near ? [place] : [])).reverse()
}

/** Lined up from here on: the turn explains more than half of the ups and downs. */
export const LINED = 0.5

/** Null without its rows (another layout) or with too few steps to see anything come back. */
export function coilData(model: ShowcaseModel): Coil | null {
  const { recipe, data } = model
  const rows = data.rows.coil
  if (!rows) return null
  const unit = periodUnit(recipe)
  const { date, measure } = recipe.data
  const { previous, current } = data.periods
  const sums = new Map<string, number>()
  for (const row of rows) {
    const id = stepOf(String(row[date]), unit, current.to)
    sums.set(id, (sums.get(id) ?? 0) + (Number(row[measure.field] ?? 0) || 0))
  }
  // Where the file starts later than the period before, the tape starts there.
  const first = data.since && data.since > previous.from ? data.since : previous.from
  const ids = stepsIn({ from: first, to: current.to }, unit)
  if (ids.length < LIMITS.coil.steps[unit]) return null
  const steps = ids.map((id) => ({ id, value: sums.get(id) ?? 0 }))
  const values = steps.map((s) => s.value)
  const total = sum(values)
  if (total <= 0) return null
  const turns = LIMITS.coil.turns[unit]
    .map((length): CoilTurn => ({ id: String(length), length, aligned: aligned(values, length), means: placeMeans(values, length) }))
  const best = turns.reduce((a, b) => (b.aligned > a.aligned + 1e-9 ? b : a))
  return { unit, steps, total, mean: total / steps.length, turns: [best, ...turns.filter((o) => o !== best)] }
}
