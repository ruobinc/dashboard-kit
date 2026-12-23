import { CausesEngine } from "./causesEngine.ts"
import { clamp, pull, type Sprung } from "./spring.ts"

// The stepping stones: the open thing goes back to where it stood in the period before and hops to where it is
// now, one hop for each part: forward over the line for those that rose, back under it for those that fell. A
// part that is taken out is a hop less, so it lands somewhere else.

/** `start` and `size` in units of the measure; `size` keeps its sign. */
type Hop = { start: Sprung; size: Sprung }

const HOPS_PER_S = 2.1

export class HopsEngine extends CausesEngine {
  hops: Hop[] = []
  /** Hops done; below 0 the ball is still on its way to the start. */
  done = 0
  /** The ball is in the hand. */
  held = false
  /** px per unit, and where the period before is. */
  scale = 1
  zero = 0
  /** The line the hops go along. */
  line = 0
  /** The height of an arch, for every px of its width. */
  private rise = 0.6
  private cap = 1
  /** Room for a name beside an arch. */
  private label = 0

  /** The parts in the order of the hops: rises, the largest first; then falls, the smallest first. */
  get order() {
    return this.parts.map((_, i) => i).filter((i) => !this.out.has(i))
  }
  private start(part: number) {
    return this.order.filter((i) => i < part).reduce((s, i) => s + this.parts[i].written, 0)
  }
  protected lay(fresh: boolean) {
    const { stage, small } = this.frame
    const { parts } = this
    const rises = parts.filter((p) => p.written > 0).map((p) => p.written)
    const falls = parts.filter((p) => p.written < 0).map((p) => -p.written)
    const add = (list: number[]) => list.reduce((a, b) => a + b, 0)
    // The scale never changes while parts go in and out, so the way back to what is real can be seen.
    const [right, left] = [add(rises), Math.min(0, -add(falls))]
    const reach = { from: Math.min(0, add(rises) - add(falls), this.out.size > 0 ? left : 0), to: Math.max(1, right) }
    const pad = Math.min(stage.width * 0.12, small ? 44 : 110)
    this.scale = (stage.width - 2 * pad) / (reach.to - reach.from)
    this.zero = stage.x + pad - reach.from * this.scale
    this.label = small ? 32 : 46
    const [up, down] = [rises, falls].map((list) => Math.max(0, ...list) * this.scale)
    const top = small ? 18 : 30
    const room = stage.height - top - (up ? this.label : 14) - (down ? this.label : 14)
    this.cap = Math.min(stage.width * 0.24, Math.max(16, room / Math.max(1, Number(up > 0) + Number(down > 0))))
    const [high, low] = [up, down].map((w) => Math.min(this.cap, w * 0.6))
    const stretch = Math.min(1.6, room / Math.max(1, high + low))
    this.cap *= stretch
    this.rise = 0.6 * stretch
    this.line = stage.y + top + (up ? this.label : 14) + high * stretch + (room - (high + low) * stretch) / 2
    if (fresh) this.hops = parts.map((p, i) => ({ start: { at: this.start(i), v: 0 }, size: { at: p.written, v: 0 } }))
    this.done = fresh ? -0.6 : 0
    this.held = false
  }
  private to(part: number) {
    return { start: this.start(part), size: this.out.has(part) ? 0 : this.parts[part].written }
  }
  /** An arch: its two ends, and how far its top is above the line (below it for a fall). */
  arch(part: number) {
    const { start, size } = this.hops[part]
    const from = this.zero + start.at * this.scale
    const wide = size.at * this.scale
    return { from, to: from + wide, top: Math.sign(this.parts[part].written) * Math.min(this.cap, Math.abs(wide) * this.rise) }
  }
  /** Where the ball is after some hops. */
  ball(done = this.done) {
    const { order } = this
    if (order.length === 0) return { x: this.zero, y: this.line }
    const t = clamp(done, 0, order.length)
    const k = Math.min(order.length - 1, Math.floor(t))
    const { from, to, top } = this.arch(order[k])
    return { x: from + (to - from) * (t - k), y: this.line - top * Math.sin(Math.PI * (t - k)) }
  }
  /** How much of a part's hop is done, 0 to 1. */
  drawn(part: number) {
    return this.out.has(part) ? 0 : clamp(this.done - this.order.indexOf(part), 0, 1)
  }
  get ballRadius() {
    return this.thing === null ? 0 : Math.min(this.bodies[this.thing].field.r, this.frame.small ? 11 : 18)
  }
  protected bodyOf() {
    return { ...this.ball(), r: this.ballRadius }
  }
  onBall(p: { x: number; y: number }) {
    const b = this.ball()
    return this.thing !== null && Math.hypot(p.x - b.x, p.y - b.y) < this.ballRadius + 10
  }
  partAt(p: { x: number; y: number }) {
    // The narrowest arch under the point; a small one is as easy to press as a large one.
    let best: number | null = null
    let narrow = Infinity
    for (const i of this.order) {
      const { from, to, top } = this.arch(i)
      const wide = Math.max(9, Math.abs(to - from) / 2)
      const beyond = (this.line - p.y) * Math.sign(top || 1)
      if (beyond < -6 || ((p.x - (from + to) / 2) / wide) ** 2 + (beyond / Math.max(16, Math.abs(top) + 6)) ** 2 > 1.1 || wide >= narrow) continue
      best = i
      narrow = wide
    }
    return best
  }

  /** The ball goes along its way with the finger, to the point of it that is nearest. */
  follow(p: { x: number; y: number }) {
    this.held = true
    let best = this.done
    let near = Infinity
    for (let t = Math.max(0, this.done - 0.7); t <= Math.min(this.order.length, this.done + 0.7); t += 0.02) {
      const b = this.ball(t)
      const d = Math.hypot(b.x - p.x, b.y - p.y)
      if (d < near) [best, near] = [t, d]
    }
    this.done = best
  }
  /** Let go: the ball goes on to where the thing is now. */
  release() {
    this.held = false
  }
  /** Hops from the start once more. */
  again() {
    this.held = false
    this.done = 0
  }

  protected stepParts(dt: number) {
    let moving = false
    this.hops.forEach((h, i) => {
      const to = this.to(i)
      const rest = 0.4 / this.scale
      if (pull(h.start, to.start, dt, 120, 19, rest)) moving = true
      if (pull(h.size, to.size, dt, 120, 19, rest)) moving = true
    })
    if (!this.held && this.done < this.order.length) {
      this.done = Math.min(this.order.length, this.done + dt * (this.done < 0 ? 1 : HOPS_PER_S))
      moving = true
    }
    // The ball is where its way is, not on a spring behind it.
    if (this.done >= 0 && this.thing !== null) {
      const b = this.bodies[this.thing]
      const at = this.ball()
      const k = this.done < 0.1 ? Math.min(1, dt * 14) : 1
      Object.assign(b, { x: b.x + (at.x - b.x) * k, y: b.y + (at.y - b.y) * k, vx: 0, vy: 0 })
    }
    return moving
  }
  protected settleParts() {
    this.hops.forEach((h, i) => {
      const to = this.to(i)
      Object.assign(h.start, { at: to.start, v: 0 })
      Object.assign(h.size, { at: to.size, v: 0 })
    })
    if (!this.held) this.done = this.order.length
  }
}
