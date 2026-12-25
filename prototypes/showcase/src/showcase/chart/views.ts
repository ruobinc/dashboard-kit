import { formatNumber, formatPercent, t } from "@/i18n"

import type { Bucket } from "../data/model"
import { bucketName, measure, seriesName, weekdayLabel } from "../format"
import { recipe } from "../recipe"
import type { ChartForm, ViewSpec } from "../recipe.types"
import {
  toIndex,
  toShares,
  layoutBars,
  layoutBeeswarm,
  layoutBridge,
  layoutBubbles,
  layoutCalendar,
  layoutDumbbell,
  layoutRace,
  layoutTreemap,
  layoutWaffle,
  textWidth,
  type ChartLayout,
  type Formatters,
  type Rect,
} from "./layout"

/**
 * How the chart shows values: the amounts, or each part's share of its whole (stop H, bars
 * and the dumbbell), or each thing against its own same point last period = 100 (stop J, the
 * timeline's race).
 */
export type Scale = "amount" | "share" | "index"

/**
 * The forms that can show shares: stacked bars become 100% bars (each bar's mix), and the
 * dumbbell compares each category's share of the total in the two periods (the mix shift).
 * Shares are fixed arithmetic on the summed measure, never written by the recipe.
 */
export const SHARE_FORMS: readonly ChartForm[] = ["bars", "dumbbell"]
export const canShare = (view: ViewSpec) => SHARE_FORMS.includes(view.form)

/** A share axis label: whole percents, one decimal only when the step needs it. */
const shareAxis = (v: number) => formatPercent(v, { maximumFractionDigits: Math.abs(v * 100 - Math.round(v * 100)) > 1e-6 ? 1 : 0 })

/** How far each form runs toward the screen's edges on the deck: bars all the way; names and pins stay on screen. */
function bleedRect(form: ChartForm, plot: Rect): Rect {
  const phone = plot.width < 900
  const side = form === "bars" ? 0 : phone ? 12 : form === "treemap" || form === "dumbbell" || form === "bridge" ? 24 : 64
  return { ...plot, x: plot.x + side, width: Math.max(0, plot.width - 2 * side) }
}

/** The layout of one view, with its labels formatted for the active locale. */
export function layoutView(
  view: ViewSpec,
  buckets: Bucket[],
  plot: Rect,
  series: readonly string[] = [],
  scale: Scale = "amount",
  /** The timeline's race: its fixed axis end, each row's rank and goal to date. */
  race: Pick<Formatters, "raceMax" | "rank" | "goal"> = {},
  /** The deck: the chart runs edge to edge. */
  bleed = false
): ChartLayout {
  if (bleed) plot = bleedRect(view.form, plot)
  const shares = scale === "share" && canShare(view)
  const index = scale === "index" && view.form === "race"
  if (shares) buckets = toShares(view.form, buckets)
  // An index race fits its axis to each step and has no goal marks (a goal is an amount).
  if (index) {
    buckets = toIndex(buckets)
    race = { rank: race.rank }
  }
  const fmt: Formatters = {
    bucket: (b) => bucketName(view, b),
    ...("date" in view.by && view.by.date === "quarter" ? { nameWidth: Math.max(0, ...buckets.map((b) => textWidth(bucketName(view, b)))) + 8 } : {}),
    value: shares ? shareAxis : index ? (v) => formatNumber(v, { maximumFractionDigits: 0 }) : measure.axis,
    series: (i) => seriesName(series[i] ?? ""),
    weekday: (day) => weekdayLabel(String(day)),
    unit: (v) => t.showcase.waffleUnit.replace("{value}", measure.figure(v)),
    dumbbellKey: t.showcase.dumbbellKey,
    bridgeKey: t.showcaseKit.bridgeKey,
    unusualKey: t.showcaseKit.unusualKey,
    raceKey: index ? t.showcaseKit.raceKeyIndex : t.showcaseKit.raceKey,
    good: recipe.data.measure.good ?? "up",
    bleed,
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
    case "bridge":
      return layoutBridge(buckets, plot, fmt)
    case "race":
      return layoutRace(buckets, plot, { ...fmt, ...race })
    default:
      return layoutBars(buckets, plot, fmt)
  }
}
