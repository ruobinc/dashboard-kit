import { scatterOf, separate, type Body } from "./balls.ts"
import type { Rect } from "./layout.ts"

// The balls of the drop layout: they fall into their bins, push one another by weight and come to
// rest. Plain numbers in fixed steps, no DOM: DropChart.tsx asks for each frame and paints it.

/** Seconds per step. */
const STEP = 1 / 60
const PASSES = 14
/** Distance between a ball and the wall of its bin. */
const WALL = 3
/** What a ball keeps of its speed in each step in which it touches something. */
const TOUCH = 0.94
/** Top speed, px a second. */
const FASTEST = 2200

export type BinBox = { x0: number; x1: number }
export type DropShape = { bins: BinBox[]; floor: number; /** Radius per ball. */ radius: number[]; /** Bin per ball. */ bin: number[]; /** The top of the plot. */ top: number }

type DropBody = Body & { full: number; bin: number; wait: number; toX: number; toY: number; px: number; py: number }

/**
 * Bins side by side over the plot, and one scale for every ball: its area is its amount. The
 * scale is the largest at which every pile stays inside the plot: a wide bin is filled by area,
 * in a narrow one the balls stand on one another.
 */
export function dropShape(plot: Rect, bins: readonly (readonly number[])[], amounts: readonly number[], labels: number): DropShape {
  const w = plot.width / Math.max(1, bins.length)
  const floor = plot.y + plot.height - labels
  const h = floor - plot.y
  const root = amounts.map((a) => Math.sqrt(Math.max(0, a)))
  const largest = Math.max(1e-9, ...root)
  const heaviest = Math.max(1e-9, ...bins.map((b) => b.reduce((s, i) => s + amounts[i], 0)))
  let k = Math.min(Math.sqrt((0.62 * w * h) / Math.PI / heaviest), (w / 2 - WALL - 2) / largest, (0.3 * h) / largest)
  const pile = (balls: readonly number[]) => {
    const wide = balls.map((i) => 2 * root[i] * k)
    const sum = wide.reduce((a, b) => a + b, 0)
    const mean = sum / Math.max(1, wide.length)
    const inner = w - 2 * WALL
    const side = Math.max(0, inner - mean) * 0.6
    return side > mean * 0.55 ? (sum * 0.93) / ((inner / mean) * 0.86) : sum * Math.sqrt(1 - (side / mean) ** 2)
  }
  for (let tries = 0; tries < 200 && Math.max(...bins.map(pile)) > h * 0.92; tries++) k *= 0.97
  const bin = amounts.map(() => 0)
  bins.forEach((balls, b) => balls.forEach((i) => (bin[i] = b)))
  return { bins: bins.map((_, i) => ({ x0: plot.x + i * w, x1: plot.x + (i + 1) * w })), floor, radius: root.map((r) => Math.max(2, r * k)), bin, top: plot.y }
}

export class DropEngine {
  readonly balls: DropBody[]
  private shape: DropShape
  private pointer: { x: number; y: number } | null = null
  private last: number | null = null
  private left = 0
  /** Seconds since something was let go, and seconds of rest. */
  private age = 0
  private rest = 0

  /** The balls start above the screen, over their bins, and fall in. */
  constructor(shape: DropShape) {
    this.shape = shape
    const h = shape.floor - shape.top
    this.balls = shape.radius.map((r, i) => {
      const b = shape.bins[shape.bin[i]]
      const x = b.x0 + r + (b.x1 - b.x0 - 2 * r) * scatterOf(i)
      return { x, y: shape.top - 60 - scatterOf(i, 1) * h * 1.6, vx: 0, vy: 0, r, full: r, bin: shape.bin[i], held: false, ghost: false, wait: 0, toX: x, toY: 0, px: 0, py: 0 }
    })
  }

  private wake() {
    this.age = this.rest = 0
  }

  /** Every ball flies up over its new bin and falls in. */
  sort(shape: DropShape) {
    this.shape = shape
    const h = shape.floor - shape.top
    this.balls.forEach((b, i) => {
      b.full = shape.radius[i]
      b.bin = shape.bin[i]
      const box = shape.bins[b.bin]
      this.lift(b, box.x0 + b.full + (box.x1 - box.x0 - 2 * b.full) * scatterOf(i, 2), shape.top + b.full + scatterOf(i, 3) * h * 0.25, scatterOf(i, 4) * 0.35)
    })
    this.wake()
  }

  private lift(b: DropBody, toX: number, toY: number, wait: number) {
    b.ghost = !b.held
    b.toX = toX
    b.toY = toY
    b.wait = wait
  }

  /** Throws everything up. */
  shake() {
    const h = this.shape.floor - this.shape.top
    this.balls.forEach((b, i) => {
      if (b.held) return
      b.vy = -(1 + scatterOf(i, this.last ?? 0) * 1.3) * h
      b.vx = (scatterOf(i, 6) - 0.5) * 700
    })
    this.wake()
  }

  grab(i: number, at: { x: number; y: number }) {
    const b = this.balls[i]
    b.held = true
    b.ghost = false
    b.vx = b.vy = 0
    this.pointer = at
    this.wake()
  }

