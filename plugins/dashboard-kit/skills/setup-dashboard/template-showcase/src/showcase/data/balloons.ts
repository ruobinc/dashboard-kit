import type { Row } from "../../lib/data/types.ts"
import { LIMITS } from "../recipe.types.ts"
import type { ShowcaseModel } from "./model.ts"
import { isMain, nests, splitFields, type SplitLevel } from "./splitMap.ts"

// The balloons layout's data: the things of one field by size, now and in the period before, so that
// "if this one were 20% larger" can be tried on them. The recipe adds nothing: the filter, the series
// and the view fields are the scenes.

export type Balloon = { id: string; now: number; was: number; /** Index in `colors`. */ color: number }
export type BalloonScene = {
  id: string
  kind: SplitLevel["kind"]
  /** Largest first. */
  things: Balloon[]
  /** What the colors stand for, when things have something above them; else empty. */
  colors: string[]
  /** The most any of the things has grown since the period before, 0.2 = 20%; null when none can be compared. */
  seen: number | null
}
export type Balloons = { total: number; scenes: BalloonScene[] }

/** A growth from next to nothing says little: things count from this part of the average up. */
const SMALL = 0.1

export type Outcome = {
  value: number
  /** Places, from 1. */
  before: number
  after: number
  /** The last one it went past, up or down; null when its place stays. */
  passed: number | null
  /** The next one above it now, and the growth from today's value that would pass it. */
  next: { thing: number; growth: number } | null
  /** The next one below it, and the change from today's value that would get below that one. */
  under: { thing: number; growth: number } | null
  /** Change of everything together. */
  all: number
}

/** What would be if one thing were larger by `growth` (or smaller) and all others stayed. */
export function outcome(things: readonly Pick<Balloon, "now">[], thing: number, growth: number, total: number): Outcome {
  const { now } = things[thing]
  const value = now * (1 + growth)
  const others = things.map((o, i) => ({ v: o.now, i })).filter((o) => o.i !== thing)
  const above = others.filter((o) => o.v > value || (o.v === value && o.i < thing))
  const lower = others.find((o) => !above.includes(o))
  const after = above.length + 1
  const before = thing + 1
  const next = above.at(-1)
  const passed = after < before ? others.filter((o) => o.i < thing && !above.includes(o))[0].i : after > before ? above.at(-1)!.i : null
  return { value, before, after, passed, next: next && now > 0 ? { thing: next.i, growth: next.v / now - 1 } : null, under: lower && now > 0 ? { thing: lower.i, growth: lower.v / now - 1 } : null, all: total > 0 ? (value - now) / total : 0 }
}

/** The thing that needs the least growth to pass the one above it, among the first `most`; null when none can. */
export function closest(things: readonly Pick<Balloon, "now">[], most: number): number | null {
  let best: number | null = null
  const need = (i: number) => things[i - 1].now / things[i].now
  for (let i = 1; i < Math.min(most, things.length); i++) if (things[i].now > 0 && things[i - 1].now > things[i].now && (best === null || need(i) < need(best))) best = i
  return best
}

/** Where less is better: the thing that needs the least cut to get below the one under it. */
export function closestUnder(things: readonly Pick<Balloon, "now">[], most: number): number | null {
  const above = closest(things, most)
  return above === null ? null : above - 1
}

/** Null without the split rows (another layout) or with too few things everywhere. `most`: how many scenes. */
export function balloonsData(model: ShowcaseModel, most: number = LIMITS.balloons.scenes): Balloons | null {
  const { recipe, data } = model
  const { split: now, previousSplit: was } = data.rows
  if (!now || !was) return null
  const amount = (row: Row) => Number(row[recipe.data.measure.field] ?? 0) || 0
  const total = now.reduce((s, r) => s + amount(r), 0)
  const { least, good } = LIMITS.balloons
  const above = recipe.data.filter
  const scenes = splitFields(recipe).flatMap(({ field, id, kind }): BalloonScene[] => {
    const sums = new Map<string, { now: number; was: number }>()
    for (const [rows, key] of [[now, "now"], [was, "was"]] as const)
      for (const row of rows) {
        const name = String(row[field] ?? "")
        const s = sums.get(name) ?? { now: 0, was: 0 }
        s[key] += amount(row)
        sums.set(name, s)
      }
    const list = [...sums].filter(([, s]) => s.now > 0).sort((a, b) => b[1].now - a[1].now || a[0].localeCompare(b[0]))
    if (list.length < least) return []
    const roots = above !== undefined && above !== field ? nests([...now, ...was], field, above) : null
    const colors = roots ? [...new Set(list.map(([name]) => roots.get(name)!))] : []
    const many = colors.length > LIMITS.series || colors.length < 2
    const things = list.map(([name, s], i) => ({ id: name, ...s, color: many ? (kind === "series" && list.length <= LIMITS.series ? i : 0) : colors.indexOf(roots!.get(name)!) }))
    const grown = things.filter((o) => o.was > (SMALL * total) / things.length).map((o) => o.now / o.was - 1)
    return [{ id, kind, things, colors: many ? [] : colors, seen: grown.length ? Math.max(0, ...grown) : null }]
  })
  // The ranked field opens the screen when all of it can be taken in; else the scene with a good number of things.
  scenes.sort((a, b) => Number(isMain(recipe, b.id, b.things.length)) - Number(isMain(recipe, a.id, a.things.length)) || Math.abs(a.things.length - good) - Math.abs(b.things.length - good))
  return scenes.length > 0 ? { total, scenes: scenes.slice(0, most) } : null
}
