import type { PeriodUnit, ViewSpec } from "../recipe.types.ts"
import { NET, OTHER, sum, type Bucket } from "./model.ts"

// The deck's one statement per scene. Which figure a view leads with is fixed here by its
// form, never written by a recipe: the text is a template (i18n showcaseKit.deck…) filled
// with a name and numbers from the view's own buckets, so it is always true to the chart.

export type SceneFact =
  /** The first scene: the total and its change. */
  | { kind: "total"; now: number; was: number }
  /** The largest weekday, step of the period or thing: its amount and share, and how many there are. */
  | { kind: "top"; of: "weekday" | PeriodUnit | "thing"; id: string; value: number; share: number; count: number }
  /** A beeswarm shows the spread: the middle thing's amount, and the smallest and largest. */
  | { kind: "middle"; value: number; low: number; high: number; count: number }
  /** A dumbbell: the thing whose amount moved most, up or down. */
  | { kind: "mover"; id: string; now: number; was: number }
  /** A dumbbell without a named thing: the change of the total. */
  | { kind: "change"; now: number; was: number }
  /** A bridge: the net change, and the step that moved it most. */
  | { kind: "net"; net: number; id: string | null; step: number }

/** The rows a low screen shows, when the others are left out: how many of how many, and their share. */
export type DeckRest = { count: number; all: number; share: number }

const total = (b: Bucket) => sum(b.values)
const before = (b: Bucket) => sum(b.previous ?? [])

/**
 * A dumbbell's rows with the thing that moved most among them. When it is folded into Other, it takes the
 * smallest named row's place and that one joins Other, so the statement is true and its row is there.
 */
export function keepMover(shown: Bucket[], all: Bucket[]): Bucket[] {
  const step = (b: Bucket) => Math.abs(total(b) - before(b))
  const other = shown.find((b) => b.id === OTHER)
  const known = all.filter((b) => b.id !== OTHER && before(b) > 0)
  if (!other || known.length === 0) return shown
  const mover = known.reduce((best, b) => (step(b) > step(best) ? b : best))
  const named = shown.filter((b) => b.id !== OTHER)
  if (named.some((b) => b.id === mover.id)) return shown
  const out = named[named.length - 1]
  const swap = (key: "values" | "previous") => (other[key] ?? []).map((v, i) => v + (out[key]?.[i] ?? 0) - (mover[key]?.[i] ?? 0))
  return [...named.slice(0, -1), mover, { ...other, values: swap("values"), previous: swap("previous") }]
}

/** Null when the view has nothing to say (no rows under the filter). */
export function sceneFact(view: ViewSpec, first: boolean, buckets: Bucket[], totals: { now: number; was: number }): SceneFact | null {
  if (first) return { kind: "total", ...totals }
  if (view.form === "dumbbell") {
    const pairs = buckets.filter((b) => b.id !== OTHER && before(b) > 0).map((b) => ({ id: b.id, now: total(b), was: before(b) }))
    if (pairs.length === 0) return { kind: "change", ...totals }
    return { kind: "mover", ...pairs.reduce((best, p) => (Math.abs(p.now - p.was) > Math.abs(best.now - best.was) ? p : best)) }
  }
  if (view.form === "bridge") {
    const steps = buckets.filter((b) => b.id !== NET && b.id !== OTHER).map((b) => ({ id: b.id, step: total(b) - before(b) }))
    const most = steps.reduce<{ id: string; step: number } | null>((best, s) => (Math.abs(s.step) > Math.abs(best?.step ?? 0) ? s : best), null)
    return { kind: "net", net: totals.now - totals.was, id: most?.id ?? null, step: most?.step ?? 0 }
  }
  // Other is many small things together: it is never the largest one.
  const named = buckets.filter((b) => b.id !== OTHER && total(b) > 0)
  if (named.length === 0) return null
  if (view.form === "beeswarm") {
    const sorted = named.map(total).sort((a, b) => a - b)
    const m = sorted.length >> 1
    return { kind: "middle", value: sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2, low: sorted[0], high: sorted[sorted.length - 1], count: sorted.length }
  }
  const top = named.reduce((best, b) => (total(b) > total(best) ? b : best))
  const all = sum(buckets.map(total))
  return { kind: "top", of: "date" in view.by ? view.by.date : "thing", id: top.id, value: total(top), share: total(top) / all, count: named.length }
}

/**
 * Whether two views cut the same things the same way (bars and a calendar of the same days, a
 * treemap and a beeswarm of the same stores): only then may a mark travel to its namesake.
 */
export function sameThings(a: ViewSpec, b: ViewSpec): boolean {
  if ("date" in a.by || "date" in b.by) return "date" in a.by && "date" in b.by && a.by.date === b.by.date
  return a.by.field === b.by.field
}
