import { LIMITS } from "../recipe.types.ts"
import { balloonsData, type Balloon, type BalloonScene } from "./balloons.ts"
import { sum, type ShowcaseModel } from "./model.ts"

// The balance layout's data: things that can be weighed against one another, any number on either pan. The
// recipe adds nothing: the scenes are the balloons' (the filter, the series and the view fields), the largest
// things of each.

export type BalanceScene = Pick<BalloonScene, "id" | "kind" | "things" | "colors"> & { /** How many things there are in all. */ of: number }
export type Balance = { total: number; scenes: BalanceScene[] }

/** Sums this close to one another, as a share of the larger one, count as even. */
export const EVEN = 0.004

/** Within this much of one another two sides are worth showing as a pair. */
export const CLOSE = 0.05

/** How much heavier the heavier side is: 0.25 = 25% more than the other; Infinity against nothing. */
export const heavier = (a: number, b: number) => (Math.min(a, b) > 0 ? Math.max(a, b) / Math.min(a, b) - 1 : a === b ? 0 : Infinity)

/**
 * The few of `from` that weigh as much as `target`: within one percent as few as possible, else the closest
 * there is. Tries every combination, so `from` holds 15 things at most.
 */
export function match(things: readonly Pick<Balloon, "now">[], target: number, from: readonly number[]): number[] {
  let best = 0
  let bestOff = Infinity
  let bestCount = Infinity
  const sums = new Float64Array(1 << from.length)
  const counts = new Uint8Array(1 << from.length)
  for (let set = 1; set < sums.length; set++) {
    const low = 31 - Math.clz32(set & -set)
    const rest = set & (set - 1)
    sums[set] = sums[rest] + things[from[low]].now
    counts[set] = counts[rest] + 1
    const off = Math.abs(sums[set] - target) / target
    const [near, bestNear] = [off <= 0.01, bestOff <= 0.01]
    if (near && bestNear ? counts[set] < bestCount || (counts[set] === bestCount && off < bestOff) : near || (!bestNear && off < bestOff)) [best, bestOff, bestCount] = [set, off, counts[set]]
  }
  return from.filter((_, i) => best & (1 << i))
}

export type Pans = { left: number[]; right: number[] }
/** One thing against those that weigh the same. */
export function weigh(things: readonly Pick<Balloon, "now">[], thing: number): Pans {
  return { left: [thing], right: match(things, things[thing].now, things.map((_, i) => i).filter((i) => i !== thing)) }
}

/** What the screen opens on: the largest thing that several others together come close to, else the two or three largest against such others. */
export function openingPans(things: readonly Pick<Balloon, "now">[]): Pans {
  const amount = (list: readonly number[]) => sum(list.map((i) => things[i].now))
  for (let i = 0; i < things.length - 2; i++) {
    const pans = weigh(things, i)
    if (pans.right.length > 1 && heavier(amount(pans.left), amount(pans.right)) < CLOSE) return pans
  }
  for (const left of [[0, 1], [0, 1, 2]]) {
    const right = match(things, amount(left), things.map((_, i) => i).filter((i) => !left.includes(i)))
    if (right.length > left.length && heavier(amount(left), amount(right)) < CLOSE) return { left, right }
  }
  return weigh(things, 0)
}

/** Null without the split rows (another layout) or with too few things everywhere. */
export function balanceData(model: ShowcaseModel): Balance | null {
  const all = balloonsData(model, Infinity)
  const { least, things: most, scenes: count } = LIMITS.balance
  const scenes = (all?.scenes ?? []).filter((s) => s.things.length >= least).map(({ id, kind, things, colors }) => ({ id, kind, colors, things: things.slice(0, most), of: things.length })).slice(0, count)
  return all && scenes.length > 0 ? { total: all.total, scenes } : null
}
