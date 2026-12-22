import { amountOf, cutInto, type Drops } from "../data/droplets.ts"
import type { Rect } from "./layout"
import { clamp, Clock, hash } from "./spring.ts"

// The droplets: drops of water whose area is their amount. Two that meet become one, a stroke cuts one
// into what it is made of, and all of them together are always the same amount of water.

export type Point = { x: number; y: number }

/** How long a drop has to be held over another before they run together, in s. */
const REST = 0.22

export class Droplet {
  readonly set: number[]
  readonly value: number
  readonly radius: number
  x: number
  y: number
  vx = 0
  vy = 0
  /** Wobble along `turn`: above 0 it is drawn out. */
  bend = 0
  bendV = 0
  turn = 0
  age = 0
  /** Runs together with the others of the same goal. */
  goal: number | null = null
  /** Where it belongs across, 0–1. */
  readonly home: number
  constructor(set: number[], value: number, radius: number, home: number, x: number, y: number) {
    this.set = set
    this.value = value
    this.radius = radius
    this.home = home
    this.x = x
    this.y = y
  }
}

/** Seconds two drops that belong together may take to meet, before they are put together. */
const PATIENCE = 2.4

export class DropletsEngine {
  drops: Droplet[] = []
  box: Rect
  held: Droplet | null = null
  /** The pieces of the last cut, and how much their necks still hold, 0–1. */
  torn: { pieces: Droplet[]; left: number } | null = null
  private readonly data: Drops
  private grip = { x: 0, y: 0 }
  private at: Point = { x: 0, y: 0 }
  private moved = false
  /** The drop under the held one, and for how long, in s: passing over one does not take it along. */
  private over: { drop: Droplet; for: number } | null = null
  private gathering = 0
  private calm = 0
  private busy = 0
  private readonly clock = new Clock()
  /** Called when drops ran together: the new one, and whether the viewer did it. */
  onJoin: (drop: Droplet, byHand: boolean) => void = () => {}

  constructor(box: Rect, data: Drops, sets: number[][]) {
    this.box = box
    this.data = data
    this.drops = sets.map((set, i) => {
      const d = this.make(set, 0, 0)
      d.x = box.x + box.width * (0.1 + 0.8 * d.home) + (hash(i) - 0.5) * box.width * 0.3
      d.y = box.y - d.radius - hash(i + 9) * box.height * 0.8
      return d
    })
  }

  /** Radius of an amount: the same scale for every drop at every level. */
  radius(value: number) {
    const { width, height } = this.box
    return Math.min(height * 0.54, width * 0.47, Math.sqrt((0.36 * width * height) / Math.PI)) * Math.sqrt(value / this.data.total)
  }
  private make(set: number[], x: number, y: number): Droplet {
    const value = amountOf(this.data.now, set)
    const roots = Math.max(1, this.data.map.roots.length)
    // Drops of one color stay near one another.
    const home = set.reduce((s, i) => s + this.data.now[i] * ((this.data.root[i] + 0.5) / roots), 0) / Math.max(1e-9, value)
    return new Droplet(set, value, this.radius(value), home, x, y)
  }
  resize(box: Rect) {
    const from = this.box
    this.box = box
    this.held = null
    this.torn = null
    this.drops = this.drops.map((d) => Object.assign(this.make(d.set, box.x + ((d.x - from.x) / from.width) * box.width, box.y + ((d.y - from.y) / from.height) * box.height), { goal: d.goal }))
    this.wake()
  }
  private wake() {
    this.busy = 0
    this.calm = 0
  }

  /** Every drop comes apart as far as the new sets need, then what belongs together runs together. */
  regroup(sets: number[][]) {
    this.held = null
    this.torn = null
    this.drops = this.drops.flatMap((d) => {
      const parts = sets.map((s, goal) => ({ goal, set: d.set.filter((i) => s.includes(i)) })).filter((p) => p.set.length > 0)
      if (parts.length === 1) return [Object.assign(d, { goal: parts[0].goal })]
      return this.burst(d, parts.map((p) => p.set)).map((piece, i) => Object.assign(piece, { goal: parts[i].goal }))
    })
    this.gathering = PATIENCE
    this.wake()
  }
  /** Lets two drops run together by themselves. */
  gather(a: Droplet, b: Droplet) {
    this.drops.forEach((d, i) => (d.goal = d === a || d === b ? -1 : i))
    this.gathering = PATIENCE
    this.wake()
  }