  moveTo(at: { x: number; y: number }) {
    this.pointer = at
  }

  /** Lets the held ball go with the speed it has: thrown out of its bin, it flies home. */
  release() {
    for (const b of this.balls) {
      if (!b.held) continue
      b.held = false
      b.vx = Math.max(-FASTEST, Math.min(FASTEST, b.vx))
      b.vy = Math.max(-FASTEST, Math.min(FASTEST, b.vy))
    }
    this.pointer = null
    this.wake()
  }

  /** Moves everything to the end at once (reduced motion). */
  settle() {
    for (let i = 0; i < 900 && this.advance(); i++);
    this.last = null
  }

  /** Moves everything to `now` in ms; true while another frame is needed. */
  step(now: number): boolean {
    this.left += this.last === null ? STEP : Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    let busy = true
    while (this.left >= STEP * 0.999 && busy) {
      this.left -= STEP
      busy = this.advance()
    }
    if (!busy) {
      this.last = null
      this.left = 0
    }
    return busy
  }

  private advance(): boolean {
    const { floor, top, bins } = this.shape
    const gravity = 3.2 * (floor - top)
    this.age += STEP
    for (const b of this.balls) {
      b.r += (b.full - b.r) * Math.min(1, STEP * 7)
      if (b.held && this.pointer) {
        // The speed of the hand, evened out, so a throw goes where the hand went.
        b.vx = b.vx * 0.6 + ((this.pointer.x - b.x) / STEP) * 0.4
        b.vy = b.vy * 0.6 + ((this.pointer.y - b.y) / STEP) * 0.4
        b.x = this.pointer.x
        b.y = this.pointer.y
      } else if (b.ghost) {
        b.wait -= STEP
        if (b.wait > 0) continue
        b.vx += ((b.toX - b.x) * 60 - b.vx * 13) * STEP
        b.vy += ((b.toY - b.y) * 60 - b.vy * 13) * STEP
        b.x += b.vx * STEP
        b.y += b.vy * STEP
        const box = bins[b.bin]
        // Over its bin and free: from here on it falls and pushes. Where others lie, it rises first:
        // a ball let go inside a pile would burst it.
        if (b.x > box.x0 + b.r && b.x < box.x1 - b.r && b.y < top + Math.max((floor - top) * 0.5, b.r + (floor - top) * 0.3)) {
          if (this.balls.some((o) => o !== b && !o.ghost && Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r)) b.toY -= 5
          else {
            b.ghost = false
            b.vx *= 0.2
            b.vy *= 0.5
          }
        }
      } else {
        b.vy += gravity * STEP
        b.vx *= 1 - STEP * 0.6
        b.x += b.vx * STEP
        b.y += b.vy * STEP
      }
    }
    const from = this.balls.map((b) => [b.x, b.y])
    for (let pass = 0; pass < PASSES; pass++) {
      separate(this.balls)
      for (const b of this.balls) {
        if (b.ghost || b.held) continue
        const box = bins[b.bin]
        if (b.x < box.x0 - b.r || b.x > box.x1 + b.r) {
          // Out of its bin: it flies home.
          this.lift(b, (box.x0 + box.x1) / 2, top + b.r, 0.15)
          continue
        }
        b.x = Math.max(box.x0 + b.r + WALL, Math.min(box.x1 - b.r - WALL, b.x))
        b.y = Math.min(floor - b.r, b.y)
      }
    }
    let move = 0
    // Nothing leaves a collision faster than the fastest ball came in: the pile never gains energy.
    const limit = Math.max(0, ...this.balls.map((b) => (b.ghost ? 0 : Math.hypot(b.vx, b.vy))))
    this.balls.forEach((b, i) => {
      if (b.ghost || b.held) {
        move = Infinity
        return
      }
      const ax = (b.x - from[i][0]) / STEP
      const ay = (b.y - from[i][1]) / STEP
      if (ax || ay) {
        // A little bounce when it lands fast; none when it only leans on another.
        const bounce = ay < 0 && b.vy > 150 ? 1.3 : 1
        b.vx = (b.vx + ax) * TOUCH
        b.vy = (b.vy + ay * bounce) * TOUCH
        const speed = Math.hypot(b.vx, b.vy)
        const most = Math.min(FASTEST, limit)
        if (speed > most) {
          b.vx *= most / speed
          b.vy *= most / speed
        }
      }
      move = Math.max(move, Math.hypot(b.x - b.px, b.y - b.py))
      b.px = b.x
      b.py = b.y
    })
    if (move === Infinity) this.age = Math.min(this.age, 1.5)
    else if (this.age > 2.5)
      // A full bin would tremble for long: after a while it calms down.
      for (const b of this.balls) {
        b.vx *= 1 - STEP * 8
        b.vy *= 1 - STEP * 8
      }
    this.rest = move < (this.age > 4 ? 1.2 : 0.35) ? this.rest + STEP : 0
    if (this.rest < 0.3) return true
    // At rest, but a pile reaches over the plot: every ball gets a little smaller, together.
    if (Math.min(...this.balls.map((b) => b.y - b.full)) >= top) return false
    for (const b of this.balls) b.full *= 0.95
    this.rest = 0
    return true
  }
}
