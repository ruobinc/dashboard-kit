import { formatDelta } from "@/i18n"

import { SERIES_BG } from "../palettes"

/**
 * Change vs the previous period, with ▲▼ and a sign. Always one decimal ("+13.0%", "+10.2%"),
 * so changes in one column line up. `good` says which direction is good news.
 */
export function Delta({ current, previous, good = "up" }: { current: number | null; previous: number | null; good?: "up" | "down" }) {
  if (current == null || previous == null || previous === 0) return <span className="text-caption text-ink-muted">–</span>
  const { text, direction } = formatDelta(current / previous - 1, { minimumFractionDigits: 1 })
  const tone = direction === "flat" ? "text-ink-muted" : direction === good ? "text-positive" : "text-negative"
  return <span className={`text-caption font-medium tabular-nums ${tone}`}>{text}</span>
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
