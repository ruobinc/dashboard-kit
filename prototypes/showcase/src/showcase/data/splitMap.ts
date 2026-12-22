import type { Row } from "../../lib/data/types.ts"
import { LIMITS, type Recipe } from "../recipe.types.ts"
import { sum } from "./model.ts"
import type { ShowcaseData } from "./queries.ts"

// The split map layout's data: nested groups of one thing (a region's countries, a country's
// stores), each with its total now and in the period before. The recipe adds nothing: which
// fields nest is read from the data. The levels go from few groups to many; when nothing
// is above the things, the whole comes first, as one group.

export type SplitGroup = { id: string; now: number; was: number; /** Its group in the coloring level; 0 without one. */ root: number }
export type SplitLevel = { id: string; kind: "whole" | "filter" | "series" | "field"; groups: SplitGroup[] }
export type SplitMap = {
  /** Few groups first. */
  levels: SplitLevel[]
  /** The things of the last level, those that have nothing now included: their group's index in every level. */
  leaves: { id: string; group: number[] }[]
  /** The groups that give the colors, as their names; empty when nothing is above the things. */
  roots: string[]
}

type Candidate = { field: string; id: string; kind: SplitLevel["kind"] }

/** The fields that may be a level: the filter, the series and the fields of the views. Each has a name on the screen. */
export function splitFields(recipe: Recipe): Candidate[] {
  const out: Candidate[] = []
  const add = (c: Candidate) => {
    if (!out.some((o) => o.field === c.field)) out.push(c)
  }
  if (recipe.data.filter !== undefined) add({ field: recipe.data.filter, id: "filter", kind: "filter" })
  add({ field: recipe.data.series, id: "series", kind: "series" })
  for (const v of recipe.views) if ("field" in v.by && v.by.order !== "number") add({ field: v.by.field, id: v.id, kind: "field" })
  return out
}

/** More things than this are not taken in at once. */
const TAKEN_IN = 15
/** Whether a scene is the ranked field, the one the viewer asked for, with few enough things to open the screen. */
export const isMain = (recipe: Recipe, id: string, things: number) =>
  things <= TAKEN_IN && splitFields(recipe).some((c) => c.id === id && c.field === recipe.data.ranking.field)

const text = (row: Row, field: string) => String(row[field] ?? "")

/** For every value of `inner`, its one value of `outer`; null when some value has several. */
export function nests(rows: Row[], inner: string, outer: string): Map<string, string> | null {
  const map = new Map<string, string>()
  for (const row of rows) {
    const [i, o] = [text(row, inner), text(row, outer)]
    const known = map.get(i)
    if (known === undefined) map.set(i, o)
    else if (known !== o) return null
  }
  return map
}

/** The longest chain of nested fields, few values first. The ranking field ends it when it can. */
function chain(rows: Row[], recipe: Recipe): Candidate[] {
  const candidates = splitFields(recipe)
  const count = new Map(candidates.map((c) => [c.field, new Set(rows.map((r) => text(r, c.field))).size]))
  const size = (c: Candidate) => count.get(c.field)!
  const { least, levels } = LIMITS.splitmap
  let best: Candidate[] = []
  for (const leaf of candidates) {
    if (leaf.kind !== "field" || size(leaf) < least) continue
    const path = [leaf]
    for (const c of candidates.filter((c) => c !== leaf && size(c) >= 2 && size(c) < size(leaf)).sort((a, b) => size(b) - size(a)))
      if (size(c) < size(path[0]) && nests(rows, path[0].field, c.field)) path.unshift(c)
    // Too many levels: the things, what is right above them, and the top.
    const kept = path.length > levels ? [path[0], ...path.slice(-(levels - 1))] : path
    const ranked = (p: Candidate[]) => p.at(-1)?.field === recipe.data.ranking.field
    if (kept.length > best.length || (kept.length === best.length && !ranked(best) && (ranked(kept) || size(leaf) > size(best.at(-1)!)))) best = kept
  }
  return best
}

/** Null without the split rows (another layout) or without enough things to tell apart. */
export function splitMap(data: ShowcaseData, recipe: Recipe): SplitMap | null {
  const { split: now, previousSplit: was } = data.rows
  if (!now || !was) return null
  const measure = recipe.data.measure.field
  const amount = (row: Row) => Math.max(0, Number(row[measure] ?? 0) || 0)
  const rows = [...now, ...was]
  const path = chain(rows, recipe)
  if (path.length === 0) return null
  const leafField = path.at(-1)!.field
  const values = (row: Row, c: Candidate) => text(row, c.field)

  const tally = (c: Candidate) => {
    const groups = new Map<string, { now: number; was: number }>()
    for (const [list, key] of [[now, "now"], [was, "was"]] as const)
      for (const row of list) {
        const id = values(row, c)
        const g = groups.get(id) ?? { now: 0, was: 0 }
        g[key] += amount(row)
        groups.set(id, g)
      }
    return [...groups].map(([id, g]) => ({ id, ...g })).filter((g) => g.now > 0 || g.was > 0).sort((a, b) => b.now - a.now || a.id.localeCompare(b.id))
  }
  const tallies = path.map(tally)
  // The top level gives the colors, when there are enough of them.
  const colors = path.length > 1 && tallies[0].length <= LIMITS.series ? tallies[0].map((g) => g.id) : []
  const rootOf = (c: Candidate) => (colors.length ? nests(rows, c.field, path[0].field) : null)
  const levels: SplitLevel[] = path.map((c, i) => {
    const map = i === 0 ? null : rootOf(c)
    return { id: c.id, kind: c.kind, groups: tallies[i].map((g) => ({ ...g, root: Math.max(0, colors.indexOf(map?.get(g.id) ?? g.id)) })) }
  })
  if (levels.length === 1) levels.unshift({ id: "whole", kind: "whole", groups: [{ id: "whole", now: sum(now.map(amount)), was: sum(was.map(amount)), root: 0 }] })
  const above = path.map((c) => (c.field === leafField ? null : nests(rows, leafField, c.field)))
  const offset = levels.length - path.length
  const leaves = levels.at(-1)!.groups.map((g) => ({
    id: g.id,
    group: levels.map((l, i) => (i < offset ? 0 : l.groups.findIndex((x) => x.id === (above[i - offset]?.get(g.id) ?? g.id)))),
  }))
  return { levels, leaves, roots: colors }
}

/** The groups a group is made of, one level below, as their indexes there. */
export const childrenOf = (map: SplitMap, level: number, group: number): number[] =>
  level + 1 < map.levels.length ? [...new Set(map.leaves.filter((l) => l.group[level] === group).map((l) => l.group[level + 1]))].sort((a, b) => a - b) : []

/**
 * The map as seen from inside one group: the levels below it hold only what the group is made
 * of. The things keep their places in the list; those outside have the group −1 there.
 */
export function splitInside(map: SplitMap, level: number, group: number): SplitMap {
  const inner = map.leaves.filter((l) => l.group[level] === group)
  const kept = map.levels.map((l, i) => l.groups.map((_, g) => g).filter((g) => i <= level || inner.some((leaf) => leaf.group[i] === g)))
  return {
    ...map,
    levels: map.levels.map((l, i) => ({ ...l, groups: kept[i].map((g) => l.groups[g]) })),
    leaves: map.leaves.map((leaf) => ({ ...leaf, group: leaf.group.map((g, i) => kept[i].indexOf(i > level && leaf.group[level] !== group ? -1 : g)) })),
  }
}
