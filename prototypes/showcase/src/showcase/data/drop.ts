import type { Row } from "../../lib/data/types.ts"
import { LIMITS, type Recipe } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { nests, splitFields } from "./splitMap.ts"

// The drop layout's data: every thing (a store, an agent) as one ball, and the ways to sort the
// balls into bins. The recipe adds nothing: a field sorts the things when each of them has one
// value of it. Two more ways need only the measure: how much a thing grew against the
// total, and which series it has more of than the others do.

export type Ball = { id: string; now: number; was: number; /** Index into `roots`: its color. */ root: number }
export type Growth = "ahead" | "behind" | "against" | "new"
export type DropBin = { id: string; now: number; was: number; balls: number[] }
export type DropScene = {
  id: string
  /** "growth": the bins' ids are Growth; "feature": they are series; else values of a field. */
  kind: "whole" | "filter" | "field" | "growth" | "feature"
  bins: DropBin[]
}
export type Drop = { balls: Ball[]; scenes: DropScene[]; /** The names behind the colors. */ roots: string[]; /** What the colors are: the groups of a field, or the feature. */ colors: "field" | "feature"; /** The total rose: "ahead" grew more than it, "behind" less, "against" fell. When it fell, "ahead" rose, "behind" fell less, "against" fell more. */ rose: boolean }

const text = (row: Row, field: string) => String(row[field] ?? "")

/** The fields the layout asks for: the split map's candidates and the ranking field. */
export const dropFields = (recipe: Recipe): string[] => [...new Set([...splitFields(recipe).map((c) => c.field), recipe.data.ranking.field])]

/** The field whose values become the balls: the ranking field when it has enough of them, else the view's field that has the most. */
function thingField(rows: Row[], recipe: Recipe): string | null {
  const size = (field: string) => new Set(rows.map((r) => text(r, field))).size
  const { least, things } = LIMITS.drop
  const ranking = recipe.data.ranking.field
  const fits = (n: number) => n >= least && n <= things
  if (fits(size(ranking))) return ranking
  const others = splitFields(recipe).filter((c) => c.kind === "field").map((c) => c.field)
  const best = others.filter((f) => fits(size(f))).sort((a, b) => size(b) - size(a))[0]
  return best ?? [ranking, ...others].find((f) => size(f) >= least) ?? null
}

