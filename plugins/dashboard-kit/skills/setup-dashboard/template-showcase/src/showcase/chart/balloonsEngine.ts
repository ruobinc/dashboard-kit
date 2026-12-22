import type { Rect } from "./layout"
import { clamp, Clock, hash, pull, type Sprung } from "./spring.ts"

// The balloons: each hangs on a string that is as long as its value. One at a time can be pulled up or
// let down to try another value; it never bursts, but trembles where nothing has been before.

export type BalloonsFrame = {
  /** The middle of the first balloon, and the distance to the next. */
  x: number
  slot: number
  floor: number
  /** Room for the strings. */
  height: number
  radius: number
}

export function balloonsFrame(plot: Rect, count: number): BalloonsFrame {
  const slot = plot.width / count
  const radius = Math.min(slot * 0.4, plot.height * 0.14, 64)
  const floor = plot.y + plot.height - (plot.height < 330 ? 22 : 32)
  return { x: plot.x + slot / 2, slot, floor, height: floor - plot.y - radius * 2.5, radius }
}

export class Balloon {
  /** Length of the string. */
  long: Sprung = { at: 0, v: 0 }
  /** Leaning sideways. */
  lean: Sprung = { at: 0, v: 0 }
  /** Wide and flat above 0, long and thin below. */
  squash: Sprung = { at: 0, v: 0 }
  /** Tried growth: 0.2 = 20% more than now. */
  growth = 0
  /** Growth it moves to by itself. */
  goal: number | null = null
  /** Seconds until it rises for the first time. */
  wait: number
  readonly now: number
  constructor(now: number, wait: number) {
    this.now = now
    this.wait = wait
  }
  get value() {
    return this.now * (1 + this.growth)
  }
}

export class BalloonsEngine {
  readonly balloons: Balloon[]
  frame: BalloonsFrame
  /** The one that is tried. */
  tried: number | null = null
  /** Held down without moving: it fills. */
  private filling = false
  private holding = false
  /** The largest growth seen in the data: past it, the balloon trembles. */
  private readonly seen: number
  /** The value at the top of the strings' room. */
  private top: number
  private age = 0
  private readonly clock = new Clock()
  /** Called when the tried value changes by itself. */
  onChange: () => void = () => {}

  constructor(frame: BalloonsFrame, values: readonly number[], seen: number) {
    this.frame = frame
    this.seen = seen
    this.top = Math.max(...values) * 1.06
    this.balloons = values.map((v, i) => {
      const b = new Balloon(v, 0.08 * i)
      b.lean.v = (hash(i) - 0.5) * 3
      return b
    })
  }

  /** The most a balloon can be tried at: a quarter above the largest. */
  most(i: number) {
    return (Math.max(...this.balloons.map((b) => b.now)) * 1.25) / Math.max(1e-9, this.balloons[i].now) - 1
  }
  long(value: number) {
    return (value / this.top) * this.frame.height
  }
  x(i: number) {
    return this.frame.x + i * this.frame.slot
  }
  /** Where the string ends and the balloon begins. */
  knot(i: number) {
    const b = this.balloons[i]
    return { x: this.x(i) + Math.sin(b.lean.at) * Math.min(this.frame.slot * 0.45, b.long.at * 0.5), y: this.frame.floor - b.long.at }
  }
  /** Only the length of the string says the value; the balloon swells just enough to be felt. */
  radius(i: number) {
    return this.frame.radius * (1 + 0.22 * Math.tanh(this.balloons[i].growth * 1.5))
  }
  middle(i: number) {
    const k = this.knot(i)
    return { x: k.x + Math.sin(this.balloons[i].lean.at * 0.5) * this.radius(i), y: k.y - this.radius(i) * 1.14 }
  }
  at(p: { x: number; y: number }): number | null {
    let best: number | null = null
    let near = Infinity
    this.balloons.forEach((_, i) => {
      const m = this.middle(i)
      const d = Math.hypot(p.x - m.x, p.y - m.y)
      if (d < Math.max(24, this.radius(i) + 6) && d < near) [best, near] = [i, d]
    })
    return best
  }

