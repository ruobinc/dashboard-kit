import type { SplitMap } from "../data/splitMap.ts"
import { SPLIT_MOTION, type LookMotion } from "../looks.ts"
import { tickStep } from "./faceoffLayout.ts"
import { textWidth, type Rect } from "./layout.ts"
import { EASES, easeInOut } from "./morph.ts"

// Geometry and motion of the split map, pure. A circle's area is its total, on one scale for
// all levels, so the circles of every level add up to the same area. Across: the total again,
// on a square-root scale (small things would huddle on a plain one). Up: the change from the
// period before, on a scale that is widest where most of the things are and closes up further out,
// so that one thing that doubled does not press all others into a row; its ticks say the true values. Things that had nothing before have no
// change: they stand in a lane of their own above the axis, and things that have nothing now in one
// below it, side by side: they have no size to stand by. Every thing has one circle; in a level above, the circles of a group lie on
// one another as one, and fly apart from there.

export type Circle = { x: number; y: number; r: number }
export type SplitLabel = { group: number; x: number; y: number; inside: boolean }
export type SplitLayout = {
  /** One circle per group of the shown level. */
  circles: Circle[]
  /** The group's change; null when it had nothing before. */
  growth: (number | null)[]
  /** The group has nothing now: a small mark without an area. */
  gone: boolean[]
  labels: SplitLabel[]
  /** The line of no change, and the line of the middle size (null for few groups: it would run through one of them). */
  zero: number
  middle: number | null
  /** Whether the groups differ enough in size to be called small and large. */
  sized: boolean
  xTicks: { x: number; value: number }[]
  yTicks: { y: number; value: number; /** beyond, below: things past the axis stand on this edge. new, gone: the lanes. */ kind: "value" | "beyond" | "below" | "new" | "gone" }[]
  /** The upper edge of the axis: under the lane of the new things, when there are some. */
  top: number
  area: Rect
}

/** The share of the area the whole covers. */
const COVER = 0.15
/** Things below this share of the total do not stretch the axis: they may stand on its edge. */
const MINOR = 0.005
/** Changes this many times the middle half's spread away from it are outliers, when at most this share of the things are. */
const FENCE = { spreads: 3, share: 0.15 }
/** The part of the height for the outliers of one side. */
const STRIP = 0.24
/** The lane of the things that have nothing now, and the radius of their marks. */
const GONE = { lane: 26, r: 7 }
/** From this many groups on there is a line of the middle size. */
const MIDDLE = 5
/** The largest is at least this many times the smallest, before the corners say small and large. */
const SIZED = 1.5
/** The changes a tick may name. */
const ROUND = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]
/** More of them, where the first leave a wide gap. */
const BETWEEN = [0.03, 0.04, 0.06, 0.08, 0.15, 0.3, 0.7, 1.5, 3]

