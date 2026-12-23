import { LIMITS } from "../recipe.types.ts"
import { magnetsData, type Property } from "./magnets.ts"
import type { ShowcaseModel } from "./model.ts"
import type { Thing } from "./things.ts"

// The dice layout's data: every thing has a place in a box whose sides are its properties (size, growth, the
// ratio KPIs, the shares of the large series: those of the magnets). One face shows two of them. The recipe adds nothing.

export type Side = Omit<Property, "values" | "pull"> & { values: number[]; low: number; high: number }
export type Pair = {
  /** How well the order in one matches the order in the other, −1 to 1. */
  match: number
  /** Whether that is more than chance would give so many things. */
  clear: boolean
  /** Whether it is as clear among the things of one color alone: groups that lie apart can make it up. */
  within: boolean
  /** How many things are in the upper half of the first side, and how many of them also in that of the second. */
  upper: number
  both: number
}
export type Dice = {
  things: Thing[]
  /** What the colors stand for; empty when they stand for no group of the things. */
  roots: string[]
  /** How many things there are; the others lack a property (nothing before). */
  of: number
  sides: Side[]
  pairs: Pair[][]
}

/** Places in the order, from 0 for the smallest; equal values share the middle of theirs. */
export function ranks(values: readonly number[]): number[] {
  const less = (v: number) => values.filter((o) => o < v).length
  const same = (v: number) => values.filter((o) => o === v).length
  return values.map((v) => less(v) + (same(v) - 1) / 2)
}
/** The correlation of the orders: one far-out thing does not decide it, as it would with the amounts. */
export function orderMatch(a: readonly number[], b: readonly number[]): number {
  const [x, y] = [ranks(a), ranks(b)]
  const middle = (a.length - 1) / 2
  const cross = (p: number[], q: number[]) => p.reduce((s, v, i) => s + (v - middle) * (q[i] - middle), 0)
  const all = Math.sqrt(cross(x, x) * cross(y, y))
  return all > 0 ? cross(x, y) / all : 0
}
/** The same with every group moved onto the others: what is left when their distance does not count. */
export function matchWithin(a: readonly number[], b: readonly number[], groups: readonly number[]): number {
  const level = (values: readonly number[]) => {
    const order = ranks(values)
    return order.map((v, i) => {
      const own = order.filter((_, k) => groups[k] === groups[i])
      return v - own.reduce((s, o) => s + o, 0) / own.length
    })
  }
  const [x, y] = [level(a), level(b)]
  const cross = (p: number[], q: number[]) => p.reduce((s, v, i) => s + v * q[i], 0)
  const all = Math.sqrt(cross(x, x) * cross(y, y))
  return all > 1e-9 ? cross(x, y) / all : 0
}
/** From here on the match is a strong one. */
export const STRONG = 0.6
/** Weaker than this says nothing, and among few things chance reaches further. */
export const clearFrom = (things: number) => Math.max(0.3, 2 / Math.sqrt(things))

/** Two shares of the same whole: when one is larger there is less left for the other. */
export const sameWhole = (a: Pick<Side, "kind">, b: Pick<Side, "kind">) => a.kind === "series" && b.kind === "series"

/** The side that goes best with a given one; two shares of the same whole only when there is nothing else. */
export function partner(dice: Dice, side: number, not: number | null = null): number {
  const score = (i: number) => Math.abs(dice.pairs[side][i].match) - (sameWhole(dice.sides[side], dice.sides[i]) ? 2 : 0)
  return dice.sides.map((_, i) => i).filter((i) => i !== side && i !== not).sort((a, b) => score(b) - score(a) || a - b)[0]
}

/** Null without its rows (another layout), with too few things, or too few properties to roll to. */
export function diceData(model: ShowcaseModel): Dice | null {
  const magnets = magnetsData(model)
  if (!magnets) return null
  const { list, properties, roots, colors } = magnets
  const full = list.map((_, i) => i).filter((i) => properties.every((p) => p.values[i] !== null))
  if (full.length < LIMITS.dice.least) return null
  const sides = properties
    .map(({ values, id, kind, key }): Side => {
      const own = full.map((i) => values[i]!)
      return { id, kind, key, values: own, low: Math.min(...own), high: Math.max(...own) }
    })
    .filter((s) => s.high > s.low)
    .slice(0, LIMITS.dice.sides)
  if (sides.length < 3) return null
  const halves = sides.map((s) => {
    const middle = (full.length - 1) / 2
    return ranks(s.values).map((r) => r > middle)
  })
  const groups = full.map((i) => (colors === "field" ? list[i].root : 0))
  const least = clearFrom(full.length)
  const pairs = sides.map((a, i) =>
    sides.map((b, j): Pair => {
      const match = orderMatch(a.values, b.values)
      return { match, clear: Math.abs(match) >= least, within: matchWithin(a.values, b.values, groups) * Math.sign(match) >= least, upper: halves[i].filter(Boolean).length, both: halves[i].filter((h, k) => h && halves[j][k]).length }
    })
  )
  const dice: Dice = { things: full.map((i) => list[i]), roots: colors === "field" ? roots : [], of: list.length, sides, pairs }
  // The size opens the screen when anything goes with it clearly: it is the number the screen is about. Else the
  // side with the clearest partner.
  const reach = (i: number) => {
    const j = partner(dice, i)
    return sameWhole(sides[i], sides[j]) ? 0 : Math.abs(pairs[i][j].match)
  }
  const order = sides.map((_, i) => i)
  const size = sides.findIndex((s) => s.kind === "size")
  const first = size >= 0 && reach(size) >= least ? size : [...order].sort((a, b) => reach(b) - reach(a) || a - b)[0]
  const next = [first, ...order.filter((i) => i !== first)]
  return { ...dice, sides: next.map((i) => sides[i]), pairs: next.map((i) => next.map((j) => pairs[i][j])) }
}
