import { scatterOf, separate, type Body } from "./balls.ts"
import type { Rect } from "./layout.ts"

// The things of the magnets layout: each one is drawn to every placed magnet, the harder the more it
// has of what the magnet stands for. The strongest choose their places first and the others take what is
// free, so that closer really means more; on their way the things push one another a little. Plain numbers in fixed steps, no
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
const FILL = 0.29
/** While a magnet is dragged the places are sought anew every so many steps. */
const SEEK = 4
/** Around its place a weak thing leans a little to its own side, so a line of places becomes a crowd. */
const LEAN = 0.16
/** Space between two things, px. */
const GAP = 2
/** Space around a magnet, px. */
const AROUND = 5
/** How many places a thing looks at, at most. */
const SEEDS = 400

/** `width`, `height`: its pill, which the things keep clear of. */
export type Magnet = { id: string; x: number; y: number; width: number; height: number; on: boolean; pull: readonly number[] }
type Point = { x: number; y: number }
type MagnetBody = Magnet & { toX: number; toY: number }

/** How far a point is from a magnet's pill, a line with round ends. */
function clearOf(m: Magnet, p: Point) {
  const half = Math.max(0, (m.width - m.height) / 2)
  return Math.hypot(p.x - Math.max(m.x - half, Math.min(m.x + half, p.x)), p.y - m.y) - m.height / 2
}

