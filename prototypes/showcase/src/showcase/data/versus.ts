import { LIMITS, periodUnit, versusField, type Recipe } from "../recipe.types.ts"
import { OTHER, sum, WEEKDAY_ORDER, type ShowcaseModel } from "./model.ts"
import { monthStart, shiftDays } from "./queries.ts"

// The face-off layout's data: any two things of one field, side by side. Every breakdown has
// the same rows whichever two are shown, so changing an opponent moves bars and never
// reorders them. Sums of the measure only.

export type VersusThing = { id: string; total: number; previous: number }
/** One way to split both sides: its rows, and each thing's value per row. */
export type Breakdown = { id: string; kind: "series" | "weekday" | "field"; rows: string[]; values: Map<string, number[]> }
export type Versus = {
  /** Largest total first. */
  things: VersusThing[]
  breakdowns: Breakdown[]
  /** The days or months of the period, and each thing's value on them. */
  steps: string[]
  bySteps: Map<string, number[]>
}

/**
 * The view fields that may be a breakdown: not the compared field, the series or an ordered
 * field. Whether the two fields really cross is read from the data (crosses).
 */
export function versusBreakdownFields(recipe: Recipe): { id: string; field: string }[] {
  const field = versusField(recipe)
  const out: { id: string; field: string }[] = []
  for (const v of recipe.views)
    if ("field" in v.by && v.by.order !== "number" && v.by.field !== field && v.by.field !== recipe.data.series && !out.some((o) => o.field === (v.by as { field: string }).field))
      out.push({ id: v.id, field: v.by.field })
  return out
}

/**
 * Whether two fields cross, so that two things can be compared row by row: most values occur
 * under more than one thing, and most things have more than one value. A country's stores, or
 * a store's country, do not.
 */
export function crosses(pairs: Iterable<[thing: string, value: string]>): boolean {
  const things = new Map<string, Set<string>>()
  const values = new Map<string, Set<string>>()
  for (const [t, v] of pairs) {
    things.set(t, (things.get(t) ?? new Set()).add(v))
    values.set(v, (values.get(v) ?? new Set()).add(t))
  }
  const most = (m: Map<string, Set<string>>) => m.size > 1 && [...m.values()].filter((s) => s.size > 1).length * 2 > m.size
  return most(things) && most(values)
}

