import type { Rect } from "./layout"
import { textWidth } from "./layout"
import { placePin } from "./tooltipPlace"

// "You are here" (stop H): a pin over the selected thing with its name and its place in
// the whole ranking ("12 of 48 · top 25%"). It is the viewer's own question answered, so
// it is the one label the chart shows without a hover. Drawn only at rest, in views where
// the thing is a mark (views grouped by the ranking field).

const PAD_X = 12
const HEIGHT = 32
const POINTER = 6
const SLACK = 8

export function Spotlight({ target, name, text, plot }: { target: { x: number; y: number; w: number; h: number }; name: string; text: string; plot: Rect }) {
  const gap = 8
  // Room for the medium weight and mixed scripts beyond the estimate (layout.ts textWidth).
  const width = Math.ceil(textWidth(name, 14) + gap + textWidth(text, 12) + PAD_X * 2 + SLACK)
  const { x, y, below } = placePin(target, { width, height: HEIGHT }, plot)
  const cx = Math.max(x + 12, Math.min(target.x + target.w / 2, x + width - 12))
  const tip = below ? `${cx - POINTER},${y} ${cx},${y - POINTER} ${cx + POINTER},${y}` : `${cx - POINTER},${y + HEIGHT} ${cx},${y + HEIGHT + POINTER} ${cx + POINTER},${y + HEIGHT}`
  return (
    <g pointerEvents="none" data-spotlight="true">
      <polygon points={tip} className="fill-ink" />
      <rect x={x} y={y} width={width} height={HEIGHT} rx={HEIGHT / 2} className="fill-ink" />
      <text x={x + PAD_X} y={y + 21} className="fill-panel text-body font-medium">
        {name}
        <tspan dx={gap} className="text-caption tabular-nums">
          {text}
        </tspan>
      </text>
    </g>
  )
}