  private burst(d: Droplet, sets: number[][]): Droplet[] {
    const from = hash(d.x + d.y) * 2 * Math.PI
    const pieces = sets.map((set, i) => {
      const a = from + (i / sets.length) * 2 * Math.PI
      const p = this.make(set, d.x + Math.cos(a) * d.radius * 0.45, d.y + Math.sin(a) * d.radius * 0.45)
      p.vx = Math.cos(a) * (200 + d.radius)
      p.vy = Math.sin(a) * (200 + d.radius)
      p.bendV = 6
      p.turn = a
      return p
    })
    if (pieces.length < 9) this.torn = { pieces, left: 1 }
    return pieces
  }
  /** Cuts one drop into what it is made of; its pieces, or null when it is a single thing. */
  cut(d: Droplet): Droplet[] | null {
    const sets = cutInto(this.data, d.set)
    if (sets.length < 2) {
      d.bendV = 7
      this.wake()
      return null
    }
    const pieces = this.burst(d, sets)
    this.drops = this.drops.filter((o) => o !== d).concat(pieces)
    this.wake()
    return pieces
  }
  join(a: Droplet, b: Droplet): Droplet {
    const all = a.value + b.value
    const mid = (p: number, q: number) => (p * a.value + q * b.value) / Math.max(1e-9, all)
    const c = this.make([...a.set, ...b.set].sort((p, q) => p - q), mid(a.x, b.x), mid(a.y, b.y))
    c.vx = mid(a.vx, b.vx)
    c.vy = mid(a.vy, b.vy)
    c.turn = Math.atan2(b.y - a.y, b.x - a.x)
    c.bend = 0.3
    c.goal = a.goal === b.goal ? a.goal : null
    this.drops = this.drops.filter((d) => d !== a && d !== b).concat(c)
    this.torn = null
    this.over = null
    const byHand = this.held === a || this.held === b
    if (byHand) this.held = c
    this.wake()
    this.onJoin(c, byHand)
    return c
  }

  /** The drop at a point, or the nearest one within reach of a finger. */
  find(p: Point): Droplet | null {
    let best: Droplet | null = null
    let near = 10
    for (const d of this.drops) {
      const gap = Math.hypot(p.x - d.x, p.y - d.y) - d.radius
      if (gap < near) [best, near] = [d, gap]
    }
    return best
  }
  hold(d: Droplet, from: Point) {
    this.gathering = 0
    this.held = d
    this.moved = false
    this.grip = { x: d.x - from.x, y: d.y - from.y }
    this.at = from
  }
  moveTo(p: Point) {
    this.moved = true
    this.at = p
  }
  letGo() {
    const { held, over } = this
    this.over = null
    if (held && over) this.join(held, over.drop)
    this.held = null
    this.wake()
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const { box } = this
    this.busy += dt
    const gathering = this.gathering > 0
    // After a while the pushing eases off, so that the picture comes to rest.
    const heat = this.held || gathering ? 1 : clamp(1 - (this.busy - 2.6) / 1.2, 0, 1)
    const middle = box.y + box.height / 2
    for (const d of this.drops) {
      d.age += dt
      if (d === this.held) {
        const x = clamp(this.at.x + this.grip.x, box.x, box.x + box.width)
        const y = clamp(this.at.y + this.grip.y, box.y, box.y + box.height)
        d.vx = (x - d.x) * 18
        d.vy = (y - d.y) * 18
      } else {
        const x = box.x + box.width * (0.12 + 0.76 * d.home)
        d.vx += (x - d.x) * (gathering ? 0 : 5) * dt
        d.vy += (middle - d.y) * (gathering ? 0 : 9) * dt
        const drag = Math.exp(-dt * (gathering ? 3 : 5))
        d.vx *= drag
        d.vy *= drag
      }
    }
    if (gathering && this.drawTogether(dt)) return true
    if (this.meet(dt, gathering, heat)) return true
    let fastest = 0
    for (const d of this.drops) {
      const ease = 0.8 + 0.2 * heat
      d.vx *= ease
      d.vy *= ease
      d.x += d.vx * dt
      d.y += d.vy * dt
      if (d !== this.held && (d.age > 0.6 || d.y > box.y + d.radius)) {
        const [rx, ry] = [Math.min(d.radius, box.width / 2), Math.min(d.radius, box.height / 2)]
        d.x = clamp(d.x, box.x + rx, box.x + box.width - rx)
        d.y = clamp(d.y, box.y + ry, box.y + box.height - ry)
      }
      d.bendV += (-d.bend * 150 - d.bendV * 5) * dt
      d.bend += d.bendV * dt
      if (Math.abs(d.bend) < 0.004 && Math.abs(d.bendV) < 0.08) d.bend = d.bendV = 0
      fastest = Math.max(fastest, Math.hypot(d.vx, d.vy) / 12, Math.abs(d.bend) * 30)
    }
    if (this.torn && (this.torn.left -= dt * 3.2) <= 0) this.torn = null
    if (this.torn) fastest = 9
    this.calm = fastest < 0.9 ? this.calm + dt : 0
    return this.held !== null || this.gathering > 0 || (this.calm < 0.25 && heat > 0)
  }