/** One scale for all: a thing's area is its amount. No thing is wider than about two fifths of the field's shorter side. */
export function magnetRadii(field: Rect, amounts: readonly number[]): number[] {
  const sum = Math.max(1e-9, amounts.reduce((a, b) => a + b, 0))
  const largest = Math.max(1e-9, ...amounts)
  const k = Math.min(Math.sqrt((FILL * field.width * field.height) / Math.PI / sum), (Math.min(field.width, field.height) * 0.2) / Math.sqrt(largest))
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

/**
 * Where every thing comes to lie, strongest first: the free place nearest to where the magnets want it. With one
 * magnet a place that is closer to it than a stronger thing costs extra.
 */
export function magnetSlots(field: Rect, radii: readonly number[], magnets: readonly Magnet[]): Point[] {
  const on = magnets.filter((m) => m.on)
  const middle = { x: field.x + field.width / 2, y: field.y + field.height / 2 }
  const away = (axis: "x" | "y") => (on.length ? middle[axis] + (middle[axis] - on.reduce((a, m) => a + m[axis], 0) / on.length) * AWAY : middle[axis])
  const far = { x: away("x"), y: away("y") }
  const { pull, power } = on.length > 1 ? FAR.many : FAR.one
  const strength = radii.map((_, i) => Math.max(0, ...on.map((m) => m.pull[i] ?? 0)))
  const spread = Math.min(field.width, field.height) * LEAN
  const slots: Point[] = radii.map(() => middle)
  // The placed ones by cell, so a place asks only those around it.
  const cell = 2 * Math.max(...radii) + GAP
  const cells = new Map<number, number[]>()
  const cellOf = (p: Point, dx = 0, dy = 0) => (Math.floor((p.x - field.x) / cell) + dx) * 4096 + Math.floor((p.y - field.y) / cell) + dy
  let nearest = 0
  // Neighbors often stand in the way twice: the last one that did is asked first.
  let blocker = -1
  const meets = (o: number, p: Point, r: number) => Math.hypot(slots[o].x - p.x, slots[o].y - p.y) < radii[o] + r + GAP
  for (const i of radii.map((_, i) => i).sort((a, b) => strength[b] - strength[a] || radii[b] - radii[a])) {
    const r = radii[i]
    let weight = pull
    let x = far.x * pull
    let y = far.y * pull
    for (const m of on) {
      const k = (m.pull[i] ?? 0) ** power
      weight += k
      x += m.x * k
      y += m.y * k
    }
    const lean = 2 * spread * (1 - strength[i])
    const inside = (p: Point): Point => ({ x: Math.max(field.x + r, Math.min(field.x + field.width - r, p.x)), y: Math.max(field.y + r, Math.min(field.y + field.height - r, p.y)) })
    const want = inside({ x: x / weight + (scatterOf(i, 2) - 0.5) * lean, y: y / weight + (scatterOf(i, 3) - 0.5) * lean })
    let best = want
    let least = Infinity
    const look = (p: Point) => {
      const cost = Math.hypot(p.x - want.x, p.y - want.y) + (on.length === 1 ? 6 * Math.max(0, nearest - clearOf(on[0], p) + r) : 0)
      if (cost >= least || on.some((m) => clearOf(m, p) < r + AROUND) || (blocker >= 0 && meets(blocker, p, r))) return
      blocker = -1
      for (let dx = -1; dx <= 1 && blocker < 0; dx++) for (let dy = -1; dy <= 1 && blocker < 0; dy++) blocker = cells.get(cellOf(p, dx, dy))?.find((o) => meets(o, p, r)) ?? -1
      if (blocker >= 0) return
      best = p
      least = cost
    }
    // Around it in a sunflower's order, then more coarsely; when all of that is taken, anywhere in the field.
    const reach = Math.max(5, r * 0.3)
    for (const wide of [reach, 4 * reach]) {
      for (let k = 0; k < SEEDS && wide * Math.sqrt(k) < least; k++) look(inside({ x: want.x + wide * Math.sqrt(k) * Math.cos(k * 2.39996), y: want.y + wide * Math.sqrt(k) * Math.sin(k * 2.39996) }))
      if (least < Infinity) break
    }
    if (least === Infinity) for (let y = field.y + r; y <= field.y + field.height - r; y += reach) for (let x = field.x + r; x <= field.x + field.width - r; x += reach) look({ x, y })
    slots[i] = best
    cells.set(cellOf(best), [...(cells.get(cellOf(best)) ?? []), i])
    if (on.length === 1) nearest = Math.max(nearest, clearOf(on[0], best) - r)
  }
  return slots
}

export class MagnetEngine {
  readonly balls: (Body & { px: number; py: number })[]
  magnets: MagnetBody[]
  private field: Rect
  private pointer: { x: number; y: number } | null = null
  private last: number | null = null
  private left = 0
  private rest = 0
  /** Where every thing goes; null when the magnets have changed. */
  private slots: Point[] | null = null
  private stale = false
  private steps = 0

  /** The things start all over the field and gather. */
  constructor(field: Rect, radii: readonly number[], magnets: readonly Magnet[]) {
    this.field = field
    this.magnets = magnets.map((m) => ({ ...m, toX: m.x, toY: m.y }))
    this.balls = radii.map((r, i) => ({ x: field.x + field.width * scatterOf(i), y: field.y + field.height * scatterOf(i, 1), vx: 0, vy: 0, r, held: false, ghost: false, px: 0, py: 0 }))
  }

  private wake() {
    this.rest = 0
  }

  /** New magnets, or a new size: the magnets glide to their places and the things follow. */
  arrange(field: Rect, radii: readonly number[], magnets: readonly Magnet[]) {
    this.field = field
    this.balls.forEach((b, i) => (b.r = radii[i]))
    this.magnets = magnets.map((m) => {
      const old = this.magnets.find((o) => o.id === m.id)
      return { ...m, x: old?.x ?? m.x, y: old?.y ?? m.y, toX: m.x, toY: m.y }
    })
    this.slots = null
    this.wake()
  }

  /** A magnet under the finger: it pulls from where it is. */
  drag(id: string, at: { x: number; y: number }) {
    const m = this.magnets.find((o) => o.id === id)
    if (!m) return
    m.on = true
    m.x = m.toX = at.x
    m.y = m.toY = at.y
    this.stale = true
    this.rest = 0
  }

  grab(i: number, at: { x: number; y: number }) {
    this.balls[i].held = true
    this.pointer = at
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
    for (const m of this.magnets) {
      m.x += (m.toX - m.x) * 0.16
      m.y += (m.toY - m.y) * 0.16
    }
    if (this.stale && this.steps++ % SEEK === 0) {
      this.slots = null
      this.stale = false
    }
    // Places are sought where the magnets will stand.
    const slots = (this.slots ??= magnetSlots(field, this.balls.map((b) => b.r), this.magnets.map((m) => ({ ...m, x: m.toX, y: m.toY }))))
    this.balls.forEach((b, i) => {
      if (b.held && this.pointer) {
        b.x = this.pointer.x
        b.y = this.pointer.y
        return
      }
      b.vx += ((slots[i].x - b.x) * SPRING - b.vx * DAMPING) * STEP
      b.vy += ((slots[i].y - b.y) * SPRING - b.vy * DAMPING) * STEP
      b.x += b.vx * STEP
      b.y += b.vy * STEP
    })
    // On their way they slip past one another, so a strong one gets past the weak; a held one makes the others give way.
    const held = this.balls.some((b) => b.held)
    const from = held ? this.balls.map((b) => [b.x, b.y]) : null
    for (let pass = 0; held && pass < PASSES; pass++) {
      separate(this.balls, GAP / 2)
      for (const b of this.balls) {
        if (b.held) continue
        b.x = Math.max(field.x + b.r, Math.min(field.x + field.width - b.r, b.x))
        b.y = Math.max(field.y + b.r, Math.min(field.y + field.height - b.r, b.y))
      }
    }
    let move = held ? Infinity : 0
    for (const m of this.magnets) move = Math.max(move, Math.hypot(m.toX - m.x, m.toY - m.y))
    this.balls.forEach((b, i) => {
      // What a neighbor stopped pulls no more: else a crowd would press its middle together.
      if (from) {
        const ax = (b.x - from[i][0]) / STEP
        const ay = (b.y - from[i][1]) / STEP
        if (b.vx * ax < 0) b.vx = Math.abs(ax) > Math.abs(b.vx) ? 0 : b.vx + ax
        if (b.vy * ay < 0) b.vy = Math.abs(ay) > Math.abs(b.vy) ? 0 : b.vy + ay
      }
      move = Math.max(move, Math.hypot(b.x - b.px, b.y - b.py))
      b.px = b.x
      b.py = b.y
    })
    this.rest = move < 0.2 ? this.rest + STEP : 0
    return this.rest < 0.4
  }
}
