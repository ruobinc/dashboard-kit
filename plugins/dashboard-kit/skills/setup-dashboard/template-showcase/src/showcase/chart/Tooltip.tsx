import { formatDelta, formatPercent, t } from "@/i18n"

import { sum, type Bucket } from "../data/model"
import { measure, seriesName, weekdayLong, withPeriod } from "../format"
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

/** A change as a signed figure: "+$12,300", "−$4,100", "±0". */
function signedFigure(d: number, max: number) {
  if (d === 0) return `±${measure.figure(0, max)}`
  return `${d > 0 ? "+" : "−"}${measure.figure(Math.abs(d), max)}`
}

export function Tooltip({
  mark,
  bucket,
  bucketTitle,
  series,
  plot,
  shares,
  avoid,
  bridge,
  exact,
  fresh,
  dot,
  more,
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
  /** A bridge step: the head is the change itself, signed, with its rate. */
  bridge?: boolean
  /** The value and the total in full (the particles layout prints no other figures). */
  exact?: boolean
  /** The thing had nothing in the period before (split map): say so instead of a value of zero. */
  fresh?: boolean
  /** The series whose color the mark has, when it stands for a total (drop). */
  dot?: number
  /** A last line of its own (split map: how many others lie under the pointer). */
  more?: string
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
  const share = fresh
    ? t.showcaseKit.splitNothingBefore
    : mark.tone
    ? previousText.replace("{value}", shares ? formatPercent(wasShare) : measure.figure(was, Math.max(was, total)))
    : t.showcase.tooltipShare.replace("{share}", formatPercent(total ? value / total : 0)).replace("{total}", exact ? measure.full(total) : measure.figure(total))
  const head = bridge
    ? signedFigure(total - was, Math.abs(total - was))
    : mark.tone
    ? shares
      ? formatPercent(nowShare)
      : measure.figure(total, Math.max(was, total))
    : `${seriesName(series)}  ${exact ? measure.full(value) : measure.figure(value, total)}`
  const changeText = change ? `  ${change.text}` : ""
  // An unusual day (stop L): how far its total is from its usual weekday.
  const odd = bucket.unusual ? formatDelta(total / bucket.unusual.usual - 1, { maximumFractionDigits: 0 }) : null
  const note = more ?? (odd
    ? t.showcaseKit.unusualNote.replace("{change}", odd.text).replace("{weekday}", weekdayLong(new Date(`${bucket.id}T00:00:00Z`).getUTCDay()))
    : null)
  // The shared estimate (layout.ts), with room for medium weight and mixed scripts.
  const width = Math.ceil(
    SLACK +
      Math.max(textWidth(bucketTitle, 12), textWidth(head, 14) + textWidth(changeText, 12) + 16, textWidth(share, 12), note ? textWidth(note, 12) : 0) +
      PAD * 2,
  )
  const height = PAD * 2 + LINE * (note ? 4 : 3) - 4
  const { x, y } = placeTooltip(mark, { width, height }, plot, avoid)

  return (
    <g pointerEvents="none" role="presentation">
      <rect x={x} y={y} width={width} height={height} rx={8} className="fill-panel stroke-panel-border" />
      <text x={x + PAD} y={y + PAD + 12} className="fill-ink-muted text-caption">
        {bucketTitle}
      </text>
      <circle cx={x + PAD + 5} cy={y + PAD + LINE + 10} r={5} className={
          dot !== undefined
            ? SERIES_FILL[dot]
            : bridge && change && change.direction !== "flat"
            ? change.direction === good
              ? "fill-positive"
              : "fill-negative"
            : mark.tone === "ghost"
              ? "fill-ink-muted"
              : mark.tone
                ? "fill-ink"
                : SERIES_FILL[mark.product]
        } />
      <text x={x + PAD + 16} y={y + PAD + LINE + 15} className="fill-ink text-body font-medium tabular-nums">
        {head}
        {change && <tspan className={`text-caption ${changeTone}`}>{changeText}</tspan>}
      </text>
      <text x={x + PAD} y={y + PAD + LINE * 2 + 14} className="fill-ink-muted text-caption tabular-nums">
        {share}
      </text>
      {note && (
        <text x={x + PAD} y={y + PAD + LINE * 3 + 14} className="fill-ink text-caption font-medium tabular-nums">
          {note}
        </text>
      )}
    </g>
  )
}
