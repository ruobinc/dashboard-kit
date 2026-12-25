import { LIMITS, periodUnit, type BucketBy, type PeriodUnit, type ViewSpec } from "../recipe.types.ts"
import { OTHER, sum, type Bucket, type Filter, type ShowcaseModel } from "./model.ts"

// The particles layout's data (review/plan-layouts, section 2C): the period's total as dots
// of one fixed amount, and the scenes that regroup them. The recipe adds nothing: the scenes
// come from its series, filter, views and period. A dot has one series and keeps it in every
// scene, so a color's number of dots never changes; only the groups do.

/** What a scene groups the dots by. */
export type SceneKind = "whole" | "filter" | "series" | "field" | "date"
export type ParticleScene = { id: string; kind: SceneKind; view: ViewSpec; buckets: Bucket[] }

const { groups: MAX_GROUPS, scenes: MAX_SCENES } = LIMITS.particles
/** A group under this share of the total would get a dot or two at most: it joins Other. */
const MIN_SHARE = 1 / 300
/** A field whose Other would hold more than this says little; it gets no scene. */
const MAX_OTHER = 0.5

const add = (a: Bucket, b: Bucket): Bucket => ({ id: OTHER, values: a.values.map((v, i) => v + b.values[i]) })

/** Folds groups too small to count into Other (last). One small group alone stays: Other would hide only its name. */
export function foldTiny(buckets: Bucket[]): Bucket[] {
  const total = sum(buckets.flatMap((b) => b.values))
  const tiny = buckets.filter((b) => b.id === OTHER || sum(b.values) < total * MIN_SHARE)
  if (tiny.length < 2) return buckets
  return [...buckets.filter((b) => !tiny.includes(b)), tiny.reduce(add)]
}

const everything = (model: ShowcaseModel): Filter => ({ value: null, series: new Set(model.series) })
const amounts = (b: Bucket): Bucket => ({ id: b.id, values: b.values.map((x) => Math.max(0, x)) })
const spec = (by: BucketBy, id = "particles"): ViewSpec => ({ id, form: "waffle", by })

/** The scene that groups by the filter's values; none without a filter. */
export function filterScene(model: ShowcaseModel): ParticleScene[] {
  const field = model.recipe.data.filter
  if (field === undefined || model.filterValues.length < 2) return []
  const buckets = model.filterValues.map((value) => ({ id: value, values: model.seriesItems({ value, series: new Set(model.series) }).map((s) => Math.max(0, s.value)) }))
  return [{ id: "filter", kind: "filter", view: spec({ field }), buckets }]
}

/** Up to `count` scenes that group by a field of the recipe's views, each with at most `groups` groups (then Other). */
export function fieldScenes(model: ShowcaseModel, count: number, groups: number = MAX_GROUPS): ParticleScene[] {
  const { recipe } = model
  const scenes: ParticleScene[] = []
  const seen = new Set<string>()
  // The ranked things first: people ask who leads, and there may be only one place.
  const ranked = (v: ViewSpec) => "field" in v.by && v.by.field === recipe.data.ranking.field
  for (const v of [...recipe.views.filter(ranked), ...recipe.views.filter((v) => !ranked(v))]) {
    if (scenes.length >= count) break
    // Ordered fields (hours, steps) are not groups of a whole.
    if (!("field" in v.by) || v.by.order === "number" || v.by.field === recipe.data.series || seen.has(v.by.field)) continue
    seen.add(v.by.field)
    const view: ViewSpec = { ...spec(v.by.order === "name" ? { field: v.by.field, order: "name" } : { field: v.by.field }, v.id), detail: v.detail }
    const buckets = foldTiny(model.buckets({ ...view, form: "treemap" }, everything(model), groups).map(amounts))
    const total = sum(buckets.flatMap((b) => b.values))
    const other = buckets.find((b) => b.id === OTHER)
    if (buckets.length < 2 || buckets.length > groups || (other && sum(other.values) > total * MAX_OTHER)) continue
    scenes.push({ id: v.id, kind: "field", view, buckets })
  }
  return scenes
}

/** The scene of the period's steps or weekdays, in order. */
export function dateScene(model: ShowcaseModel, date: PeriodUnit | "weekday"): ParticleScene {
  const view: ViewSpec = { id: "particles", form: "bars", by: { date } }
  return { id: "date", kind: "date", view, buckets: model.buckets(view, everything(model)).map(amounts) }
}

