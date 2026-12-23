import { LIMITS, periodUnit } from "../recipe.types.ts"
import { balloonsData } from "./balloons.ts"
import { sum, type ShowcaseModel } from "./model.ts"
import type { SplitLevel } from "./splitMap.ts"

// The water layout's data: every day (or month) of the period, or every thing of a field, as a peak as high as
// its value. The viewer moves the water; what stays above it is counted. The recipe adds nothing.

export type Peak = { /** A day ("2026-12-01"), a month ("2026-12") or a thing's name. */ id: string; value: number; /** Index in `colors`. */ color: number }
export type WaterScene = {
  id: string
  kind: "day" | "month" | SplitLevel["kind"]
  /** Days and months in order; things by color, then largest first. */
  peaks: Peak[]
  /** What the colors stand for; for days "weekday" and "weekend". Empty when they stand for nothing. */
  colors: string[]
  mean: number
}
export type Water = { total: number; scenes: WaterScene[] }

/** The peaks above a level, highest first. */
export const above = (scene: Pick<WaterScene, "peaks">, level: number): number[] =>
  scene.peaks
    .map((_, i) => i)
    .filter((i) => scene.peaks[i].value > level)
    .sort((a, b) => scene.peaks[b].value - scene.peaks[a].value || a - b)

const isWeekend = (day: string) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay())

/** Null without the split rows (another layout) or when nothing has enough peaks. */
export function waterData(model: ShowcaseModel): Water | null {
  const all = balloonsData(model, Infinity)
  if (!all) return null
  const { least, peaks: most, scenes: count } = LIMITS.water
  const unit = periodUnit(model.recipe)
  const steps = model.buckets({ id: "water", form: "bars", by: { date: unit } }, { value: null, series: new Set(model.series) })
  const mean = (peaks: readonly Peak[]) => sum(peaks.map((p) => p.value)) / peaks.length
  const scenes: WaterScene[] = []
  if (steps.length >= LIMITS.water.steps) {
    // A day without a row (closed on Sundays) does not pull the average down.
    const open = new Set(model.data.rows.base.map((row) => String(row[model.recipe.data.date]).slice(0, unit === "day" ? 10 : 7))).size
    const peaks = steps.map((b) => ({ id: b.id, value: sum(b.values), color: unit === "day" && isWeekend(b.id) ? 1 : 0 }))
    scenes.push({ id: unit, kind: unit, peaks, colors: unit === "day" ? ["weekday", "weekend"] : [], mean: sum(peaks.map((p) => p.value)) / open })
  }
  for (const s of [...all.scenes].sort((a, b) => b.things.length - a.things.length)) {
    if (s.things.length < least || s.things.length > most) continue
    const peaks = s.things.map((o) => ({ id: o.id, value: o.now, color: o.color })).sort((a, b) => (s.colors.length ? a.color - b.color : 0) || b.value - a.value)
    scenes.push({ id: s.id, kind: s.kind, peaks, colors: s.colors, mean: mean(peaks) })
  }
  return scenes.length > 0 ? { total: all.total, scenes: scenes.slice(0, count) } : null
}
