import type { TrailThing } from "../data/trail"
import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, smooth, type Sprung } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the trails move. Every thing has a way: one place for each moment, to the right by its amount, up by its
// growth. One clock moves all of them, and the hand that pulls one thing along its way turns that clock.
// The view goes near to the chosen way when it is short, so that a small move can be read as well as a large one.

export type TrailFrame = { /** Where the points may stand. */ area: Rect; small: boolean }
/** What the ways are drawn on: amounts by their root, growth by its logarithm, so that twice and half are as far. */
export type TrailScale = { x: (v: number) => number; y: (g: number) => number; /** The amounts and growths in sight. */ amounts: [number, number]; growth: [number, number] }

/** Seconds from the first moment to the last: slow enough to follow one circle and read its headline. */
const RUN = 11
/** Seconds it stands at the first moment, so that the eye finds the one to follow. */
const WAIT = 1.4
/** A way that gets no further than this, in px, is no handle: the hand's way sideways turns the clock then. */
const SHORT = 150
/** How near the view goes at most, and the part of the area that the chosen way then fills. */
const NEAREST = 3.2
const FILLS = 0.52
/** How near a hand may bring it. */
export const CLOSEST = 8
/** How much of a pull past the edge the view follows. */
const SLACK = 0.25

export class TrailEngine implements CanvasEngine {
  /** The moment, between 0 and the last. */
  t: number
  ways: Point[][] = []
  /** The ways as they stand when everything is in sight. */
  private whole: Point[][] = []
  private flat!: { x: (v: number) => number; y: (g: number) => number; ax: (x: number) => number; ay: (y: number) => number }
  /** The thing the view goes near to; null for all of them. */
  private near: number | null = null
  /** Where a hand has moved the view to; null while it follows the chosen way. */
  private free: { z: number; x: number; y: number } | null = null
  private panning = false
  /** Zooming by the wheel: what is still to do (a logarithm) and the point that stays where it is. */
  private zooming: { left: number; at: Point } | null = null
  /** A hand has set how near the view is: it stays so, whichever circle is chosen. */
  zoomed = false
  /** The view: how near, and the place of the whole picture that stands in the middle. */
  private readonly view: { z: Sprung; x: Sprung; y: Sprung } = { z: { at: 1, v: 0 }, x: { at: 0, v: 0 }, y: { at: 0, v: 0 } }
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
    start: "end" | "run",
    chosen: number
  ) {
    this.near = chosen
    this.last = things[0].now.length - 1
    this.t = this.to = start === "end" ? this.last : 0
    this.lately = { at: this.t, v: 0 }
    this.running = start === "run"
    this.since = -WAIT
    this.lay()
    const all = this.aim(null)
    for (const k of ["z", "x", "y"] as const) this.view[k].at = all[k]
    this.look()
  }

  resize(frame: TrailFrame) {
    this.frame = frame
    this.letGo()
    this.lay()
    const to = this.aim(this.near)
    for (const k of ["z", "x", "y"] as const) this.view[k] = { at: to[k], v: 0 }
    this.look()
  }

  /** The view goes near to one thing's way, or back until all are in sight. */
  focus(i: number | null) {
    this.near = i
    this.letGo()
  }
  private letGo() {
    this.free = this.zooming = null
    this.zoomed = false
  }
  /** Nearer (or back) by the wheel, around the pointer; it takes a moment. */
  zoomBy(by: number, at: Point) {
    const left = (this.zooming?.left ?? 0) + Math.log(by)
    this.zooming = { left: clamp(left, -Math.log(this.zoom), Math.log(CLOSEST / this.zoom)), at }
  }
  /** Nearer (or back) at once, as under two fingers: the place that was at `from` goes to `to`. */
  zoomTo(by: number, to: Point, from: Point = to) {
    const { area } = this.frame
    const { z, x, y } = this.free ?? { z: this.view.z.at, x: this.view.x.at, y: this.view.y.at }
    const next = clamp(z * by, 1, CLOSEST)
    const [cx, cy] = [area.x + area.width / 2, area.y + area.height / 2]
    this.free = this.inside({ z: next, x: x + (from.x - cx) / z - (to.x - cx) / next, y: y + (from.y - cy) / z - (to.y - cy) / next })
    this.zoomed = true
    for (const k of ["z", "x", "y"] as const) this.view[k] = { at: this.free[k], v: 0 }
    // All in sight again: as if it had never been moved.
    if (next <= 1.001 && by < 1) this.focus(null)
    this.look()
  }
  /** The view moves with the hand, in px. Past the edge of the picture it follows less and comes back when let go. */
  pan(dx: number, dy: number) {
    const { view } = this
    const free = (this.free ??= { z: view.z.at, x: view.x.at, y: view.y.at })
    this.panning = true
    free.x -= dx / free.z
    free.y -= dy / free.z
    const edge = this.inside(free)
    view.z = { at: free.z, v: 0 }
    view.x = { at: lerp(edge.x, free.x, SLACK), v: 0 }
    view.y = { at: lerp(edge.y, free.y, SLACK), v: 0 }
    this.look()
  }
  endPan() {
    this.panning = false
    if (this.free) this.free = this.inside(this.free)
  }
  /** Whether a hand has moved the view. */
  get moved() {
    return this.free !== null
  }
  /** Never past the edge of the whole picture. */
  private inside({ z, x, y }: { z: number; x: number; y: number }) {
    const { area } = this.frame
    const within = (v: number, from: number, long: number) => clamp(v, from + long / z / 2, from + long - long / z / 2)
    return { z, x: within(x, area.x, area.width), y: within(y, area.y, area.height) }
  }
  get playing() {
    return this.running
  }
  /** How many times larger than the whole picture. */
  get zoom() {
    return this.view.z.at
  }
  private aim(i: number | null): { z: number; x: number; y: number } {
    if (this.free) return this.inside(this.free)
    const { area } = this.frame
    const middle = { z: 1, x: area.x + area.width / 2, y: area.y + area.height / 2 }
    if (i === null) return middle
    const [xs, ys] = [this.whole[i].map((o) => o.x), this.whole[i].map((o) => o.y)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const z = clamp(Math.min((area.width * FILLS) / Math.max(1, x1 - x0), (area.height * FILLS) / Math.max(1, y1 - y0)), 1, NEAREST)
    return this.inside({ z, x: (x0 + x1) / 2, y: (y0 + y1) / 2 })
  }
  /** Puts the ways and the scale where the view has them. */
  private look() {
    const { area } = this.frame
    const [z, vx, vy] = [this.view.z.at, this.view.x.at, this.view.y.at]
    const x = (v: number) => area.x + area.width / 2 + (v - vx) * z
    const y = (v: number) => area.y + area.height / 2 + (v - vy) * z
    const back = { x: (v: number) => (v - area.x - area.width / 2) / z + vx, y: (v: number) => (v - area.y - area.height / 2) / z + vy }
    const { flat } = this
    this.ways = this.whole.map((way) => way.map((o) => ({ x: x(o.x), y: y(o.y) })))
    this.scale = {
      x: (v) => x(flat.x(v)),
      y: (g) => y(flat.y(g)),
      amounts: [flat.ax(back.x(area.x)), flat.ax(back.x(area.x + area.width))],
      growth: [flat.ay(back.y(area.y + area.height)), flat.ay(back.y(area.y))],
    }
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
    const ax = (at: number) => clamp(x0 + ((at - area.x - most) / Math.max(1, area.width - 2 * most)) * (x1 - x0), x0, x1) ** 2
    const ay = (at: number) => Math.exp(y0 + ((area.y + area.height - most - at) / Math.max(1, area.height - 2 * most)) * (y1 - y0)) - 1
    this.flat = { x, y, ax, ay }
    this.whole = this.things.map((o) => o.now.map((v, i) => ({ x: x(v), y: y(v / o.was[i] - 1) })))
  }

  /** Where a thing is now, how large, and its growth. */
  body(i: number): Point & { r: number; growth: number } {
    const k = Math.min(this.last - 1, Math.floor(this.t))
    const f = this.t - k
    const o = this.things[i]
    const now = lerp(o.now[k], o.now[k + 1], f)
    return { ...this.place(i, this.t), r: this.radius(now), growth: now / lerp(o.was[k], o.was[k + 1], f) - 1 }
  }

  /** The place on a way at any time: a round line through all of its moments. */
  place(i: number, t: number): Point {
    const way = this.ways[i]
    const k = clamp(Math.floor(t), 0, this.last - 1)
    const f = t - k
    const [a, b, c, d] = [way[Math.max(0, k - 1)], way[k], way[k + 1], way[Math.min(this.last, k + 2)]]
    const at = (p: number, q: number, r: number, s: number) => q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))
    return { x: at(a.x, b.x, c.x, d.x), y: at(a.y, b.y, c.y, d.y) }
  }

  /** From the first moment to the last. */
  play(chosen: number) {
    this.focus(chosen)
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
  /** Let go: the clock comes to the nearest moment, or, `cancelled`, goes back to where the hand took hold. */
  drop(cancelled = false) {
    this.held = null
    this.to = Math.round(cancelled ? this.from.t : this.t)
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const turning = this.turn(dt)
    // The view stands still while the hand holds a circle.
    const going = this.held === null && !this.panning && this.go(dt)
    return turning || going
  }
  private go(dt: number): boolean {
    if (this.zooming) {
      const { left, at } = this.zooming
      const part = Math.abs(left) < 0.004 ? left : left * (1 - Math.exp(-dt * 16))
      this.zoomTo(Math.exp(part), at)
      if (this.zooming) this.zooming = part === left ? null : { left: left - part, at }
      return true
    }
    const to = this.aim(this.near)
    const moving = [pull(this.view.z, to.z, dt, 34, 11.5, 0.002), pull(this.view.x, to.x, dt, 34, 11.5, 0.1), pull(this.view.y, to.y, dt, 34, 11.5, 0.1)].some(Boolean)
    this.look()
    return moving
  }
  private turn(dt: number): boolean {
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
    if (this.held !== null || this.panning) return
    if (this.zooming) this.zoomTo(Math.exp(this.zooming.left), this.zooming.at)
    this.zooming = null
    const to = this.aim(this.near)
    for (const k of ["z", "x", "y"] as const) this.view[k] = { at: to[k], v: 0 }
    this.look()
  }

  /** The row on top that is kept for words while the view is near. */
  get head() {
    return clamp((this.zoom - 1) / 0.15, 0, 1) * (this.frame.small ? 14 : 22)
  }

  /** How much of a circle is in sight: 1 inside the area, 0 once its middle has left it. */
  inSight(b: Point & { r: number }): number {
    const { area } = this.frame
    return smooth(Math.min(b.x - area.x, area.x + area.width - b.x, b.y - area.y - this.head, area.y + area.height - b.y) / (b.r * 0.8))
  }

  /** The thing under a point; the chosen one first where circles overlap, then the smallest. */
  at(p: Point, chosen: number): number | null {
    let best: { i: number; score: number } | null = null
    this.things.forEach((_, i) => {
      const b = this.body(i)
      if (i !== chosen && this.inSight(b) < 0.5) return
      const off = Math.hypot(p.x - b.x, p.y - b.y)
      if (off > Math.max(20, b.r + 4)) return
      const score = Math.max(0, off - b.r) + (i === chosen ? -1000 : b.r * 0.2 + off * 0.1)
      if (!best || score < best.score) best = { i, score }
    })
    return best === null ? null : (best as { i: number }).i
  }
}