/** The scenes of this data: the whole, the filter, the series, up to two field views, the steps of the period. */
export function particleScenes(model: ShowcaseModel): ParticleScene[] {
  const { recipe, series } = model
  const totals = model.seriesItems(everything(model)).map((s) => Math.max(0, s.value))
  const first: ParticleScene[] = [
    { id: "whole", kind: "whole", view: spec({ field: recipe.data.series }), buckets: [{ id: "whole", values: totals }] },
    ...filterScene(model),
    { id: "series", kind: "series", view: spec({ field: recipe.data.series }), buckets: series.map((id, i) => ({ id, values: totals.map((v, j) => (i === j ? v : 0)) })) },
  ]
  // The last place is the dates'.
  return [...first, ...fieldScenes(model, MAX_SCENES - 1 - first.length), dateScene(model, periodUnit(recipe))]
}

/** The amount of one dot: the smallest 1, 2 or 5 × 10ⁿ (at least 1) that makes at most `max` dots. */
export function dotAmount(total: number, max: number = LIMITS.particles.dots): number {
  let step = 1
  for (;;) {
    for (const m of [1, 2, 5]) if (total / (step * m) <= max) return step * m
    step *= 10
  }
}

/** Whole numbers that add up to `n` (largest remainder), in proportion to `parts`. */
export function wholeParts(parts: number[], n: number): number[] {
  const total = sum(parts)
  if (!(total > 0)) return parts.map(() => 0)
  const exact = parts.map((p) => (p / total) * n)
  const out = exact.map((v) => Math.floor(v + 1e-9))
  const order = exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  const left = n - sum(out)
  for (let i = 0; i < left; i++) out[order[i % order.length][1]]++
  return out
}

/**
 * Splits each series' dots over a scene's groups: result[group][series]. Every column adds up
 * to `counts` (a color never gains or loses a dot) and every row to the group's own rounded
 * total. Cells start at their floor; the dots left over are placed along paths that respect
 * both sums (a small flow problem), so a group is never more than one dot off its share.
 */
export function splitDots(buckets: Bucket[], counts: number[]): number[][] {
  const seriesTotals = counts.map((_, s) => sum(buckets.map((b) => b.values[s])))
  const exact = buckets.map((b) => counts.map((n, s) => (seriesTotals[s] > 0 ? (b.values[s] / seriesTotals[s]) * n : 0)))
  const cells = exact.map((row) => row.map((v) => Math.floor(v + 1e-9)))
  const up = exact.map((row) => row.map(() => false))
  const rows = wholeParts(exact.map(sum), sum(counts))
  const needRow = rows.map((r, g) => r - sum(cells[g]))
  const needCol = counts.map((n, s) => (seriesTotals[s] > 0 ? n : 0) - sum(cells.map((row) => row[s])))
  const canRise = (g: number, s: number) => !up[g][s] && exact[g][s] > cells[g][s] + 1e-9
  // One extra dot of series s: find a group that still needs one, moving earlier extras if needed.
  const place = (s: number, visited: Set<number>): boolean => {
    const order = buckets.map((_, g) => g).sort((a, b) => exact[b][s] - cells[b][s] - (exact[a][s] - cells[a][s]))
    for (const g of order) {
      if (visited.has(g) || !canRise(g, s)) continue
      visited.add(g)
      if (needRow[g] > 0) {
        needRow[g]--
        up[g][s] = true
        return true
      }
      for (let t = 0; t < counts.length; t++) {
        if (t === s || !up[g][t]) continue
        up[g][t] = false
        if (place(t, visited)) {
          up[g][s] = true
          return true
        }
        up[g][t] = true
      }
    }
    return false
  }
  for (let s = 0; s < counts.length; s++)
    while (needCol[s] > 0) {
      // Without an exact answer the color's count wins: the dot goes to the series' largest group.
      if (!place(s, new Set())) {
        const g = exact.reduce((best, row, i) => (row[s] > exact[best][s] ? i : best), 0)
        cells[g][s]++
      }
      needCol[s]--
    }
  return cells.map((row, g) => row.map((v, s) => v + (up[g][s] ? 1 : 0)))
}
