import type { Row } from "../../lib/data/types.ts"
import { LIMITS } from "../recipe.types.ts"
import { sum, type ShowcaseModel } from "./model.ts"
import { isMain, splitFields, type SplitLevel } from "./splitMap.ts"

// The knock-out layout's data: every thing is a tower of the same parts (the series). A part that is knocked
// out leaves all towers at once, and the towers are ranked again by what is left. The recipe adds nothing:
// the filter and the view fields that hold several parts each are the scenes.

export type Tower = { id: string; /** Per part, in the order of `parts`. */ values: number[]; total: number }
export type KnockoutScene = { id: string; kind: SplitLevel["kind"]; /** Every thing, largest first. */ towers: Tower[] }
export type Knockout = {
  /** The series, in color order. */
  parts: string[]
  /** Per part, over everything. */
  sums: number[]
  total: number
  scenes: KnockoutScene[]
}

/** What is left of a tower. */
export const left = (tower: Pick<Tower, "values">, out: ReadonlySet<number>) => sum(tower.values.filter((_, p) => !out.has(p)))

/** Every tower's place (0 = largest) by what is left; equal ones keep their order. */
export function places(towers: readonly Pick<Tower, "values">[], out: ReadonlySet<number>): number[] {
  const rest = towers.map((o) => left(o, out))
  const order = towers.map((_, i) => i).sort((a, b) => rest[b] - rest[a] || a - b)
  const at = towers.map(() => 0)
  order.forEach((i, place) => (at[i] = place))
  return at
}

export type Move = { tower: number; from: number; to: number }
/** Who climbs and who falls most when parts are out, counted from the places with everything in; larger ones win a tie. */
export function moves(towers: readonly Pick<Tower, "values">[], out: ReadonlySet<number>): { up: Move | null; down: Move | null } {
  const at = places(towers, out)
  let up: Move | null = null
  let down: Move | null = null
  at.forEach((to, from) => {
    if (from - to > (up ? up.from - up.to : 0)) up = { tower: from, from, to }
    if (to - from > (down ? down.to - down.from : 0)) down = { tower: from, from, to }
  })
  return { up, down }
}

/** How many places the shown towers move in all when one more part goes. */
export function stirred(towers: readonly Pick<Tower, "values">[], shown: number, out: ReadonlySet<number>, part: number): number {
  const now = places(towers, out)
  const then = places(towers, new Set([...out, part]))
  return sum(now.map((place, i) => (Math.min(place, then[i]) < shown ? Math.abs(place - then[i]) : 0)))
}

/**
 * The part that tells most when it goes next: the one that sends the shown towers furthest from where they stand,
 * then the largest. Null when only one part is left.
 */
export function nextPart(knockout: Pick<Knockout, "sums">, towers: readonly Pick<Tower, "values">[], shown: number, out: ReadonlySet<number>): number | null {
  const rest = knockout.sums.map((_, p) => p).filter((p) => !out.has(p) && knockout.sums[p] > 0)
  if (rest.length < 2) return null
  const stir = (p: number) => stirred(towers, shown, out, p)
  const score = new Map(rest.map((p) => [p, stir(p)]))
  return rest.sort((a, b) => score.get(b)! - score.get(a)! || knockout.sums[b] - knockout.sums[a])[0]
}

/** Null without the split rows (another layout), with too few parts, or when no field holds several of them. */
export function knockoutData(model: ShowcaseModel): Knockout | null {
  const { recipe, data, series: parts } = model
  const rows = data.rows.split
  const { parts: leastParts, least, good, scenes: most } = LIMITS.knockout
  if (!rows || parts.length < leastParts) return null
  const amount = (row: Row) => Number(row[recipe.data.measure.field] ?? 0) || 0
  const sums = parts.map(() => 0)
  for (const row of rows) sums[model.seriesIndex(row)] += amount(row)
  const scenes = splitFields(recipe).flatMap(({ field, id, kind }): KnockoutScene[] => {
    if (kind === "series") return []
    const by = new Map<string, number[]>()
    for (const row of rows) {
      const name = String(row[field] ?? "")
      const values = by.get(name) ?? parts.map(() => 0)
      values[model.seriesIndex(row)] += amount(row)
      by.set(name, values)
    }
    const towers = [...by].map(([name, values]) => ({ id: name, values, total: sum(values) })).filter((o) => o.total > 0)
    towers.sort((a, b) => b.total - a.total || a.id.localeCompare(b.id))
    // A thing that has one part only is no tower: knocking it out would only empty it.
    const mixed = towers.filter((o) => o.values.filter((v) => v > 0).length > 1).length
    return towers.length >= least && mixed * 2 > towers.length ? [{ id, kind, towers }] : []
  })
  // A scene in which places change opens the screen; among those the ranked field when all of it can be taken in, else
  // one with a good number of towers.
  const still = new Set(scenes.filter((s) => parts.every((_, p) => stirred(s.towers, LIMITS.knockout.towers, new Set(), p) === 0)).map((s) => s.id))
  scenes.sort((a, b) => Number(still.has(a.id)) - Number(still.has(b.id)) || Number(isMain(recipe, b.id, b.towers.length)) - Number(isMain(recipe, a.id, a.towers.length)) || Math.abs(a.towers.length - good) - Math.abs(b.towers.length - good))
  return scenes.length > 0 ? { parts, sums, total: sum(sums), scenes: scenes.slice(0, most) } : null
}
