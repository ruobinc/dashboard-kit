import type { Mark, Rect } from "./layout.ts"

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

const PIN_GAP = 8

/**
 * Where the "you are here" pin goes: centered above the selected thing, inside the plot
 * safe area; below it when there is no room above. `below` says which, for the pointer.
 */
export function placePin(target: { x: number; y: number; w: number; h: number }, size: { width: number; height: number }, plot: Rect) {
  const x = Math.max(plot.x, Math.min(target.x + target.w / 2 - size.width / 2, plot.x + plot.width - size.width))
  const above = target.y - PIN_GAP - size.height
  const below = above < plot.y
  const y = below ? Math.min(target.y + target.h + PIN_GAP, plot.y + plot.height - size.height) : above
  return { x, y, below }
}

/** The box the pin points at: the topmost lit dot in a beeswarm (one dot per lane), else all lit marks. */
export function spotlightTarget(marks: readonly Mark[], form: string) {
  const lit = marks.filter((m) => m.w * m.h > 0)
  if (lit.length === 0) return null
  if (form === "beeswarm") return lit.reduce((a, m) => (m.y < a.y ? m : a))
  const x = Math.min(...lit.map((m) => m.x))
  const y = Math.min(...lit.map((m) => m.y))
  return { x, y, w: Math.max(...lit.map((m) => m.x + m.w)) - x, h: Math.max(...lit.map((m) => m.y + m.h)) - y }
}