export function layoutSplitMap(map: SplitMap, level: number, plot: Rect, names: string[]): SplitLayout {
  const small = plot.height < 300 || plot.width < 600
  const area: Rect = { x: plot.x + (small ? 50 : 64), y: plot.y + 6, width: plot.width - (small ? 62 : 88), height: plot.height - 6 - 22 }
  const { groups } = map.levels[level]
  const total = Math.max(1e-9, groups.reduce((a, g) => a + g.now, 0))
  const gone = groups.map((g) => g.now <= 0)
  const unit = Math.min(Math.sqrt((COVER * area.width * area.height) / Math.PI), area.height * 0.42, area.width * 0.42)
  const radius = groups.map((g, i) => (gone[i] ? GONE.r : Math.max(3, Math.sqrt(g.now / total) * unit)))
  const growth = groups.map((g) => (g.was > 0 ? g.now / g.was - 1 : null))

  const major = growth.filter((v, i): v is number => v !== null && !gone[i] && groups[i].now >= total * MINOR)
  const [low, high] = axis(major)
  // Room for the circles that stand highest and lowest.
  const widest = Math.max(...radius)
  const pad = Math.min(widest, area.height * 0.42)
  const fresh = radius.filter((_, i) => growth[i] === null)
  const lane = fresh.length ? 2 * Math.min(Math.max(...fresh), area.height * 0.16) + 8 : 0
  const top = area.y + lane + Math.min(pad, area.height * 0.42 - lane / 2)
  const under = gone.some(Boolean) ? GONE.lane : 0
  const bottom = area.y + area.height - under - pad
  const ordered = [...major].sort((a, b) => a - b)
  const quarter = (q: number) => ordered[Math.round(q * (ordered.length - 1))] ?? 0
  const [mid, wide] = [quarter(0.5), Math.max(0.01, quarter(0.75) - quarter(0.25))]
  const bend = (v: number) => Math.asinh((v - mid) / wide)
  // The few far off the rest have a strip of their own at the end of the axis, where the largest change still stands furthest out.
  const [lowest, highest] = [Math.min(low, ...major), Math.max(high, ...major)]
  const strip = (on: boolean) => (on ? (bottom - top) * STRIP : 0)
  const [floor, roof] = [bottom - strip(lowest < low), top + strip(highest > high)]
  const yOf = (v: number) => {
    if (v > high) return highest > high ? roof - Math.min(1, Math.log1p(v - high) / Math.log1p(highest - high)) * (roof - top) : top
    if (v < low) return lowest < low ? floor + Math.min(1, Math.log1p(low - v) / Math.log1p(low - lowest)) * (bottom - floor) : bottom
    return floor - ((bend(v) - bend(low)) / (bend(high) - bend(low))) * (floor - roof)
  }

  const sizes = groups.filter((_, i) => !gone[i]).map((g) => g.now)
  const roots = sizes.length ? sizes.map(Math.sqrt) : [0]
  const [least, most] = [Math.min(...roots), Math.max(...roots)]
  // Groups of nearly one size keep together in the middle: spread over the whole width they would look far apart.
  const ratio = (most / Math.max(1e-9, least)) ** 2
  const spread = Math.min(1, Math.max(0.35, (ratio - 1) / (SIZED - 1)))
  const edge = Math.min(widest, area.width * 0.42)
  const side = edge + ((1 - spread) * (area.width - 2 * edge)) / 2
  const xOf = (now: number) => (most - least < 1e-9 ? area.x + area.width / 2 : area.x + side + ((Math.sqrt(now) - least) / (most - least)) * (area.width - 2 * side))
  const newY = area.y + (lane - 8) / 2
  const goneY = area.y + area.height - under / 2
  const step = Math.min(120, (area.width - 2 * GONE.r) / Math.max(1, gone.filter(Boolean).length))
  let left = area.x + GONE.r + 2 - step
  const circles = groups.map((g, i) => (gone[i] ? { x: (left += step), y: goneY, r: radius[i] } : { x: xOf(g.now), y: growth[i] === null ? newY : yOf(growth[i]!), r: radius[i] }))

  const sorted = [...sizes].sort((a, b) => a - b)
  const half = Math.floor(sorted.length / 2)
  const middle = sorted.length < MIDDLE ? null : xOf(sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2)

  // Zero first, then outward the round changes that have room, then those between.
  const yTicks: SplitLayout["yTicks"] = [{ y: yOf(0), value: 0, kind: "value" }]
  for (const [sign, values] of [[1, ROUND], [-1, ROUND], [1, BETWEEN], [-1, BETWEEN]] as const)
    for (const v of values) {
      const y = yOf(sign * v)
      if (sign * v <= highest + 1e-9 && sign * v >= lowest - 1e-9 && yTicks.every((k) => Math.abs(k.y - y) >= (small ? 24 : 40))) yTicks.push({ y, value: sign * v, kind: "value" })
    }
  yTicks.sort((a, b) => b.y - a.y)
  // An edge is named when something stands beyond it.
  if (growth.some((v, i) => v !== null && !gone[i] && v < lowest - 1e-9)) {
    while (yTicks.length && yOf(lowest) - yTicks[0].y < 18) yTicks.shift()
    yTicks.unshift({ y: yOf(lowest), value: lowest, kind: "below" })
  }
  if (growth.some((v) => v !== null && v > highest + 1e-9)) {
    while (yTicks.length && yTicks[yTicks.length - 1].y - yOf(highest) < 18) yTicks.pop()
    yTicks.push({ y: yOf(highest), value: highest, kind: "beyond" })
  }
  if (lane) yTicks.push({ y: newY, value: 0, kind: "new" })
  if (under) yTicks.unshift({ y: goneY, value: 0, kind: "gone" })
  const xTicks: SplitLayout["xTicks"] = []
  if (sizes.length > 1 && most - least > 1e-9) {
    const [from, to] = [least ** 2, most ** 2]
    const across = tickStep(to - from, small ? 3 : 5)
    for (let v = Math.ceil(from / across) * across; v <= to + 1e-9; v += across)
      if (!xTicks.length || xOf(v) - xTicks[xTicks.length - 1].x > 64) xTicks.push({ x: xOf(v), value: v })
  }
  return { circles, growth, gone, labels: placeLabels(circles, growth, names, area, yOf(0), middle, small), zero: yOf(0), middle, sized: most ** 2 >= least ** 2 * SIZED, xTicks, yTicks, area, top: area.y + lane }
}

