import type { ShowcaseField } from "../lib/data/fields.ts"
import type { Messages } from "../i18n/messages/en.ts"
import type { PaletteName } from "./palettes.ts"

// The shape of a showcase recipe: what one data set shows, in a few declarative
// choices. The look (placement, sizes, type, colors, motion) is fixed by the
// skeleton and the palettes; a recipe only says which data goes where.
// SHOWCASE.md explains how to pick each value for a new data set.

/** A view's display name lives in the locale files under showcase.views. */
export type ViewKey = keyof Messages["showcase"]["views"]
/** A KPI's display name lives in the locale files under showcase.kpis. */
export type KpiKey = keyof Messages["showcase"]["kpis"]

/** How a view groups the rows into buckets. */
export type BucketBy =
  /** Every day of the current period, in order. */
  | { date: "day" }
  /** Monday to Sunday. */
  | { date: "weekday" }
  /**
   * The values of a field. `order`: "size" (largest first, the default for
   * treemap and bubbles), "number" (numeric values, ascending) or "name"
   * (alphabetical, the default for bars). `label: "hour"` shows 0–23 as times.
   */
  | { field: ShowcaseField; order?: "size" | "number" | "name"; label?: "hour" }

export type ChartForm = "bars" | "treemap" | "bubbles"

export type ViewSpec = {
  id: ViewKey
  /**
   * bars: stacked bars, for an ordered grouping (days, hours, weekdays, steps);
   * treemap: many things compared by size (stores, customers, pages);
   * bubbles: a few categories (channels, methods, types).
   */
  form: ChartForm
  by: BucketBy
  /** Treemap only: a field that describes each bucket (a store's country), shown on hover. */
  detail?: ShowcaseField
}

export type Format = "currency" | "count" | "decimal" | "percent"

export type KpiSpec = {
  id: KpiKey
  /** A sum, or sum / sum for averages and rates. */
  formula: { sum: ShowcaseField } | { divide: [numerator: ShowcaseField, denominator: ShowcaseField] }
  format: Format
  /** Which direction is good news (default "up"). Decides the delta's color. */
  good?: "up" | "down"
}

export type Recipe = {
  palette: PaletteName
  data: {
    /** The date field; the screen compares the last `periodDays` days with the ones before. */
    date: ShowcaseField
    periodDays: number
    /**
     * The main number: summed, shown in the headline KPI, the chart, the series and the ranking.
     * `good`: which direction is good news (default "up"); decides the headline delta's color.
     */
    measure: { field: ShowcaseField; format: "currency" | "count"; good?: "up" | "down" }
    /** The colors: one per value, up to 6; past 6, the top 5 plus Other. The series panel filters them. */
    series: ShowcaseField
    /** The tabs in the top bar: up to 4 values; past 4, the top 3 plus an Other tab. Or none. */
    filter?: ShowcaseField
    /** The ranking panel: the field ranked by the measure, and an optional detail line. */
    ranking: { field: ShowcaseField; detail?: ShowcaseField }
  }
  /** Two or three KPIs under the headline (fewer leaves the KPI panel half empty). */
  kpis: KpiSpec[]
  /** Two to five views; the first one shows first. */
  views: ViewSpec[]
}

// Limits the screen is designed for.
// - series, filterValues, treemap and bubbles buckets: past the limit, the smallest
//   are folded into Other at run time, so totals still agree. The ranking of
//   values is taken across all series (checkboxes do not reshuffle Other).
// - bars: never folded or cut, because their order carries meaning (days, hours,
//   steps). More than `bars` buckets still draws, just thin; group by a coarser field
//   or use a treemap instead (SHOWCASE.md).
export const LIMITS = {
  views: [2, 5],
  kpis: [2, 3],
  periodDays: [7, 31],
  series: 6,
  filterValues: 4,
  buckets: { bars: 31, treemap: 60, bubbles: 8 },
} as const

/** Problems with a recipe, as sentences. Empty when it is valid. */
export function recipeProblems(recipe: Recipe, fields: readonly string[]): string[] {
  const problems: string[] = []
  const known = (field: string | undefined, where: string) => {
    if (field !== undefined && !fields.includes(field)) problems.push(`${where}: "${field}" is not a field in fields.ts`)
  }
  const { data, views, kpis } = recipe

  known(data.date, "data.date")
  known(data.measure.field, "data.measure")
  known(data.series, "data.series")
  known(data.filter, "data.filter")
  known(data.ranking.field, "data.ranking")
  known(data.ranking.detail, "data.ranking.detail")
  const [minDays, maxDays] = LIMITS.periodDays
  if (!Number.isInteger(data.periodDays) || data.periodDays < minDays || data.periodDays > maxDays)
    problems.push(`data.periodDays must be a whole number from ${minDays} to ${maxDays}`)
  if (data.filter !== undefined && data.filter === data.series) problems.push("data.filter and data.series must be different fields")
  if (data.ranking.field === data.series) problems.push("data.ranking must not be the series field")

  const [minViews, maxViews] = LIMITS.views
  if (views.length < minViews || views.length > maxViews) problems.push(`views: ${minViews} to ${maxViews} views, found ${views.length}`)
  const ids = views.map((v) => v.id)
  if (new Set(ids).size !== ids.length) problems.push("views: each id once")
  views.forEach((v, i) => {
    const where = `views[${i}] (${v.id})`
    if ("date" in v.by) {
      if (v.form !== "bars") problems.push(`${where}: a date grouping needs form "bars"`)
    } else {
      known(v.by.field, where)
      if (v.by.field === data.series) problems.push(`${where}: grouping by the series field leaves one color per bucket`)
      if (v.by.field === data.filter) problems.push(`${where}: grouping by the filter field leaves one bucket per tab`)
      if (v.by.label === "hour" && v.by.order !== "number") problems.push(`${where}: label "hour" needs order "number"`)
    }
    if (v.detail !== undefined) {
      known(v.detail, `${where}.detail`)
      if (v.form !== "treemap") problems.push(`${where}: detail is for treemap views only`)
    }
  })

  const [minKpis, maxKpis] = LIMITS.kpis
  if (kpis.length < minKpis || kpis.length > maxKpis) problems.push(`kpis: ${minKpis} to ${maxKpis} KPIs, found ${kpis.length}`)
  if (new Set(kpis.map((k) => k.id)).size !== kpis.length) problems.push("kpis: each id once")
  kpis.forEach((k, i) => {
    const where = `kpis[${i}] (${k.id})`
    if ("sum" in k.formula) known(k.formula.sum, where)
    else k.formula.divide.forEach((f) => known(f, where))
  })
  return problems
}

/** Every field the queries must sum: the measure and the KPI fields. */
export function summedFields(recipe: Recipe): ShowcaseField[] {
  const out = new Set<ShowcaseField>([recipe.data.measure.field])
  for (const k of recipe.kpis) {
    if ("sum" in k.formula) out.add(k.formula.sum)
    else k.formula.divide.forEach((f) => out.add(f))
  }
  return [...out]
}
