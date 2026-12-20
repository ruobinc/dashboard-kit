import type { Rect } from "./layout.ts"

const GAP = 12

/**
 * Where the hover details go: beside the mark, inside the plot safe area, so a
 * floating panel never covers them (the panels sit over the chart). Right of the
 * mark when it fits in the plot, else left of it; when neither side fits, the side
 * with more room, kept inside the plot. Vertically centered on the mark, inside the plot.
 * When that would still cover the mark (a wide mark, such as a whole dumbbell row), the
 * details go below the mark, or above it when there is no room below.
 */
export function placeTooltip(mark: { x: number; y: number; w: number; h: number }, size: { width: number; height: number }, plot: Rect) {
  const right = mark.x + mark.w + GAP
  const left = mark.x - GAP - size.width
  const plotRight = plot.x + plot.width
  let x: number
  if (right + size.width <= plotRight) x = right
  else if (left >= plot.x) x = left
  else x = plotRight - (mark.x + mark.w) >= mark.x - plot.x ? plotRight - size.width : plot.x
  x = Math.max(plot.x, Math.min(x, plotRight - size.width))
  let y = Math.min(Math.max(plot.y, mark.y + mark.h / 2 - size.height / 2), plot.y + plot.height - size.height)
  const covers = x < mark.x + mark.w && x + size.width > mark.x && y < mark.y + mark.h && y + size.height > mark.y
  if (covers) {
    const below = mark.y + mark.h + GAP
    y = below + size.height <= plot.y + plot.height ? below : Math.max(plot.y, mark.y - GAP - size.height)
  }
  return { x, y }
}
