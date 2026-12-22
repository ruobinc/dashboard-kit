import type { SplitMap } from "../data/splitMap.ts"
import { SPLIT_MOTION, type LookMotion } from "../looks.ts"
import { tickStep } from "./faceoffLayout.ts"
import { textWidth, type Rect } from "./layout.ts"
import { EASES, easeInOut } from "./morph.ts"

// Geometry and motion of the split map, pure. A circle's area is its total, on one scale for
// all levels, so the circles of every level add up to the same area. Across: the total again,
// on a square-root scale (small things would huddle on a plain one). Up: the change from the
// period before, on a scale that is even near zero and closes up further out, so that one thing
// that doubled does not press all others into a row. Things that had nothing before have no
// change: they stand in a lane of their own above the axis. Every thing has one circle; in a level above, the circles of a group lie on
// one another as one, and fly apart from there.

export type Circle = { x: number; y: number; r: number }
export type SplitLabel = { group: number; x: number; y: number; inside: boolean }
export type SplitLayout = {
  /** One circle per group of the shown level. */
  circles: Circle[]
  /** The group's change; null when it had nothing before. */
  growth: (number | null)[]
  labels: SplitLabel[]
  /** The line of no change, and the line of the middle size (null for fewer than three groups). */
  zero: number
  middle: number | null
  /** Whether the groups differ enough in size to be called small and large. */
  sized: boolean
  xTicks: { x: number; value: number }[]
  yTicks: { y: number; value: number; /** beyond: things past the axis stand on this edge. new: the lane of the new things. */ kind: "value" | "beyond" | "new" }[]
  /** The upper edge of the axis: under the lane of the new things, when there are some. */
  top: number
  area: Rect
}

/** The share of the area the whole covers. */
const COVER = 0.15
/** Things below this share of the total do not stretch the axis: they may stand on its edge. */
const MINOR = 0.005
/** The largest is at least this many times the smallest, before the corners say small and large. */
const SIZED = 1.5
/** The changes a tick may name. */
const ROUND = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]

