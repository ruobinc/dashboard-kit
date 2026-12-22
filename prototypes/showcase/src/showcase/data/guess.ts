import { LIMITS, periodUnit } from "../recipe.types.ts"
import { OTHER, sum, type Filter, type ShowcaseModel } from "./model.ts"

// The guess layout's data: the period day by day (or month by month), cut in two. The viewer sees the
// first part and draws the second; the real line then runs over the drawing. The recipe adds
// nothing: the scenes are the whole and its filter tabs (its series, when it has no filter).

export type GuessScene = {
  id: string
  kind: "whole" | "filter" | "series"
  /** What the scene shows, so the headline can follow it. */
  filter: Filter
  /** The measure per step, the whole period. */
  values: number[]
}
export type Guess = {
  unit: "day" | "month"
  /** Days ("2026-12-01") or months ("2026-12"), in order. */
  steps: string[]
  /** How many steps are shown; the rest is to be guessed. */
  known: number
  scenes: GuessScene[]
}

/**
 * How many steps stay hidden: half of them; with days, whole weeks when two fit, so the shown part
 * holds at least one of every weekday that is asked for.
 */
export function hiddenSteps(count: number, unit: Guess["unit"]) {
  return unit === "day" && count >= 14 ? 7 * Math.floor(count / 14) : Math.floor(count / 2)
}

/** Null when the period is too short or nothing sold in one of its two parts. */
export function guessData(model: ShowcaseModel): Guess | null {
  const { recipe, series } = model
  const unit = periodUnit(recipe)
  const all = new Set(series)
  const steps = (filter: Filter) => model.buckets({ id: "guess", form: "bars", by: { date: unit } }, filter)
  const scene = (id: string, kind: GuessScene["kind"], filter: Filter): GuessScene => ({ id, kind, filter, values: steps(filter).map((b) => sum(b.values)) })
  const whole = scene("whole", "whole", { value: null, series: all })
  const known = whole.values.length - hiddenSteps(whole.values.length, unit)
  if (whole.values.length < LIMITS.guess.steps) return null
  const parts =
    model.filterValues.length > 1
      ? model.filterValues.filter((v) => v !== OTHER).map((v) => scene(v, "filter", { value: v, series: all }))
      : series.length > 1
        ? series.filter((s) => s !== OTHER).map((s) => scene(s, "series", { value: null, series: new Set([s]) }))
        : []
  const both = (s: GuessScene) => sum(s.values.slice(0, known)) > 0 && sum(s.values.slice(known)) > 0
  const scenes = [whole, ...parts].filter(both).slice(0, LIMITS.guess.scenes)
  return scenes[0]?.id === "whole" ? { unit, steps: steps(whole.filter).map((b) => b.id), known, scenes } : null
}

/**
 * The hidden steps if things went on as before: the mean of the same weekday in the shown part (with a week
 * shown), else the mean of all shown steps.
 */
export function samePace(values: readonly number[], known: number, unit: Guess["unit"]): number[] {
  const seen = values.slice(0, known)
  const mean = (v: readonly number[]) => sum([...v]) / v.length
  return values.slice(known).map((_, i) => mean(unit === "day" && known >= 7 ? seen.filter((_, k) => (known + i - k) % 7 === 0) : seen))
}

export type Score = {
  /** The misses of all steps together, as a share of the real total. */
  error: number
  guessed: number
  actual: number
  /** Index of the step that was missed by most. */
  worst: number
}

export function scoreOf(guess: readonly number[], actual: readonly number[]): Score {
  const misses = actual.map((v, i) => Math.abs(v - guess[i]))
  const total = sum([...actual])
  return { error: total > 0 ? sum(misses) / total : 0, guessed: sum([...guess]), actual: total, worst: misses.indexOf(Math.max(...misses)) }
}
