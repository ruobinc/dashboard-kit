import { formatDelta } from "@/i18n"

import { SERIES_BG } from "../looks"

/**
 * Change vs the previous period, with ▲▼ and a sign. Always one decimal ("+13.0%", "+10.2%"),
 * so changes in one column line up. `good` says which direction is good news. A rate (`points`)
 * changes in percentage points: "4.0% ▼ −1.1%" would read as 5.1% before.
 */
export function Delta({ current, previous, good = "up", points = false }: { current: number | null; previous: number | null; good?: "up" | "down"; points?: boolean }) {
  if (current == null || previous == null || (previous === 0 && !points)) return <span className="text-caption text-ink-muted">–</span>
  const { text, direction } = points ? formatDelta(current - previous, { kind: "points" }) : formatDelta(current / previous - 1, { minimumFractionDigits: 1 })
  const tone = direction === "flat" ? "text-ink-muted" : direction === good ? "text-positive" : "text-negative"
  return <span className={`text-caption font-medium whitespace-nowrap tabular-nums ${tone}`}>{text}</span>
}

export function Swatch({ product }: { product: number }) {
  return <span aria-hidden="true" className={`size-3 shrink-0 rounded-full ${SERIES_BG[product]}`} />
}

/** A share bar as SVG, so its length needs no inline style. `value` is 0–1. */
export function ShareBar({ value }: { value: number }) {
  const width = Math.max(0, Math.min(1, value)) * 100
  return (
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1 w-full" aria-hidden="true">
      <rect x={0} y={0} width={100} height={4} rx={2} className="fill-grid" />
      <rect x={0} y={0} width={width} height={4} rx={2} className="fill-accent" />
    </svg>
  )
}
