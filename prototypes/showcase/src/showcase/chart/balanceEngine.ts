import type { Rect } from "./layout"
import { Clock, pull, type Sprung } from "./spring.ts"

// The balance: things as weights on two pans or on the shelf below. Where a weight lies on its pan changes
// nothing; only the two sums tip the beam, always by the same rule.

/** The furthest the beam tips, in radians. */
const TIP = 0.22
/** The angle for two sums: straight in the small, and never past TIP. 10% more on one side is about a tenth of it. */
export const tilt = (left: number, right: number) => (left + right > 0 ? TIP * Math.tanh((2.4 * (right - left)) / (left + right)) : 0)

export type Side = -1 | 0 | 1
export type BalanceFrame = {
  center: number
  /** Where the beam hangs. */
  top: number
  arm: number
  /** Half the width of a pan. */
  pan: number
  rope: number
  shelf: Rect
}

export function balanceFrame(plot: Rect, low: boolean): BalanceFrame {
  const arm = Math.min(plot.width * 0.29, plot.height * (plot.height < 330 ? 0.62 : 0.8))
  const shelf = low ? Math.max(58, plot.height * 0.24) : plot.height * 0.23
  const top = plot.y + Math.sin(TIP) * arm + (low ? 14 : 22)
  const floor = plot.y + plot.height - shelf
  const rope = Math.max(60, floor - top - Math.sin(TIP) * arm - (low ? 26 : 44))
  return { center: plot.x + plot.width / 2, top, arm, pan: Math.min(plot.width * 0.2, arm * (plot.height < 330 ? 0.86 : 0.68)), rope, shelf: { x: plot.x, y: floor, width: plot.width, height: shelf } }
}

/** The size of a name inside a circle; under 9 it stands beside it. `width`: at 1 px. */
export const nameSize = (radius: number, width: number) => (radius * 1.75) / Math.max(0.01, width * 1.08)

export class Weight {
  side: Side = 0
  x: number
  y: number
  vx = 0
  vy = 0
  to = { x: 0, y: 0 }
  held = false
  readonly value: number
  radius: number
  /** Half the width it takes on a pan: a small one leaves room for its name above it. */
  room = 0
  /** The height its name takes above it, when it does not fit inside. */
  tag = 0
  constructor(value: number, radius: number, x: number, y: number) {
    this.value = value
    this.radius = radius
    this.x = x
    this.y = y
  }
}

export class BalanceEngine {
  frame: BalanceFrame
  readonly weights: Weight[]
  /** The beam's angle; above 0 the right side is down. */
  readonly beam: Sprung = { at: 0, v: 0 }
  private readonly count: number
  private readonly clock = new Clock()
  private readonly most: number
  /** Per weight: the width of its name at 1 px. */
  private readonly names: readonly number[]

  constructor(frame: BalanceFrame, values: readonly number[], names: readonly number[]) {
    this.frame = frame
    this.names = names
    this.count = values.length
    this.most = Math.max(...values)
    const { shelf } = frame
    this.weights = values.map((v, i) => new Weight(v, this.radius(v), shelf.x + ((i + 0.5) * shelf.width) / values.length, shelf.y + shelf.height + 60))
    this.fit()
  }
  private get lines() {
    return this.frame.shelf.width < 600 && this.count > 7 ? 2 : 1
  }
  private fit() {
    const low = this.frame.rope < 100
    this.weights.forEach((w, i) => {
      w.radius = this.radius(w.value)
      const inside = nameSize(w.radius, this.names[i]) >= 9
      w.tag = inside ? 0 : 13
      w.room = inside ? w.radius : Math.max(w.radius, Math.min(low ? 34 : 46, this.names[i] * (low ? 5.4 : 6.4) + 2))
    })
  }

