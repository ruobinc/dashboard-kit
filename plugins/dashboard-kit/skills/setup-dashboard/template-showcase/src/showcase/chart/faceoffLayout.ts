import { UI_MOTION, type LookMotion } from "../looks.ts"
import type { Win } from "../data/versus.ts"
import { textWidth, type Rect } from "./layout.ts"
import { EASES } from "./morph.ts"

// The face-off's geometry and its moves, as pure numbers (FaceoffChart.tsx draws them). Bars
// grow out from a center spine that holds the row names; under them, one dot per day or
// month lies on its winner's side. Both sides share one scale.

export type Bar = { x: number; y: number; w: number; h: number }
export type FaceoffFrame = {
  /** Bars by side, then row. */
  bars: [Bar[], Bar[]]
  /** One per day or month of the period; `o`: its opacity (a tie, or a day nobody had, shows no dot). */
  dots: { x: number; y: number; o: number }[]
  /** How far the center line is pushed from the middle. */
  shift: number
}
export type FaceoffLayout = FaceoffFrame & {
  center: number
  spine: Rect
  /** The hover area of each row, across both halves. */
  rows: Rect[]
  dotSize: number
  /** Distance between dots. */
  gap: number
  /** Lines of dots in the strip. */
  lines: number
  /** Middle of the strip of dots, and the outer edges its two counts sit on. */
  strip: { y: number; left: number; right: number }
  ticks: { side: 0 | 1; x: number; y: number; value: number }[]
}

const EDGE = 24
const TICKS = 20

/** A round step (1, 2 or 5 × 10ⁿ) that puts at most `count` ticks up to `max`. */
export function tickStep(max: number, count: number): number {
  if (!(max > 0)) return 1
  const raw = max / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  return ([1, 2, 5, 10].find((m) => m * power >= raw - 1e-9) ?? 10) * power
}

export function layoutFaceoff({ values, names, wins, steps, plot, labelWidth = 0 }: { values: [number[], number[]]; names: string[]; wins: Win[]; steps: string[]; plot: Rect; /** Width of the label in the middle of the strip. */ labelWidth?: number }): FaceoffLayout {
  const small = plot.height < 300 || plot.width < 600
  const edge = plot.width < 900 ? 12 : EDGE
  const center = plot.x + plot.width / 2
  const nameWidth = Math.max(...names.map((n) => textWidth(n, small ? 12 : 14)))
  const half = Math.min(plot.width * 0.13, Math.max(small ? 34 : 52, nameWidth / 2 + 14))
  const upright = plot.width < 600 && plot.height > 300
  const stripHeight = upright ? 48 : small ? 26 : 56
  const top = plot.y + (small ? 2 : 12)
  const room = plot.height - (top - plot.y) - stripHeight - TICKS
  const pitch = Math.min(88, room / names.length)
  const start = top + (room - pitch * names.length) / 2
  const height = pitch * (small ? 0.7 : 0.62)
  const length = center - half - 6 - plot.x - edge
  const max = Math.max(1e-9, ...values[0], ...values[1])
  const y = (row: number) => start + row * pitch + (pitch - height) / 2
  const inner = [center - half - 6, center + half + 6]
  const bars = [0, 1].map((side) =>
    names.map((_, row) => {
      const w = (Math.max(0, values[side][row] ?? 0) / max) * length
      return { x: side === 0 ? inner[0] - w : inner[1], y: y(row), w, h: height }
    })
  ) as [Bar[], Bar[]]
  const step = tickStep(max, Math.max(1, Math.min(4, Math.floor(length / 56))))
  const tickY = start + pitch * names.length + 14
  const ticks = [0, 1].flatMap((side) =>
    // The spine is zero: a tick of its own would stand there twice.
    Array.from({ length: Math.floor(max / step + 1e-9) }, (_, i) => ({ side: side as 0 | 1, value: (i + 1) * step, y: tickY, x: inner[side] + (side === 0 ? -1 : 1) * (((i + 1) * step) / max) * length }))
  )
  // The strip of dots: each side fills outward from the spine in time order; the counts sit at the outer edges.
  const count = small ? 40 : 72
  /** How far the dots start outside the bars' inner ends, so the label never covers one. */
  const clear = Math.max(0, labelWidth / 2 + 4 - (half + 6))
  // Too many days for one line of dots a finger or an eye can tell apart: up to three lines.
  const gapOf = (lines: number) => Math.min(20, stripHeight / lines, (length - count - clear) / Math.max(1, Math.ceil(steps.length / lines)))
  const lines = [1, 2, 3].reduce((best, n) => (gapOf(best) < 8 && gapOf(n) > gapOf(best) ? n : best), 1)
  const gap = gapOf(lines)
  const stripY = plot.y + plot.height - stripHeight / 2
  const used: [number, number] = [0, 0]
  const byStep = new Map(wins.map((w) => [w.step, w]))
  const dots = steps.map((s) => {
    const side = byStep.get(s)?.winner ?? null
    if (side === null) return { x: center, y: stripY, o: 0 }
    const k = used[side]++
    const out = clear + (Math.floor(k / lines) + 0.5) * gap
    return { x: side === 0 ? inner[0] - out : inner[1] + out, y: stripY + ((k % lines) - (lines - 1) / 2) * gap, o: 1 }
  })
  return {
    bars,
    dots,
    shift: 0,
    center,
    spine: { x: center - half, y: start - 6, width: 2 * half, height: pitch * names.length + 12 },
    rows: names.map((_, row) => ({ x: plot.x, y: start + row * pitch, width: plot.width, height: pitch })),
    dotSize: Math.min(gap * 0.72, 13),
    gap,
    lines,
    strip: { y: stripY, left: plot.x + edge, right: plot.x + plot.width - edge },
    ticks,
  }
}

