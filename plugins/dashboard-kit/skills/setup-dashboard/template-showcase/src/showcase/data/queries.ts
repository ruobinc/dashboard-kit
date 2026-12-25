import type { DataSource, Dimension, Measure, Query, Row } from "../../lib/data/types.ts"
import { splitFields } from "./splitMap.ts"
import { thingFields } from "./things.ts"
import { periodLength, periodUnit, summedFields, versusField, type PeriodUnit, type Recipe } from "../recipe.types.ts"

// The showcase's queries, built from the recipe. Every query sums the measure and
// the KPI fields; ratios are computed later from the sums.
// - base:     date (day) × filter × series, current period (KPIs, series panel, date views)
// - previous: filter × series, previous period (KPI deltas)
// - one per grouping field (field views and the ranking): field × detail × filter × series
// - one per dumbbell or bridge grouping: the same, previous period
// - unusual days: date (day) × filter × series, previous period, when a view shows days
// - face-off layout: date (day) × versus field × series over both periods, and versus field × each view's field
// - timeline layout: date (day) × ranking field × filter × series, over both periods

export type Period = { from: string; to: string }
export type Periods = { current: Period; previous: Period }

export type ShowcaseRows = {
  base: Row[]
  previous: Row[]
  /** Keyed by groupKey(field, detail). */
  groups: Record<string, Row[]>
  /** Previous-period groups for dumbbell and bridge views, keyed by groupKey(field, detail). */
  previousGroups: Record<string, Row[]>
  /** Previous-period days, for unusual days (stop L): date × filter × series. Only with a day view. */
  previousDays?: Row[]
  /** The timeline layout's rows: date × ranking field × filter × series, both periods. */
  timeline?: Row[]
  /** The split map's rows: every field that may be a level (splitMap.ts), now and in the period before; those of the drop and magnets layouts hold the ranking field too. */
  split?: Row[]
  previousSplit?: Row[]
  /** The face-off's rows: date × versus field × series, both periods. */
  versus?: Row[]
  /** The strings' rows: date × versus field × filter × series, both periods. */
  strings?: Row[]
  /** The trails' rows: date × one field, both periods, keyed by that field. */
  trails?: Record<string, Row[]>
  /** The coil's rows: date, both periods. */
  coil?: Row[]
  /** The face-off's other breakdowns: versus field × a view's field, current period, keyed by that field. */
  versusGroups?: Record<string, Row[]>
}

/** `asOf`: the latest date in the data; `since`: the earliest. */
export type ShowcaseData = { periods: Periods; rows: ShowcaseRows; asOf?: string; since?: string }