/**
 * The ends of the growth axis. A few things far off the rest do not stretch it: they stand on
 * in a strip beyond its ends, and the rest get the height.
 */
function axis(changes: number[]): [number, number] {
  const sorted = [...changes].sort((a, b) => a - b)
  const at = (q: number) => sorted[Math.round(q * (sorted.length - 1))] ?? 0
  const spread = Math.max(0.02, at(0.75) - at(0.25))
  const [floor, roof] = [at(0.25) - FENCE.spreads * spread, at(0.75) + FENCE.spreads * spread]
  const inside = sorted.filter((v) => v >= floor && v <= roof)
  const few = sorted.length >= 8 && sorted.length - inside.length <= sorted.length * FENCE.share
  const used = few ? inside : sorted
  const [from, to] = [Math.min(-0.02, ...used), Math.max(0.02, ...used)]
  if (!few) return [from, to]
  // A gap between the edge and the last thing on the axis, never past the first outlier.
  const gap = (to - from) * 0.12
  const [below, above] = [sorted.filter((v) => v < floor), sorted.filter((v) => v > roof)]
  return [below.length ? Math.max(from - gap, ...below) : from, above.length ? Math.min(to + gap, ...above) : to]
}

/** How many others each circle nearly hides: smaller circles are drawn over larger ones. */
export function hides(circles: Circle[], gone: boolean[]): number[] {
  const count = circles.map(() => 0)
  circles.forEach((c, i) => {
    if (gone[i]) return
    const over = circles.map((_, k) => k).filter((k) => k !== i && !gone[k] && (circles[k].r < c.r || (circles[k].r === c.r && k > i)) && Math.hypot(circles[k].x - c.x, circles[k].y - c.y) < 0.4 * c.r && circles[k].r > 0.7 * c.r)
    // Under several, it counts once: at the one on top.
    if (over.length) count[over.reduce((best, k) => (circles[k].r <= circles[best].r ? k : best))]++
  })
  return count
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
    const [wide, width12] = [textWidth(names[i], 14), textWidth(names[i], 12)]
    const across = Math.max(area.x + width12 / 2, Math.min(area.x + area.width - width12 / 2, c.x))
    // The middle of the name: in the circle, its middle first and then where no circle on top covers it; else below, above, right or left of it.
    const within = [0, 0.3, -0.3, 0.55, -0.55].map((k) => k * c.r).filter((dy) => 2 * Math.sqrt(c.r ** 2 - (Math.abs(dy) + (dy === 0 ? 0 : 7)) ** 2) > wide + 10)
    const spots = [
      ...within.map((dy) => ({ x: c.x, y: c.y + dy, inside: true })),
      { x: across, y: c.y + c.r + 9, inside: false },
      { x: across, y: c.y - c.r - 9, inside: false },
      { x: c.x + c.r + 5 + width12 / 2, y: c.y, inside: false },
      { x: c.x - c.r - 5 - width12 / 2, y: c.y, inside: false },
    ]
    for (const { x, y, inside } of spots) {
      const width = inside ? wide : width12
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

/**
 * Where the things outside go when one group opens: straight away from it, off the screen, as
 * if the view moved into the group, and small, to leave the headline readable. `at` holds their places in the level the group stands in.
 */
export function pushedOut(at: Circle[], center: Circle, distance: number): Circle[] {
  return at.map((c, i) => {
    const [dx, dy] = [c.x - center.x, c.y - center.y]
    const l = Math.hypot(dx, dy)
    // One that lies right on the group has no direction of its own.
    const [ux, uy] = l > 1 ? [dx / l, dy / l] : [Math.cos(i * 2.4), Math.sin(i * 2.4)]
    return { x: center.x + ux * (distance + l), y: center.y + uy * (distance + l), r: c.r / 2 }
  })
}

/** enter: the circles grow in place. split: another level, or into a group and out again. fit: a resize. */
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