/** Null without the versus rows (another layout) or with fewer than two things. */
export function versusData(model: ShowcaseModel): Versus | null {
  const { recipe, data, series } = model
  const { versus: rows, versusGroups } = data.rows
  if (!rows || !versusGroups) return null
  const field = versusField(recipe)
  const { date, measure } = recipe.data
  const value = (v: unknown) => Number(v ?? 0) || 0
  const month = periodUnit(recipe) === "month"
  const { from, to } = data.periods.current
  const steps: string[] = []
  if (month) for (let d = from; d <= to; d = monthStart(d, 1)) steps.push(d.slice(0, 7))
  else for (let d = from; d <= to; d = shiftDays(d, 1)) steps.push(d)
  const stepIndex = new Map(steps.map((s, i) => [s, i]))

  const totals = new Map<string, VersusThing>()
  const table = (size: number) => {
    const m = new Map<string, number[]>()
    const add = (thing: string, i: number, v: number) => {
      let row = m.get(thing)
      if (!row) m.set(thing, (row = Array.from({ length: size }, () => 0)))
      if (i >= 0) row[i] += v
    }
    return { m, add }
  }
  const bySeries = table(series.length)
  const byWeekday = table(7)
  const bySteps = table(steps.length)
  for (const row of rows) {
    const thing = String(row[field] ?? "")
    const day = String(row[date]).slice(0, 10)
    const v = value(row[measure.field])
    const item = totals.get(thing) ?? { id: thing, total: 0, previous: 0 }
    totals.set(thing, item)
    if (day < from) {
      item.previous += v
      continue
    }
    item.total += v
    bySeries.add(thing, model.seriesIndex(row), v)
    byWeekday.add(thing, WEEKDAY_ORDER.indexOf(new Date(`${day}T00:00:00Z`).getUTCDay()), v)
    bySteps.add(thing, stepIndex.get(month ? day.slice(0, 7) : day) ?? -1, v)
  }
  const things = [...totals.values()].filter((t) => t.total > 0).sort((a, b) => b.total - a.total || a.id.localeCompare(b.id))
  if (things.length < 2) return null

  const breakdowns: Breakdown[] = [{ id: "series", kind: "series", rows: series, values: bySeries.m }]
  if (!month && recipe.data.periodDays! % 7 === 0) breakdowns.push({ id: "weekday", kind: "weekday", rows: WEEKDAY_ORDER.map(String), values: byWeekday.m })
  for (const { id, field: by } of versusBreakdownFields(recipe)) {
    if (breakdowns.length >= LIMITS.faceoff.breakdowns) break
    const group = (versusGroups[by] ?? []).filter((r) => value(r[measure.field]) > 0)
    if (!crosses(group.map((r) => [String(r[field] ?? ""), String(r[by] ?? "")]))) continue
    const size = new Map<string, number>()
    for (const r of group) size.set(String(r[by] ?? ""), (size.get(String(r[by] ?? "")) ?? 0) + value(r[measure.field]))
    const order = [...size].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v)
    const max = LIMITS.faceoff.rows
    const keep = order.length <= max ? order : order.slice(0, max - 1)
    const other = sum(order.slice(keep.length).map((v) => size.get(v)!))
    // A field whose Other would hold more than half the total compares little.
    if (other > sum([...size.values()]) / 2) continue
    const names = order.length <= max ? order : [...keep, OTHER]
    const cells = table(names.length)
    for (const r of group) {
      const i = keep.indexOf(String(r[by] ?? ""))
      cells.add(String(r[field] ?? ""), i < 0 ? names.length - 1 : i, value(r[measure.field]))
    }
    breakdowns.push({ id, kind: "field", rows: names, values: cells.m })
  }
  // Things with one series each (an artist's genre) have no row in common: that split goes when another is left.
  const inSeries = [...bySeries.m].flatMap(([thing, v]) => v.flatMap((x, i): [string, string][] => (x > 0 ? [[thing, series[i]]] : [])))
  if (breakdowns.length > 1 && !crosses(inSeries)) breakdowns.shift()
  return { things, breakdowns, steps, bySteps: bySteps.m }
}

/** One day or month between two things. `winner`: 0 (left), 1 (right) or null for a tie. */
export type Win = { step: string; values: [number, number]; winner: 0 | 1 | null }

/**
 * Who had the better day: the larger value, or the smaller one when less is better. Days on
 * which neither has anything are left out: nobody played.
 */
export function winsBetween(versus: Versus, a: string, b: string, good: "up" | "down" = "up"): Win[] {
  const x = versus.bySteps.get(a) ?? []
  const y = versus.bySteps.get(b) ?? []
  return versus.steps.flatMap((step, i): Win[] => {
    const values: [number, number] = [x[i] ?? 0, y[i] ?? 0]
    if (values[0] === 0 && values[1] === 0) return []
    return [{ step, values, winner: values[0] === values[1] ? null : values[0] > values[1] === (good === "up") ? 0 : 1 }]
  })
}

/** How many of the largest things the opening pair is looked for in, and the share of days the loser must win. */
const OPENING = { among: 10, loserWins: 0.2 }

/**
 * The pair the screen opens on: the two largest neighbors by total that make a contest (the
 * loser wins at least a fifth of the days). Below the tenth place
 * nobody knows the names: with no contest above it, the two largest.
 */
export function openingPair(versus: Versus, good: "up" | "down" = "up"): [string, string] {
  const ids = versus.things.slice(0, OPENING.among).map((x) => x.id)
  for (let i = 0; i + 1 < ids.length; i++) {
    const wins = winsBetween(versus, ids[i], ids[i + 1], good)
    const won = [0, 1].map((side) => wins.filter((w) => w.winner === side).length)
    if (wins.length > 0 && Math.min(...won) >= wins.length * OPENING.loserWins) return [ids[i], ids[i + 1]]
  }
  return [ids[0], ids[1]]
}