export function shiftDays(day: string, days: number) {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Current = the last `days` days in the data; previous = the same number of days before. */
export function periodsFrom(asOf: string, days: number): Periods {
  return {
    current: { from: shiftDays(asOf, -(days - 1)), to: asOf },
    previous: { from: shiftDays(asOf, -(2 * days - 1)), to: shiftDays(asOf, -days) },
  }
}

/** The first day of the month `months` away from `day`'s month. */
export function monthStart(day: string, months = 0) {
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

/** The last day of `day`'s month. */
export const monthEnd = (day: string) => shiftDays(monthStart(day, 1), -1)

/**
 * Current = the last `months` calendar months, up to the month of `asOf`; previous =
 * the same number of months before. Whole months, so every month holds its own dates.
 */
export function monthPeriodsFrom(asOf: string, months: number): Periods {
  return {
    current: { from: monthStart(asOf, -(months - 1)), to: monthEnd(asOf) },
    previous: { from: monthStart(asOf, -(2 * months - 1)), to: shiftDays(monthStart(asOf, -(months - 1)), -1) },
  }
}

/** The first day of `day`'s calendar quarter. */
export const quarterStart = (day: string) => monthStart(day, -((Number(day.slice(5, 7)) - 1) % 3))

/** Current = the last `quarters` calendar quarters, up to the quarter of `asOf`; previous = the same number before. */
export const quarterPeriodsFrom = (asOf: string, quarters: number): Periods => monthPeriodsFrom(monthStart(quarterStart(asOf), 2), 3 * quarters)

/** The two periods of a recipe. Weeks are seven days each, counted back from `asOf`. */
export function periodsOf(asOf: string, unit: PeriodUnit, length: number): Periods {
  if (unit === "month") return monthPeriodsFrom(asOf, length)
  if (unit === "quarter") return quarterPeriodsFrom(asOf, length)
  return periodsFrom(asOf, unit === "week" ? 7 * length : length)
}

export const groupKey = (field: string, detail?: string) => (detail ? `${field}|${detail}` : field)

/** The grouping fields the recipe needs: field views and the ranking, each once. */
export function groupings(recipe: Recipe): { field: string; detail?: string }[] {
  const out = new Map<string, { field: string; detail?: string }>()
  const add = (field: string, detail?: string) => out.set(groupKey(field, detail), { field, detail })
  for (const v of recipe.views) if ("field" in v.by) add(v.by.field, v.detail)
  add(recipe.data.ranking.field, recipe.data.ranking.detail)
  return [...out.values()]
}

/** The groupings that also need the previous period: dumbbell and bridge views, each once. */
export function previousGroupings(recipe: Recipe): { field: string; detail?: string }[] {
  const out = new Map<string, { field: string; detail?: string }>()
  for (const v of recipe.views) if ((v.form === "dumbbell" || v.form === "bridge") && "field" in v.by) out.set(groupKey(v.by.field, v.detail), { field: v.by.field, detail: v.detail })
  return [...out.values()]
}

/** Whether a view shows single days (bars or calendar by { date: "day" }): unusual days light up there. */
export const showsDays = (recipe: Recipe) =>
  periodUnit(recipe) === "day" && recipe.views.some((v) => "date" in v.by && v.by.date === "day")

/** The layouts that ask for the compared field day by day (versus.ts). */
const VERSUS_LAYOUTS: readonly string[] = ["faceoff", "zipper", "cards"]

export function buildQueries(recipe: Recipe, periods: Periods): Record<string, Query> {
  const { date, filter, series } = recipe.data
  const measures: Measure[] = summedFields(recipe).map((field) => ({ field, aggregation: "sum" }))
  const split = [...(filter ? [{ field: filter }] : []), { field: series }]
  // A field used twice (a detail that is also the filter) is asked for once.
  const unique = (dims: Dimension[]) => dims.filter((d, i) => dims.findIndex((e) => e.field === d.field) === i)
  const current = [{ field: date, ...periods.current }]
  const queries: Record<string, Query> = {
    base: { name: "base", dimensions: [{ field: date, grain: "day" }, ...split], measures, filters: current },
    previous: { name: "previous", dimensions: split, measures, filters: [{ field: date, ...periods.previous }] },
  }
  const groupDims = (g: { field: string; detail?: string }) => unique([{ field: g.field }, ...(g.detail ? [{ field: g.detail }] : []), ...split])
  for (const g of groupings(recipe)) {
    const key = groupKey(g.field, g.detail)
    queries[`group:${key}`] = { name: key, dimensions: groupDims(g), measures, filters: current }
  }
  for (const g of previousGroupings(recipe)) {
    const key = groupKey(g.field, g.detail)
    queries[`prevgroup:${key}`] = { name: `previous ${key}`, dimensions: groupDims(g), measures, filters: [{ field: date, ...periods.previous }] }
  }
  if (showsDays(recipe)) {
    queries.previousDays = {
      name: "previous days",
      dimensions: [{ field: date, grain: "day" }, ...split],
      measures: [{ field: recipe.data.measure.field, aggregation: "sum" }],
      filters: [{ field: date, ...periods.previous }],
    }
  }
  if (recipe.layout === "timeline") {
    const { field } = recipe.data.ranking
    queries.timeline = {
      name: "timeline",
      dimensions: unique([{ field: date, grain: "day" }, { field }, ...split]),
      measures,
      filters: [{ field: date, from: periods.previous.from, to: periods.current.to }],
    }
  }
  if (recipe.layout !== undefined && VERSUS_LAYOUTS.includes(recipe.layout)) {
    const versus = versusField(recipe)
    const only: Measure[] = [{ field: recipe.data.measure.field, aggregation: "sum" }]
    queries.versus = {
      name: "versus",
      dimensions: [{ field: date, grain: "day" }, { field: versus }, { field: series }],
      measures: only,
      filters: [{ field: date, from: periods.previous.from, to: periods.current.to }],
    }
    if (recipe.layout !== "zipper") for (const v of recipe.views)
      if ("field" in v.by && v.by.field !== versus && v.by.field !== series)
        queries[`versus:${v.by.field}`] = { name: `versus ${v.by.field}`, dimensions: [{ field: versus }, { field: v.by.field }], measures: only, filters: current }
  }
  if (recipe.layout === "strings") {
    queries.strings = {
      name: "strings",
      dimensions: unique([{ field: date, grain: "day" }, { field: versusField(recipe) }, ...split]),
      measures: [{ field: recipe.data.measure.field, aggregation: "sum" }],
      filters: [{ field: date, from: periods.previous.from, to: periods.current.to }],
    }
  }
  if (recipe.layout === "coil")
    queries.coil = {
      name: "coil",
      dimensions: [{ field: date, grain: "day" }],
      measures: [{ field: recipe.data.measure.field, aggregation: "sum" }],
      filters: [{ field: date, from: periods.previous.from, to: periods.current.to }],
    }
  if (recipe.layout === "trail")
    for (const { field } of splitFields(recipe))
      queries[`trail:${field}`] = {
        name: `trail ${field}`,
        dimensions: [{ field: date, grain: "day" }, { field }],
        measures: [{ field: recipe.data.measure.field, aggregation: "sum" }],
        filters: [{ field: date, from: periods.previous.from, to: periods.current.to }],
      }
  const nested = ["splitmap", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "town", "curtain", "cloth"].includes(recipe.layout ?? "")
  if (nested || recipe.layout === "drop" || recipe.layout === "magnets" || recipe.layout === "dice") {
    const dimensions = (nested ? splitFields(recipe).map((c) => c.field) : thingFields(recipe)).map((field) => ({ field }))
    const only: Measure[] = [{ field: recipe.data.measure.field, aggregation: "sum" }]
    // The magnets and the dice also use the ratio KPIs.
    queries.split = { name: "split", dimensions, measures: recipe.layout === "magnets" || recipe.layout === "dice" ? measures : only, filters: current }
    queries.previousSplit = { name: "previous split", dimensions, measures: only, filters: [{ field: date, ...periods.previous }] }
  }
  return queries
}

/** Runs the period query, then the data queries in parallel. Null when there is no data. */
export async function loadShowcase(source: DataSource, recipe: Recipe): Promise<ShowcaseData | null> {
  const { date } = recipe.data
  const [last] = await source.query({ name: "periods", measures: [{ field: date, aggregation: "max" }] })
  if (last?.[date] == null) return null
  const asOf = String(last[date]).slice(0, 10)
  const [first] = await source.query({ name: "since", measures: [{ field: date, aggregation: "min" }] })
  const since = first?.[date] == null ? undefined : String(first[date]).slice(0, 10)
  const periods = periodsOf(asOf, periodUnit(recipe), periodLength(recipe))
  const queries = buildQueries(recipe, periods)
  const keys = Object.keys(queries)
  const results = await Promise.all(keys.map((k) => source.query(queries[k])))
  const rows: ShowcaseRows = { base: [], previous: [], groups: {}, previousGroups: {}, ...(queries.versus && { versusGroups: {} }) }
  keys.forEach((k, i) => {
    if (k === "base") rows.base = results[i]
    else if (k === "timeline") rows.timeline = results[i]
    else if (k === "split") rows.split = results[i]
    else if (k === "previousSplit") rows.previousSplit = results[i]
    else if (k === "coil") rows.coil = results[i]
    else if (k === "strings") rows.strings = results[i]
    else if (k === "versus") rows.versus = results[i]
    else if (k.startsWith("trail:")) (rows.trails ??= {})[k.slice("trail:".length)] = results[i]
    else if (k.startsWith("versus:")) (rows.versusGroups ??= {})[k.slice("versus:".length)] = results[i]
    else if (k === "previousDays") rows.previousDays = results[i]
    else if (k === "previous") rows.previous = results[i]
    else if (k.startsWith("prevgroup:")) rows.previousGroups[k.slice("prevgroup:".length)] = results[i]
    else rows.groups[k.slice("group:".length)] = results[i]
  })
  return { periods, rows, asOf, since }
}
