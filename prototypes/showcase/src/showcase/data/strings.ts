import type { Row } from "../../lib/data/types.ts"
import { LIMITS, periodUnit, versusField } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { monthStart, shiftDays } from "./queries.ts"

// The strings layout's data: lines over time and how alike they move. Both periods are used, so that
// chance has less of a say. The recipe adds nothing: the lines are the compared things (`versus`, or
// the ranking field), the series and the filter tabs.

export type StringLine = {
  id: string
  values: number[]
  /** What it usually has at that step. */
  usual: number[]
  /** How far each step is from what is usual (for its weekday), in units of the line's own spread. */
  shape: number[]
}
export type StringScene = {
  id: string
  kind: "field" | "series" | "filter"
  lines: StringLine[]
  /** The two that move most alike, at the shift that fits best; null when none do. */
  best: { a: number; b: number; lag: number; match: number } | null
}
export type Strings = {
  unit: "day" | "month"
  /** Both periods, in order. */
  steps: string[]
  /** From this match on two lines move alike; below it chance does as well. */
  least: number
  /** The longest shift that makes sense, in steps. */
  reach: number
  scenes: StringScene[]
}

const mean = (v: readonly number[]) => sum([...v]) / Math.max(1, v.length)

/** The straight line through the values: steady growth, at every step. */
function steady(values: readonly number[]): number[] {
  const m = (values.length - 1) / 2
  const level = mean(values)
  const slope = sum(values.map((v, i) => (i - m) * (v - level))) / Math.max(1e-9, sum(values.map((_, i) => (i - m) ** 2)))
  return values.map((_, i) => level + slope * (i - m))
}

/** What a line usually has at each step: its steady growth and, with days, the level of the weekday. */
export function usualOf(raw: readonly number[], unit: "day" | "month"): number[] {
  const growth = steady(raw)
  if (unit === "month") return growth
  const against = raw.map((v, i) => (growth[i] > 0 ? v / growth[i] : 0))
  return growth.map((g, i) => Math.max(0, g) * mean(against.filter((_, k) => (k - i) % 7 === 0)))
}

/**
 * What is left of a line without what would make nearly all lines look alike: its growth and its weekdays.
 * In units of its own spread.
 */
export function shapeOf(raw: readonly number[], unit: "day" | "month"): number[] {
  const usual = usualOf(raw, unit)
  const off = raw.map((v, i) => (usual[i] > 0 ? v / usual[i] - 1 : 0))
  const spread = Math.sqrt(mean(off.map((v) => v * v)))
  return off.map((v) => (spread > 1e-9 ? v / spread : 0))
}

/** How alike two shapes move when the first is laid `lag` steps later: 1 the same, 0 nothing in common, −1 opposite. */
export function matchOf(a: readonly number[], b: readonly number[], lag = 0): number {
  const x: number[] = []
  const y: number[] = []
  a.forEach((v, i) => {
    const w = b[i + lag]
    if (w === undefined) return
    x.push(v)
    y.push(w)
  })
  const [m, n] = [mean(x), mean(y)]
  const both = (p: number[], q: number[], u: number, w: number) => sum(p.map((v, i) => (v - u) * (q[i] - w)))
  const size = Math.sqrt(both(x, x, m, m) * both(y, y, n, n))
  return size > 1e-9 ? both(x, y, m, n) / size : 0
}

/** The shift at which two shapes match best; a shorter one unless a longer one is clearly better. */
export function bestLag(a: readonly number[], b: readonly number[], reach: number): { lag: number; match: number } {
  let best = { lag: 0, match: matchOf(a, b) }
  for (let d = 1; d <= reach; d++)
    for (const lag of [d, -d]) {
      const match = matchOf(a, b, lag)
      if (match > best.match + 0.05) best = { lag, match }
    }
  return best
}

/** Null without its rows (another layout), with too short a period or too few lines. */
export function stringsData(model: ShowcaseModel): Strings | null {
  const { recipe, data, series } = model
  const { strings: rows } = data.rows
  if (!rows) return null
  const unit = periodUnit(recipe)
  const { from } = data.periods.previous
  const { to } = data.periods.current
  const steps: string[] = []
  if (unit === "month") for (let d = from; d <= to; d = monthStart(d, 1)) steps.push(d.slice(0, 7))
  else for (let d = from; d <= to; d = shiftDays(d, 1)) steps.push(d)
  const { least, lines: most, days, months } = LIMITS.strings
  if (steps.length < (unit === "day" ? days : months)) return null
  const at = new Map(steps.map((s, i) => [s, i]))
  const { date, measure, filter } = recipe.data

  const linesBy = (key: (row: Row) => string | null): StringLine[] => {
    const lines = new Map<string, number[]>()
    for (const row of rows) {
      const id = key(row)
      const step = at.get(String(row[date]).slice(0, unit === "month" ? 7 : 10))
      if (id === null || step === undefined) continue
      let values = lines.get(id)
      if (!values) lines.set(id, (values = steps.map(() => 0)))
      values[step] += Number(row[measure.field] ?? 0) || 0
    }
    // A line that is empty on many steps has no movement to compare.
    return [...lines]
      .filter(([, v]) => v.filter((x) => x > 0).length >= steps.length * 0.8)
      .sort((a, b) => sum(b[1]) - sum(a[1]) || a[0].localeCompare(b[0]))
      .slice(0, most)
      .map(([id, values]) => ({ id, values, usual: usualOf(values, unit), shape: shapeOf(values, unit) }))
  }
  const reach = unit === "day" ? 5 : 3
  // Four standard errors of a match between lines that have nothing to do with one another: many pairs
  // and shifts are tried, so a rarer chance has to be ruled out.
  const sure = Math.min(0.8, 4 / Math.sqrt(steps.length))
  const scene = (id: string, kind: StringScene["kind"], lines: StringLine[]): StringScene => {
    let best: StringScene["best"] = null
    lines.forEach((x, a) =>
      lines.forEach((y, b) => {
        if (b <= a) return
        const found = bestLag(x.shape, y.shape, reach)
        if (found.match >= sure && found.match > (best?.match ?? 0)) best = { a, b, ...found }
      })
    )
    return { id, kind, lines, best }
  }
  const field = versusField(recipe)
  const scenes = [
    scene("things", "field", linesBy((r) => String(r[field] ?? ""))),
    scene("series", "series", linesBy((r) => (series.includes(String(r[recipe.data.series] ?? "")) ? String(r[recipe.data.series]) : null)).filter((l) => l.id !== OTHER)),
    ...(filter !== undefined ? [scene("filter", "filter", linesBy((r) => String(r[filter] ?? "")))] : []),
  ].filter((s) => s.lines.length >= least)
  // Scenes in which nothing moves alike have nothing to tell; only when none does, one stays and says so.
  const telling = scenes.filter((s) => s.best !== null)
  return scenes.length > 0 ? { unit, steps, least: sure, reach, scenes: telling.length ? telling : scenes.slice(0, 1) } : null
}
