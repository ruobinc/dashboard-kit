import { LIMITS } from "../recipe.types.ts"
import type { ShowcaseData } from "./queries.ts"
import type { Recipe } from "../recipe.types.ts"
import { splitMap, type SplitMap } from "./splitMap.ts"

// The droplets layout's data: the split map's nested groups, held as sets of things. Any drops can
// run together, also those that no field puts in one group, and their sum is always the sum of things.

export type Drops = {
  map: SplitMap
  /** What each thing (leaf) amounts to now and in the period before. */
  now: number[]
  was: number[]
  /** Per thing: its color, an index in `map.roots`. */
  root: number[]
  total: number
  /** Every thing that has something now. */
  all: number[]
  /** What the drops can stand for: a level of the map, each group as a set of things. The easiest to take in first. */
  scenes: { level: number; sets: number[][] }[]
}

/** Null without the split rows (another layout), or without enough things to tell apart. */
export function dropletsData(data: ShowcaseData, recipe: Recipe): Drops | null {
  const map = splitMap(data, recipe)
  if (!map) return null
  const last = map.levels.at(-1)!
  const now = last.groups.map((g) => g.now)
  const all = map.leaves.flatMap((_, i) => (now[i] > 0 ? [i] : []))
  const { least, good } = LIMITS.droplets
  if (all.length < least) return null
  const scenes = map.levels
    .map((l, level) => ({ level, sets: l.groups.map((_, g) => all.filter((i) => map.leaves[i].group[level] === g)).filter((set) => set.length > 0) }))
    .filter((s) => s.sets.length > 2)
    .sort((a, b) => Math.abs(a.sets.length - good) - Math.abs(b.sets.length - good))
  return { map, now, was: last.groups.map((g) => g.was), root: last.groups.map((g) => g.root), total: now.reduce((a, b) => a + b, 0), all, scenes }
}

export const amountOf = (values: readonly number[], set: readonly number[]) => set.reduce((s, i) => s + values[i], 0)

/** The groups a set is made of, as few and as high up as possible. */
export function partsOf(drops: Drops, set: readonly number[]): { level: number; group: number; things: number[] }[] {
  const left = new Set(set)
  const out: { level: number; group: number; things: number[] }[] = []
  drops.map.levels.forEach((l, level) => {
    const members = new Map<number, number[]>()
    drops.map.leaves.forEach((leaf, i) => {
      if (drops.now[i] > 0) members.set(leaf.group[level], [...(members.get(leaf.group[level]) ?? []), i])
    })
    l.groups.forEach((_, group) => {
      const things = members.get(group) ?? []
      if (things.length === 0 || !things.every((i) => left.has(i))) return
      out.push({ level, group, things })
      things.forEach((i) => left.delete(i))
    })
  })
  return out.sort((a, b) => amountOf(drops.now, b.things) - amountOf(drops.now, a.things))
}

/** What a set falls into when it is cut: the highest level that tells its things apart. */
export function cutInto(drops: Drops, set: readonly number[]): number[][] {
  const parts = partsOf(drops, set)
  // What was put together by hand comes apart again.
  if (parts.length > 1) return parts.map((p) => p.things)
  for (let level = parts[0].level + 1; level < drops.map.levels.length; level++) {
    const groups = new Map<number, number[]>()
    for (const i of set) {
      const g = drops.map.leaves[i].group[level]
      groups.set(g, [...(groups.get(g) ?? []), i])
    }
    if (groups.size > 1) return [...groups.values()]
  }
  return [[...set]]
}
