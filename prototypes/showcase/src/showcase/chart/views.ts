import type { Bucket } from "../data/model"
import { bucketName, measure } from "../format"
import type { ViewSpec } from "../recipe.types"
import { layoutBars, layoutBubbles, layoutTreemap, type ChartLayout, type Formatters, type Rect } from "./layout"

/** The layout of one view, with its labels formatted for the active locale. */
export function layoutView(view: ViewSpec, buckets: Bucket[], plot: Rect): ChartLayout {
  const fmt: Formatters = { bucket: (b) => bucketName(view, b), value: measure.axis }
  if (view.form === "treemap") return layoutTreemap(buckets, plot, fmt)
  if (view.form === "bubbles") return layoutBubbles(buckets, plot, fmt)
  return layoutBars(buckets, plot, fmt)
}
