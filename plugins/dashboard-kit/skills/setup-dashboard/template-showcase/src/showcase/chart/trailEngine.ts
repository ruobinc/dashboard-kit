import type { TrailThing } from "../data/trail"
import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, smooth, type Sprung } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the trails move. Every thing has a way: one place for each moment, to the right by its amount, up by its
// growth. One clock moves all of them, and the hand that pulls one thing along its way turns that clock.

export type TrailFrame = { /** Where the points may stand. */ area: Rect; small: boolean }
/** What the ways are drawn on: amounts by their root, growth by its logarithm, so that twice and half are as far. */
export type TrailScale = { x: (v: number) => number; y: (g: number) => number; amounts: [number, number]; growth: [number, number] }

/** Seconds from the first moment to the last: slow enough to follow one circle and read its headline. */
const RUN = 11
/** Seconds it stands at the first moment, so that the eye finds the one to follow. */
const WAIT = 1.4
/** A way that gets no further than this, in px, is no handle: the hand's way sideways turns the clock then. */
const SHORT = 150

export class TrailEngine implements CanvasEngine {
  /** The moment, between 0 and the last. */
  t: number
  ways: Point[][] = []
  scale!: TrailScale
  radius: (v: number) => number = () => 1
  held: number | null = null
  private running = false
  /** Seconds since it set off; below 0 it still stands. */
  private since = 0
  private lately: Sprung
  /** Where the clock goes, when it does not run. */
  private to: number
  private readonly clock = new Clock()
  readonly last: number

  constructor(
    private readonly things: readonly TrailThing[],
    private frame: TrailFrame,
    start: "end" | "run"
  ) {
    this.last = things[0].now.length - 1
    this.t = this.to = start === "end" ? this.last : 0
    this.lately = { at: this.t, v: 0 }
    this.running = start === "run"
    this.since = -WAIT
    this.lay()
  }

  resize(frame: TrailFrame) {
    this.frame = frame
    this.lay()
  }

  private lay() {
    const { area, small } = this.frame
    const amounts = this.things.flatMap((o) => o.now)
    const turns = this.things.flatMap((o) => o.now.map((v, i) => v / o.was[i]))
    const x1 = Math.sqrt(Math.max(...amounts))
    // Things of about the same size stay together: the left end is never more than half of the right one.
    const x0 = Math.min(Math.sqrt(Math.min(...amounts)), x1 * Math.SQRT1_2)
    // The line of "no change" is always there, with some room on either side.
    const [y0, y1] = [Math.min(Math.log(0.97), ...turns.map(Math.log)), Math.max(Math.log(1.03), ...turns.map(Math.log))]
    const most = clamp(Math.sqrt((area.width * area.height * 0.13) / this.things.length / Math.PI) * 1.5, small ? 10 : 16, Math.min(area.height * 0.13, area.width * 0.09, 58))
    this.radius = (v) => Math.max(small ? 5 : 7, (Math.sqrt(v) / x1) * most)
    const x = (v: number) => area.x + most + ((Math.sqrt(v) - x0) / Math.max(1e-9, x1 - x0)) * (area.width - 2 * most)
    const y = (g: number) => area.y + area.height - most - ((Math.log(1 + g) - y0) / (y1 - y0)) * (area.height - 2 * most)
    this.scale = { x, y, amounts: [x0 ** 2, x1 ** 2], growth: [Math.exp(y0) - 1, Math.exp(y1) - 1] }
    this.ways = this.things.map((o) => o.now.map((v, i) => ({ x: x(v), y: y(v / o.was[i] - 1) })))
  }

  /** Where a thing is now, how large, and its growth. */
  body(i: number): Point & { r: number; growth: number } {
    const k = Math.min(this.last - 1, Math.floor(this.t))
    const f = this.t - k
    const [a, b] = [this.ways[i][k], this.ways[i][k + 1]]
    const o = this.things[i]
    const now = lerp(o.now[k], o.now[k + 1], f)
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), r: this.radius(now), growth: now / lerp(o.was[k], o.was[k + 1], f) - 1 }
  }

  /** From the first moment to the last. */
  play() {
    this.t = this.to = 0
    this.running = true
    this.since = -WAIT
    this.lately = { at: 0, v: 0 }
  }
  /** Straight to a moment. */
  goto(moment: number) {
    this.running = false
    this.to = clamp(moment, 0, this.last)
  }

  private from = { t: 0, x: 0 }
  grab(i: number, p: Point) {
    this.held = i
    this.running = false
    this.from = { t: this.t, x: p.x }
    this.to = this.t
  }
  /** The place on the held thing's way that is nearest to the hand; a place close in time wins over one the way only crosses. */
  drag(p: Point) {
    if (this.held === null) return
    const way = this.ways[this.held]
    // How far it gets, not how long it is: a way that turns round one spot is a knot, not a handle.
    const [xs, ys] = [way.map((o) => o.x), way.map((o) => o.y)]
    const long = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
    if (long < SHORT) {
      this.to = clamp(this.from.t + ((p.x - this.from.x) / (this.frame.area.width * 0.4)) * this.last, 0, this.last)
      return
    }
    let best = Infinity
    for (let i = Math.max(0, Math.floor(this.t) - 3); i < Math.min(this.last, this.t + 3); i++) {
      const [a, b] = [way[i], way[i + 1]]
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const f = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      const off = Math.hypot(a.x + dx * f - p.x, a.y + dy * f - p.y) + Math.abs(i + f - this.t) * 5
      if (off < best) {
        best = off
        this.to = i + f
      }
    }
  }
  /** Let go: the clock comes to the nearest moment. */
  drop() {
    this.held = null
    this.to = Math.round(this.t)
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    if (this.running) {
      this.since += dt
      const k = clamp(this.since / RUN, 0, 1)
      // Gently off and gently in.
      this.t = this.last * lerp(k, smooth(k), 0.6)
      this.to = this.t
      this.lately = { at: this.t, v: 0 }
      if (this.t < this.last) return true
      this.running = false
      return false
    }
    const moving = pull(this.lately, this.to, dt, 190, 26, 0.003)
    this.t = clamp(this.lately.at, 0, this.last)
    return moving
  }
  settle() {
    if (this.running) this.to = this.last
    this.running = false
    this.t = this.to
    this.lately = { at: this.t, v: 0 }
  }

  /** The thing under a point; the chosen one first where circles overlap, then the smallest. */
  at(p: Point, chosen: number): number | null {
    let best: { i: number; score: number } | null = null
    this.things.forEach((_, i) => {
      const b = this.body(i)
      const off = Math.hypot(p.x - b.x, p.y - b.y)
      if (off > Math.max(20, b.r + 4)) return
      const score = Math.max(0, off - b.r) + (i === chosen ? -1000 : b.r * 0.2 + off * 0.1)
      if (!best || score < best.score) best = { i, score }
    })
    return best === null ? null : (best as { i: number }).i
  }
}
