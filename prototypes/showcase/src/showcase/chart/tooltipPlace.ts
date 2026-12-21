import { textWidth, type Mark, type Rect } from "./layout.ts"

const GAP = 12

/**
 * Where the hover details go: beside the mark, inside the plot safe area, so a
 * floating panel never covers them (the panels sit over the chart). Right of the
 * mark when it fits in the plot, else left of it; when neither side fits, the side
 * with more room, kept inside the plot. Vertically centered on the mark, inside the plot.
 * When that would still cover the mark (a wide mark, such as a whole dumbbell row), the
 * details go below the mark, or above it when there is no room below.
 */
export function placeTooltip(
  mark: { x: number; y: number; w: number; h: number },
  size: { width: number; height: number },
  plot: Rect,
  avoid?: Box | null,
) {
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
  // The pin of the selected thing stays readable: the details go below the mark, or above
  // it, when they would cover the pin.
  if (avoid && overlaps({ x, y, width: size.width, height: size.height }, avoid)) {
    // Below or above the mark first; then below or above the pin (a top row's pin sits below
    // its bar); then beside the pin at the same height. The first spot inside the plot that
    // clears the pin wins.
    const tries = [
      { x, y: mark.y + mark.h + GAP },
      { x, y: mark.y - GAP - size.height },
      { x, y: avoid.y + avoid.height + GAP },
      { x, y: avoid.y - GAP - size.height },
      { x: avoid.x + avoid.width + GAP, y },
      { x: avoid.x - GAP - size.width, y },
    ]
    const fits = (p: { x: number; y: number }) =>
      p.x >= plot.x && p.x + size.width <= plotRight && p.y >= plot.y && p.y + size.height <= plot.y + plot.height
    const spot = tries.find((p) => fits(p) && !overlaps({ ...p, width: size.width, height: size.height }, avoid))
    if (spot) ({ x, y } = spot)
  }
  return { x, y }
}

/** A placed box: the pin, or the hover details. */
export type Box = { x: number; y: number; width: number; height: number }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y

const PIN_GAP = 8

/** Which side of the selected thing the pin sits on, for its pointer. */
export type PinSide = "above" | "below" | "right"

/**
 * Where the "you are here" pin goes: centered above the selected thing, inside the plot
 * safe area; below it when there is no room above. `side` says which, for the pointer.
 * Options: `beside` puts it right of the thing first, vertically centered, when it fits
 * (a race row: its bar runs sideways, so above would sit on the row before);
 * `ceiling` is the highest y the pin may reach (a race keeps its key clear).
 */
export function placePin(
  target: { x: number; y: number; w: number; h: number },
  size: { width: number; height: number },
  plot: Rect,
  options: { beside?: boolean; ceiling?: number } = {},
): { x: number; y: number; side: PinSide } {
  const top = Math.max(plot.y, options.ceiling ?? plot.y)
  if (options.beside) {
    const x = target.x + target.w + PIN_GAP + POINTER_ROOM
    const y = Math.max(top, Math.min(target.y + target.h / 2 - size.height / 2, plot.y + plot.height - size.height))
    if (x + size.width <= plot.x + plot.width) return { x, y, side: "right" }
  }
  const x = Math.max(plot.x, Math.min(target.x + target.w / 2 - size.width / 2, plot.x + plot.width - size.width))
  const above = target.y - PIN_GAP - size.height
  if (above >= top) return { x, y: above, side: "above" }
  return { x, y: Math.min(target.y + target.h + PIN_GAP, plot.y + plot.height - size.height), side: "below" }
}

/** Room for the pin's pointer when it sits beside the thing. */
const POINTER_ROOM = 4

/** The box the pin points at: the topmost lit dot in a beeswarm (one dot per lane), else all lit marks. */
export function spotlightTarget(marks: readonly Mark[], form: string) {
  const lit = marks.filter((m) => m.w * m.h > 0)
  if (lit.length === 0) return null
  if (form === "beeswarm") return lit.reduce((a, m) => (m.y < a.y ? m : a))
  const x = Math.min(...lit.map((m) => m.x))
  const y = Math.min(...lit.map((m) => m.y))
  return { x, y, w: Math.max(...lit.map((m) => m.x + m.w)) - x, h: Math.max(...lit.map((m) => m.y + m.h)) - y }
}

/** The pin's size: its height, inner padding, the gap between name and place, and room for the estimate. */
export const PIN = { height: 32, padX: 12, gap: 8, slack: 8 }

/** Where the pin goes and how big it is (MainChart also keeps the hover details off it). */
export function spotlightBox(
  target: { x: number; y: number; w: number; h: number },
  name: string,
  text: string,
  plot: Rect,
  options: { beside?: boolean; ceiling?: number } = {},
): Box & { side: PinSide } {
  // Room for the medium weight and mixed scripts beyond the estimate (layout.ts textWidth).
  const width = Math.ceil(textWidth(name, 14) + PIN.gap + textWidth(text, 12) + PIN.padX * 2 + PIN.slack)
  const { x, y, side } = placePin(target, { width, height: PIN.height }, plot, options)
  return { x, y, width, height: PIN.height, side }
}
