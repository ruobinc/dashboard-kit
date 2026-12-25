import { LIMITS, periodUnit, type PeriodUnit } from "../recipe.types.ts"
import { OTHER, sum, type Filter, type ShowcaseModel } from "./model.ts"
import { versusData } from "./versus.ts"

// The zipper layout's data: two things and how far their running totals drift apart, step by step.
// The recipe adds nothing: the pairs are the ones with the best story among the filter tabs, the
// compared things (`versus`, or the ranking field) and the series.

export type ZipperPair = {
  id: string
  kind: "filter" | "thing" | "series"
  /** The larger one first. */
  names: [string, string]
  /** The measure per step, of each. */
  values: [number[], number[]]
  /** The running total of the first less that of the second: 0 before the first step, then after each. */
  gap: number[]
}
export type Zipper = {
  unit: PeriodUnit
  steps: string[]
  pairs: ZipperPair[]
}

type Line = { id: string; values: number[] }

/** Running difference of two lines; one longer than they are, from 0. */
export function runningGap(a: readonly number[], b: readonly number[]): number[] {
  const out = [0]
  a.forEach((v, i) => out.push(out[i] + v - (b[i] ?? 0)))
  return out
}

/** The steps (1 = after the first) at which the lead went from one to the other, up to `until`. */
export function leadChanges(gap: readonly number[], until = gap.length - 1): number[] {
  const out: number[] = []
  let before = 0
  for (let i = 1; i <= until; i++) {
    const now = Math.sign(gap[i])
    if (now && before && now !== before) out.push(i)
    if (now) before = now
  }
  return out
}

/** How much both had the lead at some time, 0–1: 1 when each was ahead by as much as the other. */
export function swing(gap: readonly number[]): number {
  const [low, high] = [Math.min(...gap), Math.max(...gap)]
  const most = Math.max(high, 0 - low)
  return most > 0 ? Math.min(high, 0 - low) / most : 0
}

/** How far apart they end, as a share of the two together: near 0 is a race, 1 is none. */
const apart = (p: ZipperPair) => Math.abs(p.gap.at(-1)!) / Math.max(1e-9, sum(p.values[0]) + sum(p.values[1]))

/**
 * The better pair has the lead change hands and stays close; between equals the larger one, because its
 * names are known.
 */
export const pairScore = (p: ZipperPair, largest: number) => 0.5 * swing(p.gap) + 0.3 * (1 - apart(p)) + 0.4 * ((sum(p.values[0]) + sum(p.values[1])) / Math.max(1e-9, largest))

function pairsOf(kind: ZipperPair["kind"], lines: Line[]): ZipperPair[] {
  const sold = lines.filter((l) => l.id !== OTHER && sum(l.values) > 0).sort((a, b) => sum(b.values) - sum(a.values) || a.id.localeCompare(b.id)).slice(0, LIMITS.zipper.among)
  const pairs = sold.flatMap((a, i) => sold.slice(i + 1).map((b): ZipperPair => ({ id: `${kind}:${a.id}|${b.id}`, kind, names: [a.id, b.id], values: [a.values, b.values], gap: runningGap(a.values, b.values) })))
  const largest = pairs[0] ? sum(pairs[0].values[0]) + sum(pairs[0].values[1]) : 0
  return pairs.sort((a, b) => pairScore(b, largest) - pairScore(a, largest))
}

/** Null when the period is too short or no two things sold in it. */
export function zipperData(model: ShowcaseModel): Zipper | null {
  const unit = periodUnit(model.recipe)
  const all = new Set(model.series)
  const line = (filter: Filter) => model.buckets({ id: "zipper", form: "bars", by: { date: unit } }, filter)
  const steps = line({ value: null, series: all }).map((b) => b.id)
  if (steps.length < LIMITS.zipper.steps) return null
  const values = (filter: Filter) => line(filter).map((b) => sum(b.values))
  const versus = versusData(model)
  const tabs = pairsOf("filter", model.filterValues.map((v) => ({ id: v, values: values({ value: v, series: all }) })))
  const things = pairsOf("thing", (versus?.things ?? []).map((x) => ({ id: x.id, values: versus!.bySteps.get(x.id)! })))
  const series = pairsOf("series", model.series.map((s) => ({ id: s, values: values({ value: null, series: new Set([s]) }) })))
  // The widest view, then two pairs of things that have nobody in common, then the series.
  const pairs = [...tabs.slice(0, 1)]
  for (const p of things) if (pairs.length < LIMITS.zipper.pairs && !pairs.some((q) => q.names.some((n) => p.names.includes(n)))) pairs.push(p)
  for (const p of series.slice(0, 1)) if (pairs.length < LIMITS.zipper.pairs) pairs.push(p)
  // The best story opens the screen, unless the recipe names the two.
  pairs.sort((a, b) => swing(b.gap) - swing(a.gap))
  const asked = model.recipe.versus?.pair?.map((id) => ({ id, values: versus?.bySteps.get(id) ?? [] }))
  if (asked?.every((l) => sum(l.values) > 0)) {
    const own = pairsOf("thing", asked)[0]
    return { unit, steps, pairs: [own, ...pairs.filter((p) => p.id !== own.id)].slice(0, LIMITS.zipper.pairs) }
  }
  return pairs.length > 0 ? { unit, steps, pairs } : null
}
