import { t } from "@/i18n"

import type { Bucket } from "../data/model"
import { bucketName, measure, seriesName, weekdayLabel } from "../format"
import { recipe } from "../recipe"
import type { ViewSpec } from "../recipe.types"
import {
  layoutBars,
  layoutBeeswarm,
  layoutBubbles,
  layoutCalendar,
  layoutDumbbell,
  layoutTreemap,
  layoutWaffle,
  type ChartLayout,
  type Formatters,
  type Rect,
} from "./layout"

/** The layout of one view, with its labels formatted for the active locale. */
export function layoutView(view: ViewSpec, buckets: Bucket[], plot: Rect, series: readonly string[] = []): ChartLayout {
  const fmt: Formatters = {
    bucket: (b) => bucketName(view, b),
    value: measure.axis,
    series: (i) => seriesName(series[i] ?? ""),
    weekday: (day) => weekdayLabel(String(day)),
    unit: (v) => t.showcase.waffleUnit.replace("{value}", measure.figure(v)),
    dumbbellKey: t.showcase.dumbbellKey,
    good: recipe.data.measure.good ?? "up",
  }
  switch (view.form) {
    case "treemap":
      return layoutTreemap(buckets, plot, fmt)
    case "bubbles":
      return layoutBubbles(buckets, plot, fmt)
    case "calendar":
      return layoutCalendar(buckets, plot, fmt)
    case "waffle":
      return layoutWaffle(buckets, plot, fmt)
    case "beeswarm":
      return layoutBeeswarm(buckets, plot, fmt)
    case "dumbbell":
      return layoutDumbbell(buckets, plot, fmt)
    default:
      return layoutBars(buckets, plot, fmt)
  }
}
