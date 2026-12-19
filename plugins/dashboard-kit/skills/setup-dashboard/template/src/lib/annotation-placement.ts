// Where to put an annotation label so it covers no data (DESIGN.md: Headlines
// and annotations). Pure geometry in chart pixels. The chart component samples
// the lines exactly as drawn (pointBoxes) and asks placeLabel for a clear spot.

export type Box = { x0: number; y0: number; x1: number; y1: number }
export type Point = { x: number; y: number }
export type Size = { width: number; height: number }

export type Placement =
  | "above"
  | "below"
  | "right"
  | "left"
  | "above-right"
  | "above-left"
  | "below-right"
  | "below-left"

/** Space between the point and its label; each wider one is tried only when the closer ones find no clear spot. */
export const LABEL_GAPS = [6, 14, 24, 36, 52] as const

export function labelBox(point: Point, size: Size, placement: Placement, gap: number = LABEL_GAPS[0]): Box {
  const { width: w, height: h } = size
  const left = (x: number) => ({ x0: x - w, x1: x })
  const right = (x: number) => ({ x0: x, x1: x + w })
  const centerX = { x0: point.x - w / 2, x1: point.x + w / 2 }
  const top = (y: number) => ({ y0: y - h, y1: y })
  const bottom = (y: number) => ({ y0: y, y1: y + h })
  const centerY = { y0: point.y - h / 2, y1: point.y + h / 2 }
  switch (placement) {
    case "above":
      return { ...centerX, ...top(point.y - gap) }
    case "below":
      return { ...centerX, ...bottom(point.y + gap) }
    case "right":
      return { ...right(point.x + gap), ...centerY }
    case "left":
      return { ...left(point.x - gap), ...centerY }
    case "above-right":
      return { ...right(point.x + gap / 2), ...top(point.y - gap / 2) }
    case "above-left":
      return { ...left(point.x - gap / 2), ...top(point.y - gap / 2) }
    case "below-right":
      return { ...right(point.x + gap / 2), ...bottom(point.y + gap / 2) }
    case "below-left":
      return { ...left(point.x - gap / 2), ...bottom(point.y + gap / 2) }
  }
}

/** Candidates in order of preference: the preferred side, its opposite, the sides, then corners. */
export function candidates(prefer: "above" | "below"): Placement[] {
  const other = prefer === "above" ? "below" : "above"
  return [prefer, other, "right", "left", `${prefer}-right`, `${prefer}-left`, `${other}-right`, `${other}-left`]
}

export const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

const inside = (a: Box, bounds: Box) =>
  a.x0 >= bounds.x0 && a.x1 <= bounds.x1 && a.y0 >= bounds.y0 && a.y1 <= bounds.y1

const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) *
  Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

/**
 * Where a label goes, tried in this order:
 * 1. inside `bounds` and clear of every obstacle, hard and soft;
 * 2. inside `bounds` and clear of the hard ones (data lines, dots, labels),
 *    crossing only soft ones (reference lines such as a target or an event);
 * 3. inside `bounds`, covering the least of the hard ones.
 * Candidates are every placement at the closest gap, then at each wider gap.
 * A label is never dropped and never cut off.
 */
export function placeLabel({
  point,
  size,
  prefer,
  obstacles,
  soft = [],
  bounds,
}: {
  point: Point
  size: Size
  prefer: "above" | "below"
  /** Must not be covered when any other spot exists: data lines, dots, other labels. */
  obstacles: Box[]
  /** Avoided when possible: reference lines. */
  soft?: Box[]
  bounds: Box
}): { placement: Placement; box: Box } {
  const options = LABEL_GAPS.flatMap((gap) =>
    candidates(prefer).map((placement) => ({ placement, box: labelBox(point, size, placement, gap) }))
  )
  const fitting = options.filter((o) => inside(o.box, bounds))
  const clearOf = (list: Box[]) => (o: (typeof options)[number]) => !list.some((ob) => overlaps(o.box, ob))
  const best = fitting.find(clearOf([...obstacles, ...soft])) ?? fitting.find(clearOf(obstacles))
  if (best) return best
  const cost = (o: (typeof options)[number]) => obstacles.reduce((sum, ob) => sum + overlapArea(o.box, ob), 0)
  const pool = fitting.length ? fitting : options
  return pool.reduce((a, o) => (cost(o) < cost(a) ? o : a))
}

/**
 * Bounding boxes of a line's segments, padded by `pad`. Null points break the
 * line (the chart draws no segment across them).
 */
export function segmentBoxes(points: (Point | null)[], pad = 2): Box[] {
  const boxes: Box[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (!a || !b) continue
    boxes.push({
      x0: Math.min(a.x, b.x) - pad,
      x1: Math.max(a.x, b.x) + pad,
      y0: Math.min(a.y, b.y) - pad,
      y1: Math.max(a.y, b.y) + pad,
    })
  }
  return boxes
}

/** Small boxes around points sampled along a drawn line (see ChartAnnotations). */
export function pointBoxes(points: Point[], pad = 1.5): Box[] {
  return points.map((p) => ({ x0: p.x - pad, x1: p.x + pad, y0: p.y - pad, y1: p.y + pad }))
}

/** The first box that stays inside `bounds` and touches no obstacle, else the one covering least. */
export function firstClear(options: Box[], obstacles: Box[], bounds: Box): Box {
  const fitting = options.filter((b) => inside(b, bounds))
  const clear = fitting.find((b) => !obstacles.some((ob) => overlaps(b, ob)))
  if (clear) return clear
  const cost = (b: Box) => obstacles.reduce((sum, ob) => sum + overlapArea(b, ob), 0)
  const pool = fitting.length ? fitting : options
  return pool.reduce((best, b) => (cost(b) < cost(best) ? b : best))
}
