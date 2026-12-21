import { PIN, type Box, type PinSide } from "./tooltipPlace"

// "You are here" (stop H): a pin over the selected thing with its name and its place in
// the whole ranking ("12 of 48 · top 25%"). It is the viewer's own question answered, so
// it is the one label the chart shows without a hover. Drawn only at rest, in views where
// the thing is a mark (views grouped by the ranking field).

const POINTER = 6

export function Spotlight({ target, box, name, text }: { target: { x: number; y: number; w: number; h: number }; box: Box & { side: PinSide }; name: string; text: string }) {
  const { x, y, width, side } = box
  const cx = Math.max(x + 12, Math.min(target.x + target.w / 2, x + width - 12))
  const cy = y + PIN.height / 2
  const tip =
    side === "right"
      ? `${x},${cy - POINTER} ${x - POINTER},${cy} ${x},${cy + POINTER}`
      : side === "below"
        ? `${cx - POINTER},${y} ${cx},${y - POINTER} ${cx + POINTER},${y}`
        : `${cx - POINTER},${y + PIN.height} ${cx},${y + PIN.height + POINTER} ${cx + POINTER},${y + PIN.height}`
  return (
    <g pointerEvents="none" data-spotlight="true">
      <polygon points={tip} className="fill-ink" />
      <rect x={x} y={y} width={width} height={PIN.height} rx={PIN.height / 2} className="fill-ink" />
      <text x={x + PIN.padX} y={y + 21} className="fill-panel text-body font-medium">
        {name}
        <tspan dx={PIN.gap} className="text-caption tabular-nums">
          {text}
        </tspan>
      </text>
    </g>
  )
}
