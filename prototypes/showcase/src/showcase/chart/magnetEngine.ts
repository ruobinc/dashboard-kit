import { scatterOf, separate, type Body } from "./balls.ts"
import type { Rect } from "./layout.ts"

// The things of the magnets layout: each one is drawn to every placed magnet, the harder the more it
// has of what the magnet stands for, and pushes its neighbors aside. Plain numbers in fixed steps, no
// DOM: MagnetChart.tsx asks for each frame and paints it.

/** Seconds per step. */
const STEP = 1 / 60
const PASSES = 14
/** How fast a thing glides to where the magnets want it, and how soon it stops. */
const SPRING = 90
const DAMPING = 15
/**
 * Where a thing with none of anything goes: away from the magnets, seen from the middle (one magnet on the right leaves
 * it on the left; two that face each other leave it between them). Its pull, and how sharply the
 * magnets tell a strong thing from a middling one: with several magnets only the strongest should win.
 */
const AWAY = 0.95
const FAR = { one: { pull: 0.35, power: 1.6 }, many: { pull: 0.12, power: 2.6 } }
/** The share of the field the things cover together. */
const FILL = 0.26
/**
 * How hard the things push one another: hardly while they travel, so a strong one gets past the weak ones that lie
 * in its way and really ends up closer; fully from `firm` seconds on.
 */
const PUSH = { travel: 0.03, soft: 0.7, firm: 1.7 }
/** Seconds of the travel that a drag holds. */
const DRAGGED = 0.8
/** Around its place a thing leans a little to its own side, so a line of places becomes a crowd. */
const LEAN = 0.22
/** Space around a magnet, px. */
const AROUND = 5

/** `width`, `height`: its pill, which the things keep clear of. */
export type Magnet = { id: string; x: number; y: number; width: number; height: number; on: boolean; pull: readonly number[] }
type MagnetBody = Magnet & { toX: number; toY: number }

/** One scale for all: a thing's area is its amount. No thing is wider than about a quarter of the field's shorter side. */
export function magnetRadii(field: Rect, amounts: readonly number[]): number[] {
  const sum = Math.max(1e-9, amounts.reduce((a, b) => a + b, 0))
  const largest = Math.max(1e-9, ...amounts)
  const k = Math.min(Math.sqrt((FILL * field.width * field.height) / Math.PI / sum), (Math.min(field.width, field.height) * 0.14) / Math.sqrt(largest))
  return amounts.map((a) => Math.max(3, Math.sqrt(Math.max(0, a)) * k))
}

/** Where `n` magnets stand at first, as shares of the field: opposite each other, or in the corners. */
export function magnetPlaces(n: number, upright: boolean): { x: number; y: number }[] {
  if (n === 1) return [upright ? { x: 0.5, y: 0.1 } : { x: 0.86, y: 0.5 }]
  if (n === 2) return upright ? [{ x: 0.5, y: 0.1 }, { x: 0.5, y: 0.9 }] : [{ x: 0.86, y: 0.5 }, { x: 0.14, y: 0.5 }]
  if (n === 3) return [{ x: 0.16, y: 0.16 }, { x: 0.84, y: 0.16 }, { x: 0.5, y: 0.88 }]
  return [{ x: 0.16, y: 0.14 }, { x: 0.84, y: 0.14 }, { x: 0.16, y: 0.86 }, { x: 0.84, y: 0.86 }, { x: 0.5, y: 0.14 }, { x: 0.5, y: 0.86 }].slice(0, n)
}

/** The spot furthest from the magnets that are there, for one more. */
export function freePlace(taken: readonly { x: number; y: number }[]): { x: number; y: number } {
  const spots = [0.14, 0.5, 0.86].flatMap((y) => [0.16, 0.5, 0.84].map((x) => ({ x, y }))).filter((p) => p.x !== 0.5 || p.y !== 0.5)
  const room = (p: { x: number; y: number }) => Math.min(9, ...taken.map((t) => Math.hypot(t.x - p.x, t.y - p.y)))
  return spots.reduce((a, b) => (room(b) > room(a) + 1e-9 ? b : a))
}

export class MagnetEngine {
  readonly balls: (Body & { px: number; py: number })[]
  magnets: MagnetBody[]
  private field: Rect
  private pointer: { x: number; y: number } | null = null
  private last: number | null = null
  private left = 0
  private age = 0
  private rest = 0

  /** The things start all over the field and gather. */
  constructor(field: Rect, radii: readonly number[], magnets: readonly Magnet[]) {
    this.field = field
    this.magnets = magnets.map((m) => ({ ...m, toX: m.x, toY: m.y }))
    this.balls = radii.map((r, i) => ({ x: field.x + field.width * scatterOf(i), y: field.y + field.height * scatterOf(i, 1), vx: 0, vy: 0, r, held: false, ghost: false, px: 0, py: 0 }))
  }

  private wake() {
    this.age = this.rest = 0
  }

  /** New magnets, or a new size: the magnets glide to their places and the things follow. */
  arrange(field: Rect, radii: readonly number[], magnets: readonly Magnet[]) {
    this.field = field
    this.balls.forEach((b, i) => (b.r = radii[i]))
    this.magnets = magnets.map((m) => {
      const old = this.magnets.find((o) => o.id === m.id)
      return { ...m, x: old?.x ?? m.x, y: old?.y ?? m.y, toX: m.x, toY: m.y }
    })
    this.wake()
  }

