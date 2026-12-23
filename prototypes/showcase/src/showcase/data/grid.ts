import type { Row } from "../../lib/data/types.ts"
import { LIMITS } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { nests, splitFields, type SplitLevel } from "./splitMap.ts"

// The data of the three layouts that set the changes of many things side by side, part by part (town, bead
// curtain, tablecloth): every thing of a field by every value of the series, now and in the period before. The
// recipe adds nothing: the filter and the view fields are the scenes. Is a change common to all, or the work of one?

type Sums = { now: number; was: number; change: number }
export type GridPart = Sums & { id: string; color: number }
export type GridThing = Sums & {
  id: string
  /** Its group in the filter; 0 without one. */
  root: number
  /** Its own amounts, in the order of the scene's parts. */
  cells: Sums[]
}
export type GridScene = {
  id: string
  kind: SplitLevel["kind"]
  /** Largest first. */
  things: GridThing[]
  /** How many things there are in all: with too many the largest are shown. */
  of: number
  /** The parts of the shown things together, what grew most first; Other last. */
  parts: GridPart[]
  /** The groups the things belong to; empty without any. */
  roots: string[]
}
export type Grid = Sums & {
  scenes: GridScene[]
  /**
   * How much each part grew over all things there are, the ones not shown included, as a share of what it was: what
   * "like all the others" means. A part that was not there before has none: all of it is a thing's own.
   */
  pace: Map<string, number>
}
export type GridLayout = "town" | "curtain" | "cloth"

const of = (now: number, was: number): Sums => {
  // Sums of decimals: what did not change must not show as a tiny change.
  const change = now - was
  return { now, was, change: Math.abs(change) > 1e-6 * Math.max(1, now, was) ? change : 0 }
}
const added = (list: readonly Sums[]) => of(sum(list.map((o) => o.now)), sum(list.map((o) => o.was)))

/** Null without the split rows (another layout), without a period before, or when no field has enough things. */
export function gridData(model: ShowcaseModel, layout: GridLayout): Grid | null {
  const { recipe, data } = model
  const { split: now, previousSplit: was } = data.rows
  if (!now || !was) return null
  const amount = (row: Row) => Number(row[recipe.data.measure.field] ?? 0) || 0
  const all = of(sum(now.map(amount)), sum(was.map(amount)))
  if (all.now <= 0 || all.was <= 0) return null
  const { least, things: most, scenes: count } = LIMITS[layout]
  const both = [...now, ...was]
  const partOf = (row: Row) => model.series[model.seriesIndex(row)] ?? OTHER
  const ids = [...new Set([...model.series, ...both.map(partOf)])]
  const colorOf = (id: string) => {
    const i = model.series.indexOf(id)
    return i >= 0 ? i : model.series.includes(OTHER) ? model.series.length - 1 : Math.min(model.series.length, LIMITS.series - 1)
  }
  const pace = new Map(
    ids.map((id) => {
      const [n, w] = [now, was].map((rows) => sum(rows.filter((r) => partOf(r) === id).map(amount)))
      return [id, w > 0 ? n / w - 1 : 0]
    })
  )
  const { filter } = recipe.data
  const scenes = splitFields(recipe).flatMap(({ field, id, kind }): GridScene[] => {
    if (kind === "series") return []
    const sums = new Map<string, { now: number; was: number }[]>()
    for (const [rows, period] of [[now, "now"], [was, "was"]] as const)
      for (const row of rows) {
        const thing = String(row[field] ?? "")
        if (!sums.has(thing)) sums.set(thing, ids.map(() => ({ now: 0, was: 0 })))
        sums.get(thing)![ids.indexOf(partOf(row))][period] += amount(row)
      }
    const above = filter !== undefined && kind !== "filter" ? nests(both, field, filter) : null
    const groups = [...new Set(above?.values() ?? [])].sort((a, b) => model.filterValues.indexOf(a) - model.filterValues.indexOf(b))
    const roots = groups.length > 1 && groups.length <= LIMITS.series ? groups : []
    const there = [...sums]
      .map(([name, cells]): GridThing => {
        const list = cells.map((c) => of(c.now, c.was))
        return { id: name, root: Math.max(0, roots.indexOf(above?.get(name) ?? "")), cells: list, ...added(list) }
      })
      .filter((o) => o.now > 0 || o.was > 0)
      .sort((a, b) => b.now - a.now || a.id.localeCompare(b.id))
    if (there.length < least) return []
    const shown = there.slice(0, most)
    const parts = ids
      .map((part, k): GridPart & { k: number } => ({ id: part, k, color: colorOf(part), ...added(shown.map((o) => o.cells[k])) }))
      .filter((p) => p.now > 0 || p.was > 0)
      .sort((a, b) => Number(a.id === OTHER) - Number(b.id === OTHER) || b.change - a.change || a.k - b.k)
    if (parts.length < 2 || shown.every((o) => o.cells.every((c) => c.change === 0))) return []
    return [{ id, kind, things: shown.map((o) => ({ ...o, cells: parts.map((p) => o.cells[p.k]) })), of: there.length, parts: parts.map(({ id: name, color, now: n, was: w, change }) => ({ id: name, color, now: n, was: w, change })), roots }]
  })
  const ranked = (s: GridScene) => splitFields(recipe).some((f) => f.id === s.id && f.field === recipe.data.ranking.field)
  // What the user asks about opens the screen when it is not cut; else the field with the most things that all fit.
  const whole = (s: GridScene) => Number(s.of === s.things.length)
  scenes.sort((a, b) => whole(b) - whole(a) || Number(ranked(b)) - Number(ranked(a)) || (whole(a) ? b.of - a.of : a.of - b.of))
  return scenes.length > 0 ? { ...all, pace, scenes: scenes.slice(0, count) } : null
}

