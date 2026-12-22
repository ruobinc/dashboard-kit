import { left, places, type Tower } from "../data/knockout.ts"
import type { Rect } from "./layout"
import { clamp, Clock, hash, pull, type Sprung } from "./spring.ts"

// The knock-out's towers. A part that is hit flies out of every tower, a wave from the one that was hit; what
// stood on it drops, and the towers then change places by what is left. A tower's height is always its amount.

const GRAVITY = 2600
/** Seconds until the towers change places: what fell has landed. */
const HOLD = 0.6

export type KnockoutFrame = {
  /** The left edge of the first place, and the width of each. */
  x: number
  slot: number
  bar: number
  floor: number
  /** Height of one unit of the measure. */
  unit: number
}

export function knockoutFrame(plot: Rect, shown: number, most: number): KnockoutFrame {
  const low = plot.height < 330
  const slot = plot.width / shown
  const floor = plot.y + plot.height - (low ? 54 : 78)
  return { x: plot.x, slot, bar: Math.min(slot * 0.74, plot.width < 600 || low ? 76 : 150), floor, unit: Math.max(1, floor - plot.y - (low ? 18 : 30)) / Math.max(1e-9, most) }
}

type Flight = { x: number; y: number; vx: number; vy: number; turn: number; spin: number }
export type Block = {
  part: number
  value: number
  /** Its lower edge above the floor, and its fall. */
  y: number
  vy: number
  /** How much of its height is there: 0 out, 1 in. */
  size: number
  dx: number
  /** Seconds until it is hit, and to which side. */
  wait: number
  hit: number
  /** Seconds until it slides back in. */
  back: number
  flight: Flight | null
}
export type Stack = { x: number; place: number; blocks: Block[] }

export class KnockoutEngine {
  readonly stacks: Stack[]
  frame: KnockoutFrame
  readonly out = new Set<number>()
  /** Per part: how far all its blocks stand beside their towers (held by a finger, or poked). */
  readonly nudge: Sprung[]
  held: number | null = null
  private hold = 0
  private readonly towers: readonly Tower[]
  private readonly clock = new Clock()

  /** `order`: the parts from the bottom up. */
  constructor(frame: KnockoutFrame, towers: readonly Tower[], order: readonly number[]) {
    this.frame = frame
    this.towers = towers
    this.nudge = order.map(() => ({ at: 0, v: 0 }))
    this.stacks = towers.map((o, i) => {
      let y = 0
      const blocks = order
        .filter((part) => o.values[part] > 0)
        .map((part, j) => {
          const block: Block = { part, value: o.values[part], y: y + 160 + j * 60 + Math.min(i, 14) * 20, vy: 0, size: 1, dx: 0, wait: 0, hit: 0, back: 0, flight: null }
          y += o.values[part] * frame.unit
          return block
        })
      return { x: this.center(i), place: i, blocks }
    })
  }

  center(place: number) {
    return this.frame.x + (place + 0.5) * this.frame.slot
  }
  /** The top of what stands in a tower, above the floor. */
  top(stack: Stack) {
    return Math.max(0, ...stack.blocks.map((b) => (b.flight || b.size < 0.02 ? 0 : b.y + this.high(b))))
  }
  high(b: Block) {
    return b.value * this.frame.unit * b.size
  }
  box(stack: Stack, b: Block): Rect {
    const { bar, floor } = this.frame
    return { x: stack.x - bar / 2 + b.dx + this.nudge[b.part].at, y: floor - b.y - this.high(b), width: bar, height: this.high(b) }
  }
  /** The block under a point; a thin one is found from a little further off. */
  at(p: { x: number; y: number }): { tower: number; block: Block } | null {
    let best: { tower: number; block: Block } | null = null
    let near = 9
    this.stacks.forEach((s, tower) => {
      for (const block of s.blocks) {
        if (block.flight || block.size < 0.5 || block.hit) continue
        const r = this.box(s, block)
        if (p.x < r.x - 5 || p.x > r.x + r.width + 5) continue
        const off = Math.max(0, r.y - p.y, p.y - r.y - r.height)
        if (off < near) [best, near] = [{ tower, block }, off]
      }
    })
    return best
  }

