import { LIMITS, periodUnit } from "../recipe.types.ts"
import { sum, type ShowcaseModel } from "./model.ts"
import { dateScene, fieldScenes, filterScene, type ParticleScene } from "./particles.ts"

// The mosaic layout's data: the period's total cut into columns along one field after another.
// A column's width is its share of the total, the height of a color its share of the column,
// so a color's area is its amount, in every scene. The recipe adds nothing: the cuts are its
// filter, its field views with a few values, and the weekdays (or the weeks, months or quarters).

export type MosaicScene = ParticleScene

/**
 * How much a cut tells: the largest difference between a series' share in a column and its
 * share of the total, over the columns that hold at least 3% of the total.
 */
export function mosaicContrast(scene: MosaicScene): number {
  const series = scene.buckets[0]?.values.length ?? 0
  const total = sum(scene.buckets.flatMap((b) => b.values))
  if (total <= 0) return 0
  let most = 0
  for (let s = 0; s < series; s++) {
    const overall = sum(scene.buckets.map((b) => b.values[s])) / total
    for (const b of scene.buckets) {
      const all = sum(b.values)
      if (all >= total * 0.03) most = Math.max(most, Math.abs(b.values[s] / all - overall))
    }
  }
  return most
}

/** The cuts of this data. Two are needed for a mosaic that can be cut again (check:showcase). */
export function mosaicScenes(model: ShowcaseModel): MosaicScene[] {
  const { recipe } = model
  const first = filterScene(model)
  const unit = periodUnit(recipe)
  // Weekdays only in whole weeks: elsewhere some come once more than others and look wider.
  const last = unit !== "day" || recipe.data.periodDays! % 7 === 0 ? [dateScene(model, unit === "day" ? "weekday" : unit)] : []
  return [...first, ...fieldScenes(model, LIMITS.mosaic.scenes - first.length - last.length, LIMITS.mosaic.columns), ...last]
}
