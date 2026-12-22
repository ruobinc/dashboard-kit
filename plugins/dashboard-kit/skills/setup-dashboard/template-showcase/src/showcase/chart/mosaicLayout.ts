import { MOSAIC_MOTION, UI_MOTION, type LookMotion } from "../looks.ts"
import type { Rect } from "./layout.ts"
import { EASES, easeInOut } from "./morph.ts"

// Geometry and motion of the mosaic, pure. A frame holds shares, not pixels: the columns'
// widths add up to 1 and each column's colors add up to 1, so whatever is between two frames
// also fills the whole area. Changing the cut goes through the one state both cuts share:
// every column at the overall mix, where the seams vanish and the columns can be cut anew
// unseen. A color's area is its amount all the way.

export type Column = {
  /** Share of the area's width. */
  w: number
  /** Per series: where its color starts from the bottom, and its height, as shares of the column. */
  base: number[]
  share: number[]
  /** How far apart the columns stand (0: no seam, 1: apart), and how far they have risen (0 to 1). */
  gap: number
  rise: number
}
export type MosaicFrame = Column[]

const GAP = 3
const total = (values: number[]) => values.reduce((a, b) => a + b, 0)

function column(w: number, values: number[], lit: number): Column {
  const all = total(values)
  const share = values.map((v) => (all > 0 ? v / all : 0))
  // The lit series stands on the baseline, where its columns can be compared.
  const order = share.map((_, i) => i).sort((a, b) => Number(b === lit) - Number(a === lit) || a - b)
  const base = share.map(() => 0)
  let up = 0
  for (const s of order) {
    base[s] = up
    up += share[s]
  }
  return { w, base, share, gap: 1, rise: 1 }
}

/** The widest share an opened column takes. */
const OPEN = 0.6

/** The columns of one cut. `lit`: the series on the baseline (−1: none). `open`: the widened column (−1: none). */
export function mosaicFrame(groups: number[][], { lit = -1, open = -1 }: { lit?: number; open?: number } = {}): MosaicFrame {
  const sums = groups.map(total)
  const all = total(sums) || 1
  const widens = open >= 0 && open < groups.length && sums[open] / all < OPEN
  const rest = widens ? all - sums[open] : all
  return groups.map((values, k) => column(!widens ? sums[k] / all : k === open ? OPEN : (sums[k] / rest) * (1 - OPEN), values, lit))
}

/** The same columns at the overall mix, without seams: every cut of a total looks the same here. */
export function levelled(frame: MosaicFrame, groups: number[][], lit = -1): MosaicFrame {
  const overall = column(1, groups[0].map((_, s) => total(groups.map((g) => g[s]))), lit)
  return frame.map((c) => ({ ...c, base: overall.base, share: overall.share, gap: 0, rise: 1 }))
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const between = (a: Column, b: Column, t: number): Column => ({
  w: lerp(a.w, b.w, t),
  base: b.base.map((v, s) => lerp(a.base[s], v, t)),
  share: b.share.map((v, s) => lerp(a.share[s], v, t)),
  gap: lerp(a.gap, b.gap, t),
  rise: lerp(a.rise, b.rise, t),
})

/** enter: the first view rises. cut: another scene. glide: the same cut, a color lit or a column opened. */
export type MosaicMove = "enter" | "cut" | "glide"

export const mosaicMs = (move: MosaicMove, motion: LookMotion) => (move === "enter" ? MOSAIC_MOTION.entrance.ms : move === "cut" ? MOSAIC_MOTION.level + motion.ms : UI_MOTION.ms)

/** The columns `elapsed` ms into a move. `level`: the new cut at the overall mix (cut only). */
export function mosaicAt(from: MosaicFrame, to: MosaicFrame, level: MosaicFrame, move: MosaicMove, elapsed: number, motion: LookMotion): MosaicFrame {
  if (elapsed >= mosaicMs(move, motion)) return to
  /** A column's own way: the first starts at once, the last `stagger` of the time later. */
  const own = (k: number, t: number, stagger: number) => Math.min(1, Math.max(0, (t - (k / Math.max(1, to.length - 1)) * stagger) / (1 - stagger)))
  if (move === "enter") {
    const { ms, stagger, ease } = MOSAIC_MOTION.entrance
    return to.map((c, k) => ({ ...c, rise: EASES[ease](own(k, elapsed / ms, stagger)) }))
  }
  if (move === "glide") return to.map((c, k) => between(from[k] ?? c, c, EASES[UI_MOTION.ease](elapsed / UI_MOTION.ms)))
  // The old columns level out; only then, unseen, the new ones take their place.
  if (elapsed < MOSAIC_MOTION.level) {
    const t = easeInOut(elapsed / MOSAIC_MOTION.level)
    const mix = level[0]
    return from.map((c) => between(c, { ...c, base: mix.base, share: mix.share, gap: 0, rise: 1 }, t))
  }
  return to.map((c, k) => between(level[k], c, EASES[motion.ease](own(k, (elapsed - MOSAIC_MOTION.level) / motion.ms, MOSAIC_MOTION.stagger))))
}

export type Cell = { x: number; y: number; w: number; h: number; rx: number }

/** The frame in pixels: per column, per series. */
export function mosaicCells(frame: MosaicFrame, area: Rect): Cell[][] {
  let left = area.x
  return frame.map((c) => {
    const x = left
    const width = c.w * area.width
    left += width
    const gap = Math.min(GAP, width / 3) * Math.max(0, Math.min(1, c.gap))
    // Without seams the neighbors overlap by a hair, or the stage would shine through.
    const over = 0.7 * (1 - Math.max(0, Math.min(1, c.gap)))
    const height = area.height * Math.max(0, c.rise)
    return c.share.map((share, s) => {
      const h = Math.max(0, share) * height
      return {
        x: x + gap / 2,
        y: area.y + area.height - Math.max(0, c.base[s]) * height - h + gap / 2 - over,
        w: Math.max(0, width - gap + over),
        h: Math.max(0, h - Math.min(gap, h / 2) + over),
        rx: gap,
      }
    })
  })
}