  /** Pulls what belongs together to its common middle; true when two were put together. */
  private drawTogether(dt: number): boolean {
    this.gathering -= dt
    const goals = new Map<number, { x: number; y: number; v: number; n: number }>()
    for (const d of this.drops) {
      if (d.goal === null) continue
      const g = goals.get(d.goal) ?? { x: 0, y: 0, v: 0, n: 0 }
      g.x += (this.box.x + this.box.width * (0.12 + 0.76 * d.home)) * d.value
      g.y += (this.box.y + this.box.height / 2) * d.value
      g.v += d.value
      g.n++
      goals.set(d.goal, g)
    }
    if (![...goals.values()].some((g) => g.n > 1)) {
      this.gathering = 0
      return false
    }
    for (const d of this.drops) {
      const g = d.goal === null ? undefined : goals.get(d.goal)
      if (!g || g.n < 2) continue
      d.vx += (g.x / g.v - d.x) * 110 * dt
      d.vy += (g.y / g.v - d.y) * 110 * dt
    }
    if (this.gathering < 0.4) {
      this.gathering = Math.max(this.gathering, 0.05)
      for (const a of this.drops) {
        const b = this.drops.find((o) => o !== a && o.goal !== null && o.goal === a.goal)
        if (b) {
          this.join(a, b)
          return true
        }
      }
    }
    return false
  }

  /** Drops that touch: the held one runs into the one under the finger, the others make room. */
  private meet(dt: number, gathering: boolean, heat: number): boolean {
    let under: Droplet | null = null
    const { drops } = this
    for (let i = 0; i < drops.length; i++)
      for (let j = i + 1; j < drops.length; j++) {
        const [a, b] = [drops[i], drops[j]]
        const [dx, dy] = [b.x - a.x, b.y - a.y]
        const far = Math.hypot(dx, dy) || 1
        const touch = a.radius + b.radius
        const held = a === this.held || b === this.held
        const same = gathering && a.goal !== null && a.goal === b.goal
        const other = a === this.held ? b : a
        const aimed = held && this.moved && Math.hypot(this.at.x - other.x, this.at.y - other.y) < other.radius * 1.15
        if (aimed && far < touch * 0.82) under = other
        const settled = under === other && this.over?.drop === other && this.over.for > REST
        if (settled || (same && far < touch * 0.8 && Math.min(a.age, b.age) > 0.35)) {
          this.join(a, b)
          return true
        }
        const over = touch + 5 - far
        if (held || same || over <= 0) continue
        const share = b.value / Math.max(1e-9, a.value + b.value)
        const push = over * (gathering ? 20 : 60) * dt * 18
        const shift = over * 0.35 * heat
        const [ux, uy] = [dx / far, dy / far]
        a.vx -= ux * push * share
        a.vy -= uy * push * share
        b.vx += ux * push * (1 - share)
        b.vy += uy * push * (1 - share)
        a.x -= ux * shift * share
        a.y -= uy * shift * share
        b.x += ux * shift * (1 - share)
        b.y += uy * shift * (1 - share)
      }
    this.over = under && { drop: under, for: (this.over?.drop === under ? this.over.for : 0) + dt }
    return false
  }

  /** Pairs with a neck of water between them. */
  necks(): [Droplet, Droplet][] {
    const out: [Droplet, Droplet][] = []
    if (this.held) for (const d of this.drops) if (d !== this.held) out.push([this.held, d])
    const list = this.gathering > 0 ? this.drops : (this.torn?.pieces ?? [])
    list.forEach((a, i) =>
      list.slice(i + 1).forEach((b) => {
        if (this.gathering <= 0 || (a.goal !== null && a.goal === b.goal)) out.push([a, b])
      })
    )
    return out
  }

  settle() {
    let now = 0
    for (let i = 0; i < 700 && this.step((now += 16)); i++);
  }
}