/** The shown dot nearest to a point, at most a finger away; null without one. */
export function nearestDot(dots: FaceoffFrame["dots"], x: number, y: number, reach = 24): number | null {
  let best: number | null = null
  let least = reach
  dots.forEach((d, i) => {
    const far = Math.hypot(d.x - x, d.y - y)
    if (d.o > 0 && far <= least) [best, least] = [i, far]
  })
  return best
}

/** enter: once, on opening. swap: another opponent. rows: another breakdown. fit: a resize. */
export type FaceoffMove = "enter" | "swap" | "rows" | "fit"

/** Another breakdown: the old bars go back into the spine, then the new ones come out. */
const RETRACT_MS = 200
const EXTEND_MS = 420
const ENTER_MS = 1100
/** The winner's push on the center line, as a share of the width, and at most this many px. */
const PUSH = { share: 0.03, max: 40 }

export const moveMs = (move: FaceoffMove, motion: LookMotion) =>
  move === "rows" ? RETRACT_MS + EXTEND_MS : move === "enter" ? ENTER_MS : move === "swap" ? motion.ms + 100 : UI_MOTION.ms

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** A bar of no length, at the spine end it grows from. */
const closed = (b: Bar, side: number): Bar => ({ ...b, x: side === 0 ? b.x + b.w : b.x, w: 0 })

/**
 * Where everything is `elapsed` ms into a move. A row never turns into a row of another
 * breakdown (a product is not a weekday): those bars close and new ones open. `lead`: the
 * side that is ahead, which pushes the center line toward the other.
 */
export function faceoffFrame(from: FaceoffFrame, to: FaceoffLayout, move: FaceoffMove, elapsed: number, motion: LookMotion, lead: 0 | 1): FaceoffFrame {
  const total = moveMs(move, motion)
  if (elapsed >= total) return { bars: to.bars, dots: to.dots, shift: 0 }
  const ease = EASES[move === "fit" ? UI_MOTION.ease : motion.ease]
  const n = Math.max(1, to.bars[0].length)
  /** Progress of row or dot `i` of `count`, one after another over the first `stagger` of the move. */
  const at = (time: number, ms: number, i: number, count: number, stagger: number, curve = ease) => {
    const q = clamp((time / ms - (i / Math.max(1, count)) * stagger) / (1 - stagger))
    return q === 0 ? 0 : q === 1 ? 1 : curve(q)
  }
  const barMix = (a: Bar, b: Bar, k: number): Bar => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: Math.max(0, mix(a.w, b.w, k)), h: mix(a.h, b.h, k) })
  let bars: [Bar[], Bar[]]
  if (move === "rows" && elapsed < RETRACT_MS) {
    const k = clamp(elapsed / RETRACT_MS) ** 2
    bars = from.bars.map((side, s) => side.map((b) => barMix(b, closed(b, s), k))) as [Bar[], Bar[]]
  } else if (move === "rows" || move === "enter") {
    const time = move === "rows" ? elapsed - RETRACT_MS : elapsed
    const ms = move === "rows" ? EXTEND_MS : ENTER_MS
    // A bar grows from the spine, so its inner end stays put even when the curve overshoots.
    bars = to.bars.map((side, s) =>
      side.map((b, i) => {
        const w = b.w * at(time, ms, i, n, 0.3)
        return { ...b, x: s === 0 ? b.x + b.w - w : b.x, w }
      })
    ) as [Bar[], Bar[]]
  } else {
    bars = to.bars.map((side, s) => side.map((b, i) => barMix(from.bars[s][i] ?? closed(b, s), b, at(elapsed, total, i, n, move === "swap" ? 0.2 : 0)))) as [Bar[], Bar[]]
  }
  const dots = to.dots.map((d, i) => {
    const start = from.dots[i]
    const k = at(elapsed, total, i, to.dots.length, 0.4)
    if (move === "enter" || !start) return { x: d.x, y: mix(d.y - 60, d.y, k), o: d.o * clamp(k) }
    return { x: mix(start.x, d.x, k), y: mix(start.y, d.y, k), o: mix(start.o, d.o, clamp(k)) }
  })
  let shift = mix(from.shift, 0, ease(clamp(elapsed / total)))
  if (move === "enter") shift = -to.center * (1 - EASES.crisp(clamp(elapsed / (ENTER_MS * 0.6))))
  if (move === "swap") {
    // A push toward the smaller side, one swing back, then rest in the middle.
    const p = elapsed / total
    shift += (lead === 0 ? 1 : -1) * Math.min(PUSH.max, to.center * 2 * PUSH.share) * Math.sin(p * Math.PI * 2) * (1 - p) * 1.6
  }
  return { bars, dots, shift }
}
