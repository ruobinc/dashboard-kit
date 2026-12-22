import { textWidth, type Rect } from "./layout"
import { placeTooltip } from "./tooltipPlace"

const PAD = 12
const LINE = 20

/** Hover details as a name and rows of label and value, beside a mark and inside the plot. */
export function RowsTooltip({ title, rows, box, plot }: { title: string; rows: { label: string; value: string }[]; box: Rect; plot: Rect }) {
  const width = Math.ceil(Math.max(textWidth(title, 14) * 1.06, ...rows.map((r) => textWidth(r.label, 12) + textWidth(r.value, 14) * 1.06 + 24))) + PAD * 2
  const height = PAD * 2 + LINE * (rows.length + 1) - 4
  const { x, y } = placeTooltip({ x: box.x, y: box.y, w: box.width, h: box.height }, { width, height }, plot)
  return (
    <g pointerEvents="none" role="presentation">
      <rect x={x} y={y} width={width} height={height} rx={8} className="fill-panel stroke-panel-border" />
      <text x={x + PAD} y={y + PAD + 13} className="fill-ink text-body font-medium">
        {title}
      </text>
      {rows.map((r, i) => (
        <g key={r.label}>
          <text x={x + PAD} y={y + PAD + LINE * (i + 1) + 13} className="fill-ink-muted text-caption">
            {r.label}
          </text>
          <text x={x + width - PAD} y={y + PAD + LINE * (i + 1) + 13} textAnchor="end" className="fill-ink text-body tabular-nums">
            {r.value}
          </text>
        </g>
      ))}
    </g>
  )
}