export function layoutSplitMap(map: SplitMap, level: number, plot: Rect, names: string[]): SplitLayout {
  const small = plot.height < 300 || plot.width < 600
  const area: Rect = { x: plot.x + (small ? 50 : 64), y: plot.y + 6, width: plot.width - (small ? 62 : 88), height: plot.height - 6 - 22 }
  const { groups } = map.levels[level]
  const total = groups.reduce((a, g) => a + g.now, 0)
  const unit = Math.min(Math.sqrt((COVER * area.width * area.height) / Math.PI), area.height * 0.42, area.width * 0.42)
  const radius = groups.map((g) => Math.max(3, Math.sqrt(g.now / total) * unit))
  const growth = groups.map((g) => (g.was > 0 ? g.now / g.was - 1 : null))

  const major = growth.filter((v, i): v is number => v !== null && groups[i].now >= total * MINOR)
  const low = Math.min(-0.02, ...major)
  const high = Math.max(0.02, ...major)
  // Room for the circles that stand highest and lowest.
  const widest = Math.max(...radius)
  const pad = Math.min(widest, area.height * 0.42)
  const fresh = radius.filter((_, i) => growth[i] === null)
  const lane = fresh.length ? 2 * Math.min(Math.max(...fresh), area.height * 0.16) + 8 : 0
  const top = area.y + lane + Math.min(pad, area.height * 0.42 - lane / 2)
  const bottom = area.y + area.height - pad
  const usual = [...major].map(Math.abs).sort((a, b) => a - b)[Math.floor(major.length / 2)] ?? 0
  const bend = (v: number) => Math.asinh(v / Math.max(0.02, usual))
  const yOf = (v: number) => bottom - ((bend(Math.max(low, Math.min(high, v))) - bend(low)) / (bend(high) - bend(low))) * (bottom - top)

  const roots = groups.map((g) => Math.sqrt(g.now))
  const [least, most] = [Math.min(...roots), Math.max(...roots)]
  const side = Math.min(widest, area.width * 0.42)
  const xOf = (now: number) => (most - least < 1e-9 ? area.x + area.width / 2 : area.x + side + ((Math.sqrt(now) - least) / (most - least)) * (area.width - 2 * side))
  const newY = area.y + (lane - 8) / 2
  const circles = groups.map((g, i) => ({ x: xOf(g.now), y: growth[i] === null ? newY : yOf(growth[i]!), r: radius[i] }))

  const sorted = groups.map((g) => g.now).sort((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  const middle = groups.length < 3 ? null : xOf(sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2)

  // Zero first, then outward the round changes that have room.
  const yTicks: SplitLayout["yTicks"] = [{ y: yOf(0), value: 0, kind: "value" }]
  for (const sign of [1, -1])
    for (const v of ROUND) {
      const y = yOf(sign * v)
      if (sign * v <= high + 1e-9 && sign * v >= low - 1e-9 && yTicks.every((k) => Math.abs(k.y - y) >= (small ? 24 : 40))) yTicks.push({ y, value: sign * v, kind: "value" })
    }
  yTicks.sort((a, b) => b.y - a.y)
  // The edge is named when something stands beyond it.
  if (growth.some((v) => v !== null && v > high + 1e-9)) {
    while (yTicks.length && yTicks[yTicks.length - 1].y - yOf(high) < 18) yTicks.pop()
    yTicks.push({ y: yOf(high), value: high, kind: "beyond" })
  }
  if (lane) yTicks.push({ y: newY, value: 0, kind: "new" })
  const xTicks: SplitLayout["xTicks"] = []
  if (groups.length > 1 && most - least > 1e-9) {
    const [from, to] = [least ** 2, most ** 2]
    const across = tickStep(to - from, small ? 3 : 5)
    for (let v = Math.ceil(from / across) * across; v <= to + 1e-9; v += across)
      if (!xTicks.length || xOf(v) - xTicks[xTicks.length - 1].x > 64) xTicks.push({ x: xOf(v), value: v })
  }
  return { circles, growth, labels: placeLabels(circles, growth, names, area, yOf(0), middle, small), zero: yOf(0), middle, sized: most ** 2 >= least ** 2 * SIZED, xTicks, yTicks, area, top: area.y + lane }
}

/** Groups up to this many are all named, if there is room; of more, only those that stand out. */
const ALL_NAMED = { large: 24, small: 14 }

/** Names: inside a circle that holds them, else beside it, where nothing is covered. Large and extreme groups first. */
function placeLabels(circles: Circle[], growth: (number | null)[], names: string[], area: Rect, zero: number, middle: number | null, small: boolean): SplitLabel[] {
  const bySize = circles.map((_, i) => i).sort((a, b) => circles[b].r - circles[a].r)
  const byGrowth = [...bySize].sort((a, b) => (growth[b] ?? 9) - (growth[a] ?? 9))
  const order = circles.length <= ALL_NAMED[small ? "small" : "large"] ? bySize : [...new Set([bySize[0], byGrowth[0], byGrowth.at(-1)!, bySize[1], byGrowth[1], byGrowth.at(-2)!, bySize[2], ...bySize.filter((i) => circles[i].r * 2 > textWidth(names[i], 14) + 10)])]
  const taken: Rect[] = []
  const out: SplitLabel[] = []
  const apart = (a: Rect, b: Rect) => a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y
  const covers = (c: Circle, b: Rect) => Math.hypot(c.x - Math.max(b.x, Math.min(c.x, b.x + b.width)), c.y - Math.max(b.y, Math.min(c.y, b.y + b.height))) < c.r
  for (const i of order) {
    const c = circles[i]
    const inside = c.r * 2 > textWidth(names[i], 14) + 10
    const width = textWidth(names[i], inside ? 14 : 12)
    const across = Math.max(area.x + width / 2, Math.min(area.x + area.width - width / 2, c.x))
    // The middle of the name: in the circle, else below, above, right or left of it.
    const spots = inside
      ? [{ x: c.x, y: c.y }]
      : [
          { x: across, y: c.y + c.r + 9 },
          { x: across, y: c.y - c.r - 9 },
          { x: c.x + c.r + 5 + width / 2, y: c.y },
          { x: c.x - c.r - 5 - width / 2, y: c.y },
        ]
    for (const { x, y } of spots) {
      const box: Rect = { x: x - width / 2 - 2, y: y - (inside ? 9 : 7), width: width + 4, height: inside ? 18 : 14 }
      if (box.x < area.x - 2 || box.x + box.width > area.x + area.width + 2 || box.y < area.y - 2 || box.y + box.height > area.y + area.height + 2) continue
      // A name that stands free keeps off the two lines.
      if (!inside && ((box.y < zero && box.y + box.height > zero) || (middle !== null && box.x < middle && box.x + box.width > middle))) continue
      if (taken.some((b) => !apart(b, box))) continue
      // A circle drawn over this one (a smaller one), or any circle under a name that stands free.
      if (circles.some((o, k) => k !== i && (inside ? o.r <= c.r : true) && covers(o, box))) continue
      taken.push(box)
      out.push({ group: i, x, y: y + (inside ? 5 : 4), inside })
      break
    }
  }
  return out
}

/** enter: the circles grow in place. split: another level. fit: a resize. */
export type SplitMove = "enter" | "split" | "fit"
export const splitMs = (move: SplitMove, motion: LookMotion) => (move === "enter" ? SPLIT_MOTION.entrance.ms : move === "split" ? motion.ms + SPLIT_MOTION.extraMs : 0)

/** An even spread of starts over the things (golden ratio). */
const turn = (i: number) => (i * 0.618034) % 1

/** The things' circles `elapsed` ms into a move. */
export function splitAt(from: Circle[], to: Circle[], move: SplitMove, elapsed: number, motion: LookMotion): Circle[] {
  const ms = splitMs(move, motion)
  if (elapsed >= ms) return to
  const { stagger, arc, entrance } = SPLIT_MOTION
  return to.map((b, i) => {
    const wait = move === "enter" ? entrance.stagger : stagger
    const t = Math.min(1, Math.max(0, (elapsed / ms - turn(i) * wait) / (1 - wait)))
    if (move === "enter") return { ...b, r: b.r * Math.max(0, EASES[entrance.ease](t)) }
    const a = from[i] ?? { ...b, r: 0 }
    const e = t === 1 ? 1 : EASES[motion.ease](t)
    // The size never overshoots: it is an amount. Circles part small and join small, so that a
    // group does not swell while its things are apart. The way bends a little.
    const size = easeInOut(b.r < a.r ? Math.min(1, t * 3) : Math.max(0, t * 3 - 2))
    const bend = Math.sin(Math.PI * t) * arc * (i % 2 ? 1 : -1)
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    return { x: a.x + dx * e - dy * bend, y: a.y + dy * e + dx * bend, r: Math.sqrt(a.r ** 2 + (b.r ** 2 - a.r ** 2) * size) }
  })
}