  /** A magnet under the finger: it pulls from where it is. */
  drag(id: string, at: { x: number; y: number }) {
    const m = this.magnets.find((o) => o.id === id)
    if (!m) return
    m.on = true
    m.x = m.toX = at.x
    m.y = m.toY = at.y
    // The things follow, and already make some room for one another.
    this.age = Math.min(this.age, DRAGGED)
    this.rest = 0
  }

  grab(i: number, at: { x: number; y: number }) {
    this.balls[i].held = true
    this.pointer = at
    // The others keep their places and only make way.
    this.age = PUSH.firm
    this.rest = 0
  }

  moveTo(at: { x: number; y: number }) {
    this.pointer = at
  }

  /** Lets the held thing go: the magnets take it back. */
  release() {
    for (const b of this.balls) {
      if (b.held) b.vx = b.vy = 0
      b.held = false
    }
    this.pointer = null
    this.wake()
  }

  settle() {
    for (let i = 0; i < 900 && this.advance(); i++);
    this.last = null
  }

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
    const { field } = this
    this.age += STEP
    for (const m of this.magnets) {
      m.x += (m.toX - m.x) * 0.16
      m.y += (m.toY - m.y) * 0.16
    }
    const on = this.magnets.filter((m) => m.on)
    // A large crowd would go on shifting for long: from the third second on the pull fades, and it lies still.
    const calm = this.balls.some((b) => b.held) ? 1 : Math.max(0, Math.min(1, (6 - this.age) / 3))
    const middle = { x: field.x + field.width / 2, y: field.y + field.height / 2 }
    const away = (axis: "x" | "y") => (on.length ? middle[axis] + (middle[axis] - on.reduce((a, m) => a + m[axis], 0) / on.length) * AWAY : middle[axis])
    const far = { x: away("x"), y: away("y") }
    const spread = Math.min(field.width, field.height) * LEAN
    const { pull, power } = on.length > 1 ? FAR.many : FAR.one
    this.balls.forEach((b, i) => {
      if (b.held && this.pointer) {
        b.x = this.pointer.x
        b.y = this.pointer.y
        return
      }
      let weight = pull
      let x = far.x * weight
      let y = far.y * weight
      for (const m of on) {
        const k = (m.pull[i] ?? 0) ** power
        weight += k
        x += m.x * k
        y += m.y * k
      }
      b.vx += ((x / weight + (scatterOf(i, 2) - 0.5) * 2 * spread - b.x) * SPRING - b.vx * DAMPING) * STEP
      b.vy += ((y / weight + (scatterOf(i, 3) - 0.5) * 2 * spread - b.y) * SPRING - b.vy * DAMPING) * STEP
      b.x += b.vx * STEP * calm
      b.y += b.vy * STEP * calm
    })
    const from = this.balls.map((b) => [b.x, b.y])
    const push = PUSH.travel + (1 - PUSH.travel) * Math.max(0, Math.min(1, (this.age - PUSH.soft) / (PUSH.firm - PUSH.soft))) ** 2
    for (let pass = 0; pass < PASSES; pass++) {
      separate(this.balls, 1.5, push)
      for (const b of this.balls) {
        if (b.held) continue
        for (const m of on) {
          // The pill is a line with round ends: push straight away from its nearest point.
          const half = Math.max(0, (m.width - m.height) / 2)
          const nearest = Math.max(m.x - half, Math.min(m.x + half, b.x))
          const dx = b.x - nearest
          const dy = b.y - m.y
          const d = Math.hypot(dx, dy)
          const over = m.height / 2 + b.r + AROUND - d
          if (over <= 0) continue
          b.x += d > 0.01 ? (dx / d) * over : 0
          b.y += d > 0.01 ? (dy / d) * over : over
        }
        b.x = Math.max(field.x + b.r, Math.min(field.x + field.width - b.r, b.x))
        b.y = Math.max(field.y + b.r, Math.min(field.y + field.height - b.r, b.y))
      }
    }
    let move = this.balls.some((b) => b.held) ? Infinity : 0
    for (const m of this.magnets) move = Math.max(move, Math.hypot(m.toX - m.x, m.toY - m.y))
    this.balls.forEach((b, i) => {
      // What a neighbor or a magnet stopped pulls no more: else a crowd would press its middle together.
      const ax = (b.x - from[i][0]) / STEP
      const ay = (b.y - from[i][1]) / STEP
      if (b.vx * ax < 0) b.vx = Math.abs(ax) > Math.abs(b.vx) ? 0 : b.vx + ax
      if (b.vy * ay < 0) b.vy = Math.abs(ay) > Math.abs(b.vy) ? 0 : b.vy + ay
      move = Math.max(move, Math.hypot(b.x - b.px, b.y - b.py))
      b.px = b.x
      b.py = b.y
    })
    // A tight crowd trembles: after a while a little is still enough.
    this.rest = move < (this.age > 4 ? 0.8 : 0.2) ? this.rest + STEP : 0
    return this.rest < 0.4
  }
}
