import type { Row } from "../../lib/data/types.ts"
import { LIMITS, summedFields, type Recipe } from "../recipe.types.ts"
import { sum, type ShowcaseModel, type Totals } from "./model.ts"
import { nests, splitFields } from "./splitMap.ts"

// Every thing (a store, an agent) with its own numbers, its groups and its color: what the layouts
// share that show each thing as one body (drop, magnets). The recipe adds nothing.

export type Thing = {
  id: string
  now: number
  was: number
  /** The measure now, per series of the model. */
  series: number[]
  /** The summed fields now, for ratios. */
  totals: Totals
  /** Index into `roots`: its color. */
  root: number
}
/** A field with one value per thing: `keys` in the order of the things. */
export type Sorting = { id: string; kind: "filter" | "field"; keys: string[]; values: number }
export type Things = {
  /** Largest first. */
  list: Thing[]
  /** The fields that sort the things, few values first. */
  sorting: Sorting[]
  /** The series each thing stands out in. */
  feature: string[]
  /** The names behind the colors, largest first. */
  roots: string[]
  /** What the colors are: the groups of a field, or the feature. */
  colors: "field" | "feature"
  total: number
  /** The total of the period before, with the things that are gone, as in the headline. */
  before: number
  /** How many had something before and nothing now: no body, but they count in the change. */
  gone: number
}

const text = (row: Row, field: string) => String(row[field] ?? "")

/** The fields these layouts ask for: the split map's candidates and the ranking field. */
export const thingFields = (recipe: Recipe): string[] => [...new Set([...splitFields(recipe).map((c) => c.field), recipe.data.ranking.field])]

type Limits = { least: number; things: number }

/** The field whose values become the bodies: the ranking field when it has enough of them, else the view's field that has the most. */
function thingField(rows: Row[], recipe: Recipe, { least, things }: Limits): string | null {
  const size = (field: string) => new Set(rows.map((r) => text(r, field))).size
  const ranking = recipe.data.ranking.field
  const fits = (n: number) => n >= least && n <= things
  if (fits(size(ranking))) return ranking
  const others = splitFields(recipe).filter((c) => c.kind === "field").map((c) => c.field)
  const best = others.filter((f) => fits(size(f))).sort((a, b) => size(b) - size(a))[0]
  return best ?? [ranking, ...others].find((f) => size(f) >= least) ?? null
}

/** Null without the rows (another layout) or with too few things. */
export function thingsOf(model: ShowcaseModel, limits: Limits): Things | null {
  const { recipe } = model
  const { split: now, previousSplit: was } = model.data.rows
  if (!now || !was) return null
  const rows = [...now, ...was]
  const field = thingField(rows, recipe, limits)
  if (field === null) return null
  const summed = summedFields(recipe)
  const amount = (row: Row) => Math.max(0, Number(row[recipe.data.measure.field] ?? 0) || 0)

  const things = new Map<string, Omit<Thing, "id" | "root">>()
  for (const [list, key] of [[now, "now"], [was, "was"]] as const)
    for (const row of list) {
      const id = text(row, field)
      const thing = things.get(id) ?? { now: 0, was: 0, series: model.series.map(() => 0), totals: {} }
      thing[key] += amount(row)
      if (key === "now") {
        const s = model.series.indexOf(text(row, recipe.data.series))
        thing.series[s < 0 ? model.series.length - 1 : s] += amount(row)
        for (const f of summed) thing.totals[f] = (thing.totals[f] ?? 0) + (Number(row[f] ?? 0) || 0)
      }
      things.set(id, thing)
    }
  const list = [...things].map(([id, x]) => ({ id, ...x })).filter((x) => x.now > 0).sort((a, b) => b.now - a.now || a.id.localeCompare(b.id))
  if (list.length < limits.least) return null
  const total = sum(list.map((x) => x.now))

  // Where a thing stands out: the series whose share in it is highest against its share in the total.
  // The plain largest series would often be the same one for every thing.
  const mix = model.series.map((_, s) => sum(list.map((x) => x.series[s])) / total)
  const feature = list.map((x) => {
    const lift = x.series.map((v, s) => (mix[s] > 0 ? v / x.now / mix[s] : 0))
    return model.series[lift.indexOf(Math.max(...lift))]
  })

  // The fields that sort the things, few values first: every thing has one value of each.
  const sorting = splitFields(recipe)
    .filter((c) => c.field !== field && c.kind !== "series")
    .flatMap((c) => {
      const map = nests(rows, field, c.field)
      if (!map) return []
      const keys = list.map((x) => map.get(x.id)!)
      const values = new Set(keys).size
      return values >= 2 && values < list.length / 1.5 ? [{ id: c.id, kind: c.kind === "filter" ? ("filter" as const) : ("field" as const), keys, values }] : []
    })
    .sort((a, b) => a.values - b.values)
  // The colors always tell every value apart, so a field gives them only when it has few.
  const top = sorting.find((s) => s.values <= LIMITS.series)
  const rootKeys = top ? top.keys : feature
  const size = (key: string) => sum(list.map((x, i) => (rootKeys[i] === key ? x.now : 0)))
  const roots = top ? [...new Set(rootKeys)].sort((a, b) => size(b) - size(a) || a.localeCompare(b)) : model.series
  return {
    list: list.map((x, i) => ({ ...x, root: Math.max(0, roots.indexOf(rootKeys[i])) })),
    sorting,
    feature,
    roots,
    colors: top ? "field" : "feature",
    total,
    before: sum([...things.values()].map((x) => x.was)),
    gone: [...things.values()].filter((x) => x.now <= 0 && x.was > 0).length,
  }
}