  resize(frame: KnockoutFrame) {
    const k = frame.unit / this.frame.unit
    this.frame = frame
    for (const s of this.stacks) {
      s.x = this.center(s.place)
      for (const b of s.blocks) b.y *= k
    }
  }
  private order() {
    const at = places(this.towers, this.out)
    this.stacks.forEach((s, i) => (s.place = at[i]))
  }
  /** Hits a part out of every tower, to the right (1) or the left (-1), first where it was hit. */
  knock(part: number, side: number, from: number) {
    if (this.out.has(part)) return
    this.out.add(part)
    this.held = null
    const start = this.stacks[from].place
    for (const s of this.stacks)
      for (const b of s.blocks)
        if (b.part === part) {
          b.back = 0
          b.dx += this.nudge[part].at
          b.wait = Math.min(0.5, Math.abs(s.place - start) * 0.035)
          b.hit = side
        }
    this.nudge[part] = { at: 0, v: 0 }
    this.hold = HOLD
  }
  /** Puts a part back into every tower. */
  put(part: number) {
    if (!this.out.delete(part)) return
    for (const s of this.stacks)
      for (const b of s.blocks)
        if (b.part === part) {
          b.hit = 0
          b.flight = null
          b.size = 0
          b.back = 0.001 + Math.min(12, s.place) * 0.03
          b.dx = -this.frame.bar * 1.2
        }
    this.hold = HOLD * 0.7
  }
  /** All blocks of a part follow a finger; let go of, they swing back. */
  drag(part: number, by: number) {
    this.held = part
    this.nudge[part] = { at: clamp(by, -this.frame.bar, this.frame.bar), v: 0 }
  }
  letGo() {
    this.held = null
  }
  poke(part: number) {
    this.nudge[part].v = 260
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = false
    if (this.hold > 0) {
      this.hold -= dt
      moving = true
      if (this.hold <= 0) this.order()
    }
    this.nudge.forEach((n, part) => {
      if (part !== this.held && pull(n, 0, dt, 420, 16)) moving = true
    })
    this.stacks.forEach((s, tower) => {
      const to = this.center(s.place)
      s.x += (to - s.x) * Math.min(1, dt * 7)
      if (Math.abs(to - s.x) > 0.3) moving = true
      else s.x = to
      let floor = 0
      s.blocks.forEach((b, j) => {
        if (b.hit) {
          moving = true
          if ((b.wait -= dt) <= 0) {
            const luck = hash(tower * 7 + j)
            b.flight = { x: b.dx, y: b.y, vx: b.hit * (900 + luck * 500), vy: 120 + hash(tower + j * 5) * 160, turn: 0, spin: b.hit * (2 + luck * 4) }
            b.hit = 0
          }
        }
        if (b.flight) {
          moving = true
          const f = b.flight
          f.x += f.vx * dt
          f.vy -= 1500 * dt
          f.y += f.vy * dt
          f.turn += f.spin * dt
          if (f.y < -500) Object.assign(b, { flight: null, size: 0, dx: 0 })
          return
        }
        if (b.back > 0) {
          moving = true
          if ((b.back -= dt) > 0) return
          b.back = 0
          b.y = floor
          b.vy = 0
        }
        if (this.out.has(b.part) && !b.hit) return
        if (!b.hit) {
          b.size += (1 - b.size) * Math.min(1, dt * 13)
          b.dx *= 1 - Math.min(1, dt * 10)
          if (b.size < 0.995 || Math.abs(b.dx) > 0.4) moving = true
          else Object.assign(b, { size: 1, dx: 0 })
        }
        b.vy -= GRAVITY * dt
        b.y += b.vy * dt
        if (b.y <= floor) {
          b.y = floor
          b.vy = b.vy < -160 ? -b.vy * 0.24 : 0
          if (b.vy) moving = true
        } else moving = true
        floor = b.y + this.high(b)
      })
    })
    return moving
  }

  settle() {
    this.hold = 0
    this.order()
    this.nudge.forEach((_, i) => (this.nudge[i] = { at: 0, v: 0 }))
    for (const s of this.stacks) {
      s.x = this.center(s.place)
      let y = 0
      for (const b of s.blocks) {
        Object.assign(b, { flight: null, hit: 0, back: 0, dx: 0, vy: 0, y, size: this.out.has(b.part) ? 0 : 1 })
        y += this.high(b)
      }
    }
  }
  /** What is left in a tower. */
  left(tower: number) {
    return left(this.towers[tower], this.out)
  }
}
