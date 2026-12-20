import type { Bucket, ViewId } from "../data/model"
import { dayLabel, displayValue, hourLabel, moneyShort, weekdayLabel } from "../format"
import { layoutBars, layoutBubbles, layoutTreemap, type ChartLayout, type Formatters, type Rect } from "./layout"

export const bucketLabel: Record<ViewId, (b: Bucket) => string> = {
  day: (b) => dayLabel(b.id),
  hour: (b) => hourLabel(b.id),
  weekday: (b) => weekdayLabel(b.id),
  store: (b) => (b.meta?.country ? `${b.id} · ${displayValue(b.meta.country)}` : b.id),
  payment: (b) => displayValue(b.id),
}

/** The layout of one view, with its labels formatted for the active locale. */
export function layoutView(view: ViewId, buckets: Bucket[], plot: Rect): ChartLayout {
  // Store names on the chart stay short; the tooltip adds the country.
  const fmt: Formatters = { bucket: view === "store" ? (b) => b.id : bucketLabel[view], value: moneyShort }
  if (view === "store") return layoutTreemap(buckets, plot, fmt)
  if (view === "payment") return layoutBubbles(buckets, plot, fmt)
  return layoutBars(buckets, plot, fmt)
}