/** How one part changed over many things: common to most of them, the work of one, or neither. */
export type Verdict = {
  /** 1 when the things together grew in it, -1 when they shrank, 0 when neither. */
  way: 1 | -1 | 0
  /** How many of them went that way, of how many. */
  count: number
  of: number
  /** The one that went furthest that way. */
  top: number
  says: "shared" | "one" | "mixed"
}
/** From this share of the things on, a change is common to them, unless what the others did takes half of it back. */
const SHARED = 0.75
/** Above this share of what went the same way it is the work of one; where most went that way, only above the second. */
const ONE = 0.4
const ALONE = 0.5
/** And that one is well ahead of the next: of two alike neither is named. */
const AHEAD = 1.5
export function verdict(things: readonly Pick<GridThing, "cells">[], part: number): Verdict {
  const changes = things.map((o) => o.cells[part].change)
  const total = sum(changes)
  const way = Math.abs(total) < 1e-9 ? 0 : total > 0 ? 1 : -1
  const same = changes.filter((v) => v * way > 0)
  const went = Math.abs(sum(same))
  const top = changes.reduce((best, v, i) => (v * way > changes[best] * way ? i : best), 0)
  const next = Math.max(0, ...changes.filter((_, i) => i !== top).map((v) => v * way))
  const shared = same.length >= things.length * SHARED && went - Math.abs(total) < went / 2
  const one = changes[top] * way > (shared ? ALONE : ONE) * went && changes[top] * way >= AHEAD * next
  const says = way === 0 ? "mixed" : one ? "one" : shared ? "shared" : "mixed"
  return { way, count: same.length, of: things.length, top, says }
}

/** The part to name: the one that moved most, a bundle only when there is nothing else. */
export function leading(parts: readonly { id: string; change: number }[]): number {
  const order = parts.map((_, i) => i).sort((a, b) => Number(parts[a].id === OTHER) - Number(parts[b].id === OTHER) || Math.abs(parts[b].change) - Math.abs(parts[a].change))
  return order[0]
}

/** What a thing's part would have changed by, had it grown like that part does everywhere, and what is its own. */
export function apart(grid: Grid, scene: GridScene, thing: number, part: number): { shared: number; own: number } {
  const { was, change } = scene.things[thing].cells[part]
  const shared = was * (grid.pace.get(scene.parts[part].id) ?? 0)
  return { shared, own: change - shared }
}
/** The cells that stand out most once what is common is gone, furthest first. */
export function standouts(grid: Grid, scene: GridScene, count: number): { thing: number; part: number; own: number }[] {
  return scene.things
    .flatMap((_, thing) => scene.parts.map((p, part) => ({ thing, part, bundle: p.id === OTHER, own: apart(grid, scene, thing, part).own })))
    .filter((o) => !o.bundle)
    .sort((a, b) => Math.abs(b.own) - Math.abs(a.own))
    .slice(0, count)
    .map(({ thing, part, own }) => ({ thing, part, own }))
}
