import type { Row } from "../../lib/data/types.ts"
import { LIMITS } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { splitFields, type SplitLevel } from "./splitMap.ts"

// The data of the two layouts that say what a change is made of (jack-in-the-box and stepping stones): every
// thing of a field with its change since the period before, and that change cut into parts: the series, or, for
// a series, another field. The recipe adds nothing: the filter, the series and the view fields are the scenes.
// It is a breakdown, not a proof of a cause.

export type Part = {
  id: string
  now: number
  was: number
  change: number
  /** The change as the screen writes it: whole numbers that add up to the thing's own. */
  written: number
  color: number
}
export type Changed = {
  id: string
  now: number
  was: number
  change: number
  written: number
  /** What changed, largest rise first, largest fall last. */
  parts: Part[]
}
export type CausesScene = {
  id: string
  kind: SplitLevel["kind"]
  /** The field the parts are values of. */
  by: string
  /** Largest rise first. */
  things: Changed[]
  /** How many things there are in all: with too many, those that changed most are shown. */
  of: number
  /** How many of all things rose. */
  rose: number
}
export type Causes = { now: number; was: number; change: number; colors: string[]; scenes: CausesScene[] }

/** Whole numbers that still add up to the rounded sum: what is left over goes to those that lost the most. */
export function wholes(values: readonly number[]): number[] {
  const out = values.map(Math.floor)
  const order = values.map((_, i) => i).sort((a, b) => values[b] - out[b] - (values[a] - out[a]) || a - b)
  let rest = Math.round(sum([...values])) - sum(out)
  for (const i of order) if (rest-- > 0) out[i]++
  return out
}

/** The change without some of the parts. */
export const without = (thing: Pick<Changed, "parts">, out: ReadonlySet<number>) => sum(thing.parts.filter((_, i) => !out.has(i)).map((p) => p.written))

/** The part that moved a thing most in the direction it went, and the one that pulled hardest the other way, if any did. */
export function mainParts({ parts, written }: Pick<Changed, "parts" | "written">): { most: number; against: number | null } {
  const way = written >= 0 ? 1 : -1
  // "Other" is a bundle: it is named only when nothing else went that way.
  const largest = (side: number) =>
    parts
      .map((_, i) => i)
      .filter((i) => parts[i].change * side > 0)
      .sort((a, b) => Number(parts[a].id === OTHER) - Number(parts[b].id === OTHER) || (parts[b].change - parts[a].change) * side)[0]
  const against = largest(-way)
  const most = largest(way) ?? against
  return { most, against: against === undefined || against === most ? null : against }
}

/** Rises, the largest first, then falls, the smallest first; "Other" between them, whatever its size. */
const inOrder = (a: Part, b: Part) =>
  Number(b.change > 0) - Number(a.change > 0) || (Number(a.id === OTHER) - Number(b.id === OTHER)) * (a.change > 0 ? 1 : -1) || b.change - a.change || a.id.localeCompare(b.id)

/** The thing that opens the screen: the one that changed most in the direction everything went, with more than one part to show. */
export function openingThing(things: readonly Changed[], change: number): number {
  const order = things.map((_, i) => i).sort((a, b) => (change >= 0 ? things[b].change - things[a].change : things[a].change - things[b].change))
  return order.find((i) => things[i].parts.length > 1) ?? order[0]
}

type Sums = Map<string, { now: number; was: number }>

/** Null without the split rows (another layout), without a period before, or when no field has enough things that changed. */
export function causesData(model: ShowcaseModel): Causes | null {
  const { recipe, data } = model
  const { split: now, previousSplit: was } = data.rows
  if (!now || !was) return null
  const amount = (row: Row) => Number(row[recipe.data.measure.field] ?? 0) || 0
  const all = { now: sum(now.map(amount)), was: sum(was.map(amount)) }
  if (all.now <= 0 || all.was <= 0) return null
  const { least, things: most, parts: some, scenes: count } = LIMITS.jackbox
  const fields = splitFields(recipe)
  const series = recipe.data.series
  const add = (into: Sums, key: string, period: "now" | "was", v: number) => {
    const s = into.get(key) ?? { now: 0, was: 0 }
    s[period] += v
    into.set(key, s)
  }
  /** Things of a field, each with the sums of another field's values. */
  const cross = (field: string, by: string, name: (row: Row) => string) => {
    const things = new Map<string, Sums>()
    for (const [rows, period] of [[now, "now"], [was, "was"]] as const)
      for (const row of rows) {
        const id = String(row[field] ?? "")
        if (!things.has(id)) things.set(id, new Map())
        add(things.get(id)!, by === series ? (model.series[model.seriesIndex(row)] ?? OTHER) : name(row), period, amount(row))
      }
    return things
  }
  const scenes = fields.flatMap(({ field, id, kind }): CausesScene[] => {
    // A series is cut by the filter, else by the first view field; everything else by the series.
    const by = kind === "series" ? fields.find((f) => f.kind !== "series")?.field : series
    if (by === undefined) return []
    const things = [...cross(field, by, (row) => String(row[by] ?? ""))].map(([name, sums]): Changed => {
      let list = [...sums].map(([part, s]) => ({ id: part, ...s, change: s.now - s.was, written: 0, color: kind === "series" ? colorOf(model, name) : colorOf(model, part) }))
      // Too many parts: those that changed least go together, so a large change of a small one shows.
      if (list.length > some) {
        list.sort((a, b) => Number(a.id === OTHER) - Number(b.id === OTHER) || Math.abs(b.change) - Math.abs(a.change))
        const rest = list.slice(some - 1)
        const [n, w] = [sum(rest.map((p) => p.now)), sum(rest.map((p) => p.was))]
        list = [...list.slice(0, some - 1), { id: OTHER, now: n, was: w, change: n - w, written: 0, color: list[0].color }]
      }
      // Sums of decimals: a part that did not change must not show as a tiny one.
      list = list.filter((p) => Math.abs(p.change) > 1e-6 * Math.max(1, p.now, p.was)).sort(inOrder)
      const change = sum(list.map((p) => p.change))
      const written = wholes(list.map((p) => p.change))
      return { id: name, now: sum([...sums.values()].map((s) => s.now)), was: sum([...sums.values()].map((s) => s.was)), change, written: sum(written), parts: list.map((p, i) => ({ ...p, written: written[i] })) }
    })
    const mixed = things.filter((o) => o.parts.length > 1).length
    if (things.length < least || mixed * 2 <= things.length) return []
    const shown = things.length > most ? [...things].sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, most) : things
    return [{ id, kind, by, things: shown.sort((a, b) => b.change - a.change || a.id.localeCompare(b.id)), of: things.length, rose: things.filter((o) => o.change > 0).length }]
  })
  // The field the user ranks by opens the screen, however many things it has: one of them is what people ask about.
  const ranked = (s: CausesScene) => fields.some((f) => f.id === s.id && f.field === recipe.data.ranking.field)
  scenes.sort((a, b) => Number(ranked(b)) - Number(ranked(a)))
  return scenes.length > 0 ? { ...all, change: all.now - all.was, colors: model.series, scenes: scenes.slice(0, count) } : null
}

/** A series' own color; what is in no color of its own (it sold in the period before only) has the last one. */
function colorOf(model: ShowcaseModel, name: string) {
  const i = model.series.indexOf(name)
  return i >= 0 ? i : model.series.includes(OTHER) ? model.series.length - 1 : Math.min(model.series.length, LIMITS.series - 1)
}