  /** The area is the value; the largest one still leaves room for others beside it. */
  private radius(value: number) {
    const { rope, pan, shelf } = this.frame
    const place = (shelf.width * this.lines) / this.count
    return Math.max(3, Math.sqrt(value / this.most) * Math.min(rope * (rope < 100 ? 0.35 : 0.33), pan * 0.55, place * 0.48, (shelf.height * 0.5) / this.lines))
  }
  resize(frame: BalanceFrame) {
    this.frame = frame
    this.fit()
  }
  /** What lies on a side; a weight in the hand lies nowhere. */
  sum(side: Side) {
    return this.weights.reduce((s, w) => s + (w.side === side && !w.held ? w.value : 0), 0)
  }
  on(side: Side) {
    return this.weights.flatMap((w, i) => (w.side === side ? [i] : []))
  }
  /** The end of the beam on a side, and the pan that hangs from it. */
  end(side: Side) {
    const { center, top, arm } = this.frame
    return { x: center + side * arm * Math.cos(this.beam.at), y: top + side * arm * Math.sin(this.beam.at) }
  }
  pan(side: Side) {
    const e = this.end(side)
    return { x: e.x, y: e.y + this.frame.rope }
  }
  at(p: { x: number; y: number }): number | null {
    let best: number | null = null
    let near = Infinity
    this.weights.forEach((w, i) => {
      const d = Math.hypot(p.x - w.x, p.y - w.y) - w.radius
      if (d < Math.max(4, 22 - w.radius) && d < near) [best, near] = [i, d]
    })
    return best
  }
  /** The side a weight in the hand would fall to. */
  get over(): Side {
    const held = this.weights.find((w) => w.held)
    return held ? this.sideAt(held) : 0
  }
  /** Which side a point belongs to: the shelf below, else the nearer pan. */
  sideAt(p: { x: number; y: number }): Side {
    return p.y > this.frame.shelf.y - 6 ? 0 : p.x < this.frame.center ? -1 : 1
  }

  /** A weight follows a finger. */
  carry(i: number, p: { x: number; y: number }) {
    Object.assign(this.weights[i], { held: true, x: p.x, y: p.y, vx: 0, vy: 0 })
  }
  /** Let go of over a side; without one it goes back to where it was. */
  drop(i: number, side?: Side) {
    const w = this.weights[i]
    w.held = false
    if (side !== undefined) w.side = side
  }
  /** From the shelf to the lighter pan, from a pan back to the shelf. */
  toggle(i: number) {
    this.drop(i, this.weights[i].side !== 0 ? 0 : this.sum(-1) <= this.sum(1) ? -1 : 1)
  }

  /** Rows of weights, from the bottom up, large ones first. */
  private rows(list: Weight[], width: number, gap: number) {
    const rows: { width: number; high: number; list: Weight[] }[] = []
    for (const w of list) {
      let row = rows.at(-1)
      if (!row || row.width + 2 * w.room > width) rows.push((row = { width: 0, high: 0, list: [] }))
      row.list.push(w)
      row.width += 2 * w.room + gap
      row.high = Math.max(row.high, 2 * w.radius + w.tag)
    }
    return rows
  }
  private place() {
    const { pan, shelf } = this.frame
    for (const side of [-1, 1] as const) {
      const p = this.pan(side)
      let y = p.y - 2
      for (const row of this.rows(this.weights.filter((w) => w.side === side && !w.held).sort((a, b) => b.radius - a.radius), pan * 2, 3)) {
        let x = p.x - row.width / 2
        for (const w of row.list) {
          w.to = { x: x + w.room, y: y - w.radius }
          x += 2 * w.room + 3
        }
        y -= row.high * (row.list.some((w) => w.tag) ? 1 : 0.94) + 2
      }
    }
    // Every weight keeps its own place on the shelf, so that it is found again.
    const lines = this.lines
    const each = Math.ceil(this.weights.length / lines)
    this.weights.forEach((w, i) => {
      if (w.side === 0 && !w.held) w.to = { x: shelf.x + (((i % each) + 0.5) * shelf.width) / each, y: shelf.y + (shelf.height * (Math.floor(i / each) + 0.5)) / lines }
    })
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = pull(this.beam, tilt(this.sum(-1), this.sum(1)), dt, 38, 5, 0.0006)
    this.place()
    for (const w of this.weights) {
      if (w.held) {
        moving = true
        continue
      }
      w.vx += ((w.to.x - w.x) * 160 - w.vx * 17) * dt
      w.vy += ((w.to.y - w.y) * 160 - w.vy * 17) * dt
      w.x += w.vx * dt
      w.y += w.vy * dt
      if (Math.hypot(w.vx, w.vy) > 3 || Math.hypot(w.to.x - w.x, w.to.y - w.y) > 0.4) moving = true
    }
    return moving
  }
  settle() {
    Object.assign(this.beam, { at: tilt(this.sum(-1), this.sum(1)), v: 0 })
    this.place()
    for (const w of this.weights) if (!w.held) Object.assign(w, { x: w.to.x, y: w.to.y, vx: 0, vy: 0 })
  }
}
