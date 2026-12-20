import { formatPercent, t } from "@/i18n"

import { sum, type Bucket } from "../data/model"
import { measure, seriesName } from "../format"
import { SERIES_FILL } from "../looks"
import type { Mark, Rect } from "./layout"
import { placeTooltip } from "./tooltipPlace"

// The hover details of one mark, drawn in the chart's SVG so it needs no
// positioning outside the chart. Width is estimated from the text. They stay inside
// the plot safe area: the floating panels sit over the chart (tooltipPlace.ts).

const PAD = 12
const LINE = 20

/** Rough text width: CJK characters are about a full em, others about 0.55 em. */
function textWidth(text: string, size: number) {
  let w = 0
  for (const ch of text) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? size : size * 0.58
  return w
}

export function Tooltip({
  mark,
  bucket,
  bucketTitle,
  series,
  plot,
}: {
  mark: Mark
  bucket: Bucket
  bucketTitle: string
  series: string
  /** The plot safe area: the details never leave it, so no panel covers them. */
  plot: Rect
}) {
  const value = bucket.values[mark.product] ?? 0
  const total = sum(bucket.values)
  const share = t.showcase.tooltipShare
    .replace("{share}", formatPercent(total ? value / total : 0))
    .replace("{total}", measure.figure(total))
  const head = `${seriesName(series)}  ${measure.figure(value, total)}`
  const width = Math.ceil(Math.max(textWidth(bucketTitle, 12), textWidth(head, 14) + 16, textWidth(share, 12)) + PAD * 2)
  const height = PAD * 2 + LINE * 3 - 4
  const { x, y } = placeTooltip(mark, { width, height }, plot)

  return (
    <g pointerEvents="none" role="presentation">
      <rect x={x} y={y} width={width} height={height} rx={8} className="fill-panel stroke-panel-border" />
      <text x={x + PAD} y={y + PAD + 12} className="fill-ink-muted text-caption">
        {bucketTitle}
      </text>
      <circle cx={x + PAD + 5} cy={y + PAD + LINE + 10} r={5} className={SERIES_FILL[mark.product]} />
      <text x={x + PAD + 16} y={y + PAD + LINE + 15} className="fill-ink text-body font-medium tabular-nums">
        {head}
      </text>
      <text x={x + PAD} y={y + PAD + LINE * 2 + 14} className="fill-ink-muted text-caption tabular-nums">
        {share}
      </text>
    </g>
  )
}
