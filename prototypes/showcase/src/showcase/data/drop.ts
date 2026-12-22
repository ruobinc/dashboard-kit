import { LIMITS } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { thingsOf, type Thing } from "./things.ts"

// The drop layout's data: every thing (a store, an agent) as one ball, and the ways to sort the
// balls into bins (things.ts). The recipe adds nothing: a field sorts the things when each of them has one
// value of it. Two more ways need only the measure: how much a thing grew against the
// total, and which series it has more of than the others do.

export type Ball = Pick<Thing, "id" | "now" | "was" | "root">
export type Growth = "ahead" | "behind" | "against" | "new"
export type DropBin = { id: string; now: number; was: number; balls: number[] }
export type DropScene = {
  id: string
  /** "growth": the bins' ids are Growth; "feature": they are series; else values of a field. */
  kind: "whole" | "filter" | "field" | "growth" | "feature"
  bins: DropBin[]
}
export type Drop = { balls: Ball[]; scenes: DropScene[]; /** The names behind the colors. */ roots: string[]; /** What the colors are: the groups of a field, or the feature. */ colors: "field" | "feature"; /** The total rose: "ahead" grew more than it, "behind" less, "against" fell. When it fell, "ahead" rose, "behind" fell less, "against" fell more. */ rose: boolean; /** Things with nothing now (things.ts). */ gone: number }

/** Null without its rows (another layout) or with too few things. `most`: bins that fit side by side; the smallest share one, Other. */
export function dropData(model: ShowcaseModel, most: number = LIMITS.drop.bins): Drop | null {
  const things = thingsOf(model, LIMITS.drop)
  if (!things) return null
  const { list, sorting, feature, total, before } = things
  const rose = total >= before
  const rate = before > 0 ? total / before : 1
  const growthOf = (x: { now: number; was: number }): Growth => {
    if (x.was <= 0) return "new"
    const r = x.now / x.was
    if (rose) return r > rate ? "ahead" : r >= 1 ? "behind" : "against"
    return r >= 1 ? "ahead" : r >= rate ? "behind" : "against"
  }
  /** Bins by a key per ball: `order` as given, else the largest first; past `most`, the smallest share OTHER. */
  const bins = (keys: string[], order?: string[]): DropBin[] => {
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
    while (own.length + (rest.length ? 1 : 0) > most) rest.push(own.pop()!)
    if (!rest.length) return own
    return [...own, { id: OTHER, now: sum(rest.map((b) => b.now)), was: sum(rest.map((b) => b.was)), balls: rest.flatMap((b) => b.balls).sort((a, b) => a - b) }]
  }

  const scenes: DropScene[] = sorting
    .map((s) => ({ id: s.id, kind: s.kind, bins: bins(s.keys, s.kind === "filter" ? model.recipe.data.filterOrder : undefined) }))
    // Too many values for the bins: a scene that is mostly Other says nothing.
    .filter((s) => s.bins.every((b) => b.id !== OTHER || b.now <= total / 2))
    .slice(0, LIMITS.drop.scenes - 1)
  const byGrowth = bins(list.map(growthOf), ["ahead", "behind", "against", "new"])
  if (byGrowth.length > 1) scenes.push({ id: "growth", kind: "growth", bins: byGrowth })
  if (scenes.length < LIMITS.drop.scenes && new Set(feature).size > 1) scenes.push({ id: "feature", kind: "feature", bins: bins(feature) })
  if (scenes.length < 2) scenes.unshift({ id: "whole", kind: "whole", bins: bins(list.map(() => "whole")) })
  return { balls: list, scenes, roots: things.roots, colors: things.colors, rose, gone: things.gone }
}
