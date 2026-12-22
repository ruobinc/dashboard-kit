// The rubber band: a loop drawn around marks snaps tight around them. Geometry only, no DOM.

export type Spot = { x: number; y: number }
export type Round = Spot & { r: number }

/** Points of a band: enough for a smooth line around many circles. */
const POINTS = 72
/** A loop is at least this large both ways, in px, and its line this much longer than the straight way from start to end. */
const LOOP = { size: 36, bend: 2 }
/** How many of the points on each side a pulled spot drags along. */
const REACH = 12

/** Whether a drawn line goes around something: a swipe or a slip of the hand does not. */
export function isLoop(line: readonly Spot[]): boolean {
  if (line.length < 4) return false
  const [xs, ys] = [line.map((p) => p.x), line.map((p) => p.y)]
  if (Math.max(...xs) - Math.min(...xs) < LOOP.size || Math.max(...ys) - Math.min(...ys) < LOOP.size) return false
  const length = line.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - line[i].x, p.y - line[i].y), 0)
  return length > LOOP.bend * Math.hypot(line.at(-1)!.x - line[0].x, line.at(-1)!.y - line[0].y)
}

/** Whether a point lies in a closed shape (even-odd). */
export function inShape(shape: readonly Spot[], p: Spot): boolean {
  let inside = false
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = [shape[i], shape[j]]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** The same closed line as `count` points at equal distances. */
export function evenly(line: readonly Spot[], count = POINTS): Spot[] {
  const at = [0]
  line.forEach((p, i) => at.push(at[i] + Math.hypot(line[(i + 1) % line.length].x - p.x, line[(i + 1) % line.length].y - p.y)))
  const total = at.at(-1)!
  let j = 0
  return Array.from({ length: count }, (_, i) => {
    const t = (i / count) * total
    while (j < line.length - 1 && at[j + 1] < t) j++
    const f = (t - at[j]) / (at[j + 1] - at[j] || 1)
    const [a, b] = [line[j], line[(j + 1) % line.length]]
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
  })
}

/** The tight outline around circles, `gap` px off their edges. */
export function outline(circles: readonly Round[], gap: number): Spot[] {
  const rim = circles
    .flatMap((c) => Array.from({ length: 20 }, (_, i) => ({ x: c.x + Math.cos((i / 10) * Math.PI) * (c.r + gap), y: c.y + Math.sin((i / 10) * Math.PI) * (c.r + gap) })))
    .sort((a, b) => a.x - b.x || a.y - b.y)
  const turn = (o: Spot, a: Spot, b: Spot) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (points: Spot[]) => {
    const h: Spot[] = []
    for (const p of points) {
      while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop()
      h.push(p)
    }
    return h.slice(0, -1)
  }
  return evenly([...half(rim), ...half([...rim].reverse())])
}

/** What a loop holds: every circle whose center is in it, and what then lies in the tight band. */
export const caught = (circles: readonly Round[], loop: readonly Spot[], gap: number): number[] =>
  tightened(circles, circles.map((_, i) => i).filter((i) => inShape(loop, circles[i])), gap)

/**
 * The held circles and every one whose center is in the tight band around them, so that the
 * picture and the sum agree.
 */
export function tightened(circles: readonly Round[], members: readonly number[], gap: number): number[] {
  let held = [...members]
  for (;;) {
    if (!held.length) return held
    const band = outline(held.map((i) => circles[i]), gap)
    const next = circles.map((_, i) => i).filter((i) => held.includes(i) || inShape(band, circles[i]))
    if (next.length === held.length) return held
    held = next
  }
}

/** The band's points in the order that lies closest to the line it comes from, so it snaps without twisting. */
export function aligned(from: readonly Spot[], band: readonly Spot[]): Spot[] {
  const n = band.length
  let best = { cost: Infinity, order: (i: number) => i }
  for (const way of [1, -1])
    for (let o = 0; o < n; o += 2) {
      const order = (i: number) => (((way * i + o) % n) + n) % n
      let cost = 0
      for (let i = 0; i < n; i += 4) cost += (band[order(i)].x - from[i].x) ** 2 + (band[order(i)].y - from[i].y) ** 2
      if (cost < best.cost) best = { cost, order }
    }
  return from.map((_, i) => band[best.order(i)])
}

/** The band with one of its points pulled to a place: its neighbors come along, less the further away they are. */
export function pulled(band: readonly Spot[], point: number, to: Spot): Spot[] {
  const n = band.length
  return band.map((p, i) => {
    const away = Math.min((i - point + n) % n, (point - i + n) % n)
    const w = Math.max(0, 1 - away / REACH)
    return { x: p.x + (to.x - p.x) * w, y: p.y + (to.y - p.y) * w }
  })
}

/** The band's point nearest to a place, within `reach` px; −1 for none. */
export function bandAt(band: readonly Spot[], p: Spot, reach: number): number {
  let [best, near] = [-1, reach]
  band.forEach((q, i) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y)
    if (d < near) [best, near] = [i, d]
  })
  return best
}

/** The band `t` (0–1) into its snap from one shape to another: it goes a little past and comes back. */
export function snapAt(from: readonly Spot[], to: readonly Spot[], t: number): Spot[] {
  if (t >= 1) return [...to]
  const e = 1 - Math.exp(-6 * t) * Math.cos(9 * t) * (1 - t)
  return from.map((p, i) => ({ x: p.x + (to[i].x - p.x) * e, y: p.y + (to[i].y - p.y) * e }))
}

const px = (v: number) => v.toFixed(1)
/** A drawn line, or a closed smooth one, as an SVG path. */
export const linePath = (line: readonly Spot[]) => line.map((p, i) => `${i ? "L" : "M"}${px(p.x)} ${px(p.y)}`).join("")
export function bandPath(band: readonly Spot[]): string {
  const mid = (i: number) => {
    const [a, b] = [band[i % band.length], band[(i + 1) % band.length]]
    return `${px((a.x + b.x) / 2)} ${px((a.y + b.y) / 2)}`
  }
  return `M${mid(0)}${band.map((_, i) => `Q${px(band[(i + 1) % band.length].x)} ${px(band[(i + 1) % band.length].y)} ${mid(i + 1)}`).join("")}Z`
}