  /** Takes one; the others go back to what they are. */
  try(i: number | null) {
    if (this.tried !== i)
      this.balloons.forEach((b, k) => {
        if (k !== i && (b.growth !== 0 || b.goal !== null)) {
          b.goal = null
          b.growth = 0
          b.squash.v = 3
        }
      })
    this.tried = i
  }
  set(growth: number) {
    if (this.tried === null) return
    const b = this.balloons[this.tried]
    const before = b.value
    b.goal = null
    this.move(b, clamp(growth, -0.95, this.most(this.tried)), before)
  }
  /** Grows or shrinks to a value by itself. */
  goTo(i: number, growth: number) {
    this.try(i)
    this.balloons[i].goal = clamp(growth, -0.95, this.most(i))
  }
  /** Everything goes back to what it is, gliding. */
  back() {
    if (this.tried !== null) this.balloons[this.tried].goal = 0
  }
  /** A press: it stops where it is and gives a little. */
  poke(i: number) {
    this.balloons[i].goal = null
    this.balloons[i].squash.v = 2.6
    this.balloons[i].lean.v += (hash(i + this.age) - 0.5) * 5
  }
  private move(b: Balloon, growth: number, before = b.value) {
    b.growth = growth
    const own = this.balloons.indexOf(b)
    const [low, high] = [Math.min(before, b.value), Math.max(before, b.value)]
    // Those it passes are pushed aside.
    this.balloons.forEach((o, i) => {
      if (o === b || o.now <= low || o.now > high) return
      o.lean.v += (i < own ? -1 : 1) * 2.6
      o.squash.v += 2.4
      b.squash.v += 1.6
    })
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    this.age += dt
    let moving = this.filling
    const tried = this.tried === null ? null : this.balloons[this.tried]
    if (tried && this.filling) {
      this.move(tried, Math.min(this.most(this.tried!), tried.growth + (this.top * 0.09 * dt) / Math.max(1e-9, tried.now)))
      this.onChange()
    } else if (tried && tried.goal !== null && tried.wait <= 0) {
      const left = tried.goal - tried.growth
      const pace = (this.top * 0.16 * dt) / Math.max(1e-9, tried.now)
      this.move(tried, Math.abs(left) < pace ? tried.goal : tried.growth + Math.sign(left) * Math.min(pace, Math.max(pace * 0.25, Math.abs(left) * dt * 4)))
      if (tried.growth === tried.goal) tried.goal = null
      if (tried.growth === 0) this.tried = null
      this.onChange()
      moving = true
    }
    const top = Math.max(...this.balloons.map((b) => Math.max(b.now, b.value))) * 1.06
    this.top += (top - this.top) * Math.min(1, dt * 7)
    if (Math.abs(top / this.top - 1) > 0.001) moving = true
    this.balloons.forEach((b, i) => {
      if (b.wait > 0) {
        b.wait -= dt
        moving = true
        return
      }
      if (pull(b.long, this.long(b.value), dt, i === this.tried ? 260 : 70, i === this.tried ? 24 : 11)) moving = true
      if (pull(b.lean, 0, dt, 26, 2.8, 0.006)) moving = true
      if (pull(b.squash, 0, dt, 190, 8, 0.004)) moving = true
    })
    if (this.trembles) moving = true
    return moving
  }

  /** Held in place: it fills. */
  fill(i: number) {
    this.try(i)
    this.holding = this.filling = true
  }
  /** Pulled to a growth, with the finger at `x`. */
  pullTo(i: number, growth: number, x: number) {
    this.try(i)
    this.holding = true
    this.filling = false
    this.set(growth)
    this.balloons[i].lean.v += (x - this.knot(i).x) * 0.012
  }
  letGo() {
    this.holding = this.filling = false
  }
  /** The tried value lies far above anything the data has seen, and somebody is holding it. */
  get trembles() {
    return this.tried !== null && this.holding && this.balloons[this.tried].growth > this.seen
  }
  /** Sideways shaking of the tried balloon, in px. */
  shake() {
    if (!this.trembles) return 0
    return Math.sin(this.age * 58) * Math.min(4, 1.2 + (this.balloons[this.tried!].growth - this.seen) * 1.2)
  }

  settle() {
    this.balloons.forEach((b) => {
      if (b.goal !== null) b.growth = b.goal
      b.goal = null
      b.wait = 0
    })
    this.top = Math.max(...this.balloons.map((b) => Math.max(b.now, b.value))) * 1.06
    this.balloons.forEach((b) => {
      b.long = { at: this.long(b.value), v: 0 }
      b.lean = { at: 0, v: 0 }
      b.squash = { at: 0, v: 0 }
    })
    this.onChange()
  }
}
