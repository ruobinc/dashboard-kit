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

/**
 * The points of an absolute path made of M, L and C commands (what Recharts draws
 * for a line), spaced about `step` pixels apart, by evaluating the curves. Null for
 * any other command, so the caller can ask the browser instead.
 *
 * `getPointAtLength` walks the path from its start on every call: about 1,400
 * calls on the 30-day chart blocked the page for about 0.26 s (measured), on
 * every redraw: first paint, each filter click, each resize.
 */
export function pointsOfPath(d: string, step: number): Point[] | null {
  const tokens = d.match(/[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g)
  if (!tokens) return null
  const points: Point[] = []
  let command = ""
  let current: Point | null = null
  for (let i = 0; i < tokens.length; ) {
    if (/[A-Za-z]/.test(tokens[i])) command = tokens[i++]
    const size = command === "C" ? 6 : command === "M" || command === "L" ? 2 : 0
    if (size === 0 || i + size > tokens.length) return null
    const n = tokens.slice(i, i + size).map(Number)
    i += size
    if (n.some((v) => !Number.isFinite(v))) return null
    const end = { x: n[size - 2], y: n[size - 1] }
    if (command === "C") {
      if (!current) return null
      const [p0, p1, p2, p3] = [current, { x: n[0], y: n[1] }, { x: n[2], y: n[3] }, end]
      // The curve moves at most 3 x its longest control leg per unit of t, so this many
      // steps keep neighbouring samples no further apart than `step` (as getPointAtLength would).
      const fastest =
        3 *
        Math.max(
          Math.hypot(p1.x - p0.x, p1.y - p0.y),
          Math.hypot(p2.x - p1.x, p2.y - p1.y),
          Math.hypot(p3.x - p2.x, p3.y - p2.y)
        )
      const steps = Math.max(1, Math.ceil(fastest / step))
      for (let k = 1; k <= steps; k++) {
        const t = k / steps
        const u = 1 - t
        const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
        points.push({
          x: a * p0.x + b * p1.x + c * p2.x + e * p3.x,
          y: a * p0.y + b * p1.y + c * p2.y + e * p3.y,
        })
      }
    } else if (command === "L" && current) {
      const steps = Math.max(1, Math.ceil(Math.hypot(end.x - current.x, end.y - current.y) / step))
      for (let k = 1; k <= steps; k++) {
        const t = k / steps
        points.push({ x: current.x + (end.x - current.x) * t, y: current.y + (end.y - current.y) * t })
      }
    } else {
      points.push(end)
    }
    current = end
    // Extra pairs after an M are line segments.
    if (command === "M") command = "L"
  }
  return points
}
