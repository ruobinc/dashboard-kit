import { formatDelta, formatPercent, t } from "@/i18n"

import { sum, type Bucket } from "../data/model"
import { measure, seriesName, withPeriod } from "../format"
import { SERIES_FILL } from "../looks"
import { recipe } from "../recipe"
import { textWidth, type Mark, type Rect } from "./layout"
import { placeTooltip, type Box } from "./tooltipPlace"

// The hover details of one mark, drawn in the chart's SVG so it needs no
// positioning outside the chart. Width is estimated from the text. They stay inside
// the plot safe area: the floating panels sit over the chart (tooltipPlace.ts).

const PAD = 12
const SLACK = 8
const LINE = 20

export function Tooltip({
  mark,
  bucket,
  bucketTitle,
  series,
  plot,
  shares,
  avoid,
}: {
  mark: Mark
  bucket: Bucket
  bucketTitle: string
  series: string
  /** The plot safe area: the details never leave it, so no panel covers them. */
  plot: Rect
  /** A dumbbell shown in shares: the same bucket in shares of each period's total (views.ts). */
  shares?: Bucket
  /** The pin of the selected thing: the details never cover it. */
  avoid?: Box | null
}) {
  const value = bucket.values[mark.product] ?? 0
  const total = sum(bucket.values)
  // A dumbbell dot stands for the bucket's total: now, with the change, and before.
  const was = sum(bucket.previous ?? [])
  // In shares, a dumbbell dot is the bucket's share of the period's total, and the change is in points.
  const nowShare = shares ? sum(shares.values) : 0
  const wasShare = shares ? sum(shares.previous ?? []) : 0
  const change =
    // No previous total: no change, in shares as in amounts.
    mark.tone && shares && was > 0
      ? formatDelta(nowShare - wasShare, { kind: "points", minimumFractionDigits: 1 })
      : mark.tone && was > 0
        ? formatDelta(total / was - 1, { minimumFractionDigits: 1 })
        : null
  const good = recipe.data.measure.good ?? "up"
  const changeTone = !change || change.direction === "flat" ? "fill-ink-muted" : change.direction === good ? "fill-positive" : "fill-negative"
  // A race row's shadow (timeline): the thing's total now, and at the same point of the last period.
  const previousText = mark.tone === "ghost" ? t.showcaseKit.racePrevious : withPeriod(t.showcase.tooltipPrevious)
  const share = mark.tone
    ? previousText.replace("{value}", shares ? formatPercent(wasShare) : measure.figure(was, Math.max(was, total)))
    : t.showcase.tooltipShare.replace("{share}", formatPercent(total ? value / total : 0)).replace("{total}", measure.figure(total))
  const head = mark.tone
    ? shares
      ? formatPercent(nowShare)
      : measure.figure(total, Math.max(was, total))
    : `${seriesName(series)}  ${measure.figure(value, total)}`
  const changeText = change ? `  ${change.text}` : ""
  // The shared estimate (layout.ts), with room for medium weight and mixed scripts.
  const width = Math.ceil(
    SLACK + Math.max(textWidth(bucketTitle, 12), textWidth(head, 14) + textWidth(changeText, 12) + 16, textWidth(share, 12)) + PAD * 2,
  )
  const height = PAD * 2 + LINE * 3 - 4
  const { x, y } = placeTooltip(mark, { width, height }, plot, avoid)

  return (
    <g pointerEvents="none" role="presentation">
      <rect x={x} y={y} width={width} height={height} rx={8} className="fill-panel stroke-panel-border" />
      <text x={x + PAD} y={y + PAD + 12} className="fill-ink-muted text-caption">
        {bucketTitle}
      </text>
      <circle cx={x + PAD + 5} cy={y + PAD + LINE + 10} r={5} className={mark.tone === "ghost" ? "fill-ink-muted" : mark.tone ? "fill-ink" : SERIES_FILL[mark.product]} />
      <text x={x + PAD + 16} y={y + PAD + LINE + 15} className="fill-ink text-body font-medium tabular-nums">
        {head}
        {change && <tspan className={`text-caption ${changeTone}`}>{changeText}</tspan>}
      </text>
      <text x={x + PAD} y={y + PAD + LINE * 2 + 14} className="fill-ink-muted text-caption tabular-nums">
        {share}
      </text>
    </g>
  )
}