/** Null without its rows (another layout) or with too few things. `most`: bins that fit side by side; the smallest share one, Other. */
export function dropData(model: ShowcaseModel, most: number = LIMITS.drop.bins): Drop | null {
  const { recipe } = model
  const { split: now, previousSplit: was } = model.data.rows
  if (!now || !was) return null
  const rows = [...now, ...was]
  const field = thingField(rows, recipe)
  if (field === null) return null
  const amount = (row: Row) => Math.max(0, Number(row[recipe.data.measure.field] ?? 0) || 0)

  const things = new Map<string, { now: number; was: number; series: number[] }>()
  for (const [list, key] of [[now, "now"], [was, "was"]] as const)
    for (const row of list) {
      const id = text(row, field)
      const thing = things.get(id) ?? { now: 0, was: 0, series: model.series.map(() => 0) }
      thing[key] += amount(row)
      if (key === "now") {
        const s = model.series.indexOf(text(row, recipe.data.series))
        thing.series[s < 0 ? model.series.length - 1 : s] += amount(row)
      }
      things.set(id, thing)
    }
  const list = [...things].map(([id, x]) => ({ id, ...x })).filter((x) => x.now > 0).sort((a, b) => b.now - a.now || a.id.localeCompare(b.id))
  if (list.length < LIMITS.drop.least) return null

  const total = sum(list.map((x) => x.now))
  // A thing that is gone counts in the total before, as in the headline.
  const before = sum([...things.values()].map((x) => x.was))
  const rose = total >= before
  const rate = before > 0 ? total / before : 1
  const growthOf = (x: { now: number; was: number }): Growth => {
    if (x.was <= 0) return "new"
    const r = x.now / x.was
    if (rose) return r > rate ? "ahead" : r >= 1 ? "behind" : "against"
    return r >= 1 ? "ahead" : r >= rate ? "behind" : "against"
  }
  // Where a thing stands out: the series whose share in it is highest against its share in the total.
  // The plain largest series would often be the same one for every thing.
  const mix = model.series.map((_, s) => sum(list.map((x) => x.series[s])) / total)
  const feature = list.map((x) => {
    const lift = x.series.map((v, s) => (mix[s] > 0 ? v / x.now / mix[s] : 0))
    return model.series[lift.indexOf(Math.max(...lift))]
  })

  /** Bins by a key per ball: `order` as given, else the largest first; past `max`, the smallest share OTHER. */
  const bins = (keys: string[], { order, most: max = most }: { order?: string[]; most?: number } = {}): DropBin[] => {
    const map = new Map<string, DropBin>()
    keys.forEach((key, i) => {
      const bin = map.get(key) ?? { id: key, now: 0, was: 0, balls: [] }
      bin.now += list[i].now
      bin.was += list[i].was
      bin.balls.push(i)
      map.set(key, bin)
    })
    const place = (id: string) => (order!.includes(id) ? order!.indexOf(id) : order!.length)
    const all = [...map.values()].sort((a, b) => (order ? place(a.id) - place(b.id) : 0) || b.now - a.now || a.id.localeCompare(b.id))
    const own = all.filter((b) => b.id !== OTHER)
    const rest = all.filter((b) => b.id === OTHER)
    while (own.length + (rest.length ? 1 : 0) > max) rest.push(own.pop()!)
    if (!rest.length) return own
    return [...own, { id: OTHER, now: sum(rest.map((b) => b.now)), was: sum(rest.map((b) => b.was)), balls: rest.flatMap((b) => b.balls).sort((a, b) => a - b) }]
  }

  // The fields that sort the things, few values first: every thing has one value of each.
  const sorting = splitFields(recipe)
    .filter((c) => c.field !== field && c.kind !== "series")
    .flatMap((c) => {
      const map = nests(rows, field, c.field)
      if (!map) return []
      const keys = list.map((x) => map.get(x.id)!)
      const values = new Set(keys).size
      return values >= 2 && values < list.length / 1.5 ? [{ ...c, keys, values }] : []
    })
    .sort((a, b) => a.values - b.values)
  const top = sorting.find((s) => s.values <= LIMITS.series)
  // Folded only where bins are narrow; the colors always tell every value apart.
  const roots = top ? bins(top.keys, { most: Infinity }).map((b) => b.id) : model.series
  const rootKeys = top ? top.keys : feature

  const scenes: DropScene[] = sorting
    .map((s) => ({ id: s.id, kind: s.kind === "filter" ? ("filter" as const) : ("field" as const), bins: bins(s.keys, { order: s.kind === "filter" ? recipe.data.filterOrder : undefined }) }))
    // Too many values for the bins: a scene that is mostly Other says nothing.
    .filter((s) => s.bins.every((b) => b.id !== OTHER || b.now <= total / 2))
    .slice(0, LIMITS.drop.scenes - 1)
  const byGrowth = bins(list.map(growthOf), { order: ["ahead", "behind", "against", "new"] })
  if (byGrowth.length > 1) scenes.push({ id: "growth", kind: "growth", bins: byGrowth })
  if (scenes.length < LIMITS.drop.scenes && new Set(feature).size > 1) scenes.push({ id: "feature", kind: "feature", bins: bins(feature) })
  if (scenes.length < 2) scenes.unshift({ id: "whole", kind: "whole", bins: bins(list.map(() => "whole")) })
  return { balls: list.map((x, i) => ({ id: x.id, now: x.now, was: x.was, root: Math.max(0, roots.indexOf(rootKeys[i])) })), scenes, roots, colors: top ? "field" : "feature", rose }
}
