import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, type Sprung } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the coil moves: one tape of days. Its first part may lie flat, the rest is rolled up; pulling it sideways
// rolls it out, and another number of days to a turn winds it tighter or looser.

export type CoilFrame = { plot: Rect; small: boolean }
/** Where a step stands: the foot of its bar, which way the bar points (0 up), and its size. */
export type CoilBar = Point & { turn: number; width: number; height: number }

const WIND = 2 * Math.PI

export class CoilEngine implements CanvasEngine {
  /** How many steps lie flat: 0 all rolled up, the last step all rolled out. */
  private readonly flat: Sprung
  /** Steps in one turn; between two whole ones while it winds. */
  private readonly per: Sprung
  /** Where the tape goes when the hand lets go. */
  out: boolean
  private held = false
  private readonly clock = new Clock()
  readonly last: number

  constructor(
    private readonly values: readonly number[],
    private length: number,
    public frame: CoilFrame,
    opens: boolean
  ) {
    this.last = values.length - 1
    this.out = false
    this.flat = { at: opens ? this.last : 0, v: 0 }
    this.per = { at: length, v: 0 }
  }
  resize(frame: CoilFrame) {
    this.frame = frame
  }
  /** Winds the tape so that a turn holds so many steps. */
  wind(length: number) {
    this.length = length
    this.out = false
  }
  roll(out: boolean) {
    this.out = out
  }

  /** How far it is rolled out, 0–1. */
  get open() {
    return clamp(this.flat.at / this.last, 0, 1)
  }
  /** Rolled up and wound to a whole number: the turns can be read. */
  get wound() {
    return this.open < 0.02 && Math.abs(this.per.at - this.length) < 0.03
  }
  private geometry() {
    const { plot, small } = this.frame
    const u = this.open
    const outer = Math.min(plot.height / 2 - (small ? 4 : 10), plot.width * 0.46)
    const inner = outer * 0.16
    // The outermost bars need room too: one more turn than there is.
    const gap = (outer - (small ? 13 : 22) - inner) / (this.last / this.per.at + 1)
    const radius = (i: number) => inner + (gap * (this.last - i)) / this.per.at
    const wide = plot.width / (this.last + 2)
    const foot = lerp(plot.y + plot.height / 2 - radius(0), plot.y + plot.height - (small ? 20 : 30), u)
    return { u, gap, radius, wide, foot, x: lerp(plot.x + plot.width / 2, plot.x + plot.width - wide, u ** 1.2), middle: foot + radius(this.flat.at), high: lerp(gap * 0.92, plot.height - (small ? 34 : 52), u ** 2) }
  }
  /** A point of the tape, `i` steps from its start. */
  at(i: number, g = this.geometry()): Point & { turn: number } {
    if (i <= this.flat.at) return { x: g.x - (this.flat.at - i) * g.wide, y: g.foot, turn: 0 }
    const turn = ((i - this.flat.at) / this.per.at) * WIND
    const r = g.radius(i)
    return { x: g.x + Math.sin(turn) * r, y: g.middle - Math.cos(turn) * r, turn }
  }
  tape(): Point[] {
    const g = this.geometry()
    return Array.from({ length: this.last * 10 + 1 }, (_, i) => this.at(i / 10, g))
  }
  bars(most: number): CoilBar[] {
    const g = this.geometry()
    // Every rolled-up bar is as wide as the innermost has room for: a wider one further out would look like more.
    const round = Math.min(g.wide * 0.7, (g.radius(this.last) * WIND * 0.82) / this.per.at)
    const even = lerp(round, g.wide * 0.7, clamp(g.u * 6, 0, 1))
    return this.values.map((v, i) => {
      const p = this.at(i, g)
      return { ...p, width: Math.max(1.5, lerp(even, round, clamp((i - this.flat.at) / 3, 0, 1))), height: Math.max(1, (v / most) * lerp(g.high, g.gap * 0.92, clamp((i - this.flat.at) / 3, 0, 1))) }
    })
  }
  /** The middle of the coil, where the newest step lies closest. */
  get center(): Point & { radius: number } {
    const g = this.geometry()
    return { x: g.x, y: g.middle, radius: g.radius(this.last) }
  }
  /** Around the rim, over the place of a step in the first turn. */
  rim(i: number): Point & { turn: number } {
    const g = this.geometry()
    const { turn } = this.at(i, g)
    const r = g.radius(i) + g.gap * 0.95 + (this.frame.small ? 7 : 12)
    return { x: g.x + Math.sin(turn) * r, y: g.middle - Math.cos(turn) * r, turn }
  }

  grab() {
    this.held = true
    this.flat.v = 0
  }
  /** Pulled to the right the tape rolls out, back it rolls up. */
  drag(by: number, dt = 1 / 60) {
    const step = (by * this.last) / (this.frame.plot.width * 0.45)
    this.flat.at = clamp(this.flat.at + step, 0, this.last)
    this.flat.v = lerp(this.flat.v, step / dt, 0.4)
  }
  /** Lets go; true when it stays out. */
  drop(): boolean {
    this.held = false
    this.out = this.flat.at + this.flat.v * 0.25 > this.last / 2
    this.flat.v = clamp(this.flat.v, -4 * this.last, 4 * this.last)
    return this.out
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const winds = pull(this.per, this.length, dt, 26, 9, 0.002)
    if (this.held) return winds
    const rolls = pull(this.flat, this.out ? this.last : 0, dt, 22, 8.5, 0.02)
    this.flat.at = clamp(this.flat.at, 0, this.last)
    return rolls || winds
  }
  settle() {
    this.per.at = this.length
    this.per.v = this.flat.v = 0
    if (!this.held) this.flat.at = this.out ? this.last : 0
  }

  /** The step whose bar is under a point, a little room around thin ones included. */
  hit(p: Point, bars: readonly CoilBar[]): number | null {
    let best: { i: number; off: number } | null = null
    bars.forEach((b, i) => {
      const [dx, dy] = [p.x - b.x, p.y - b.y]
      const along = dx * Math.cos(b.turn) + dy * Math.sin(b.turn)
      const up = dx * Math.sin(b.turn) - dy * Math.cos(b.turn)
      const off = Math.hypot(Math.max(0, Math.abs(along) - b.width / 2), Math.max(0, -up, up - b.height))
      if (off < 14 && (!best || off < best.off)) best = { i, off }
    })
    return best === null ? null : (best as { i: number }).i
  }
}
