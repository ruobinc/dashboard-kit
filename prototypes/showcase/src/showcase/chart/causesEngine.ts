import type { Rect } from "./layout"
import { Clock, clamp } from "./spring.ts"

// What the jack-in-the-box and the stepping stones share: every thing stands by its change since the period
// before, no change in the middle; one that is opened leaves the others on a shelf at the bottom. What the
// opened one's parts do is each layout's own (jackboxEngine.ts, hopsEngine.ts).

export type Item = { now: number; written: number; parts: readonly { written: number }[] }

export type CausesFrame = {
  plot: Rect
  small: boolean
  /** Where the parts play while a thing is open: above the chips and the shelf. */
  stage: Rect
  chips: Rect
  /** The shelf: dots a row, and a row's height. */
  shelf: { y: number; per: number; each: number; row: number }
  /** Whether every dot on the shelf has room for its name. */
  named: boolean
}

export function causesFrame(all: Rect, small: boolean, count: number): CausesFrame {
  // Words and dots keep off the edge of the screen.
  const edge = small ? 8 : 20
  const plot = { ...all, x: all.x + edge, width: Math.max(1, all.width - 2 * edge) }
  const named = count <= 12 && plot.width / count > (small ? 56 : 80)
  const per = Math.min(count, Math.max(1, Math.floor(plot.width / (small ? 20 : 26))))
  const row = named ? (small ? 28 : 38) : small ? 17 : 22
  const shelf = { y: plot.y + plot.height - Math.ceil(count / per) * row, per, each: Math.min(plot.width / per, count > 14 ? (small ? 27 : 36) : plot.width / count), row }
  const high = small ? 24 : 30
  const chips = { x: plot.x, y: shelf.y - high - (small ? 4 : 12), width: plot.width, height: high }
  return { plot, small, named, shelf, chips, stage: { x: plot.x, y: plot.y, width: plot.width, height: chips.y - plot.y - (small ? 4 : 12) } }
}

export class Body {
  x = 0
  y = 0
  r = 0
  vx = 0
  vy = 0
  vr = 0
  fade = 1
  readonly field = { x: 0, y: 0, r: 0 }
  readonly shelf = { x: 0, y: 0, r: 0 }
}

/** What is under a point: a thing, or a part of the open one. */
export type Hit = { kind: "thing" | "part"; index: number }

export abstract class CausesEngine {
  frame: CausesFrame
  readonly bodies: Body[]
  /** The thing that is open. */
  thing: number | null = null
  /** Its parts that are taken out. */
  readonly out = new Set<number>()
  protected readonly items: readonly Item[]
  /** The field's middle: no change. */
  middle = 0
  protected readonly clock = new Clock()

  constructor(frame: CausesFrame, items: readonly Item[]) {
    this.frame = frame
    this.items = items
    this.bodies = items.map(() => new Body())
    this.place()
    // They come out of the middle: no change, where everything stood.
    for (const b of this.bodies) Object.assign(b, { x: this.middle, y: b.field.y, r: 0 })
  }

  get parts() {
    return this.thing === null ? [] : this.items[this.thing].parts
  }
  /** What is left of the open thing's change. */
  get net() {
    return this.parts.reduce((s, p, i) => s + (this.out.has(i) ? 0 : p.written), 0)
  }

  resize(frame: CausesFrame) {
    this.frame = frame
    this.place()
    if (this.thing !== null) this.lay(false)
  }
  open(thing: number) {
    this.thing = thing
    this.out.clear()
    this.lay(true)
  }
  close() {
    this.thing = null
    this.out.clear()
  }
  toggle(part: number) {
    if (!this.out.delete(part)) this.out.add(part)
    this.lay(false)
  }

  /** Lays the open thing's parts out; `fresh`: it was just opened. */
  protected abstract lay(fresh: boolean): void
  protected abstract stepParts(dt: number): boolean
  protected abstract settleParts(): void
  /** The hand lets go. */
  abstract release(cancelled?: boolean): void
  /** The part under a point. */
  abstract partAt(p: { x: number; y: number }): number | null
  /** Where the open thing itself stands, when it is not on the shelf. */
  protected bodyOf(): { x: number; y: number; r: number } | null {
    return null
  }

  /** Everyone's place: by change, side by side where they meet, and the same on the shelf. */
  private place() {
    const { plot, small, shelf } = this.frame
    const most = Math.max(...this.items.map((o) => Math.abs(o.written)), 1)
    const largest = Math.max(...this.items.map((o) => o.now), 1)
    this.middle = plot.x + plot.width / 2
    const top = plot.y + (small ? 16 : 26)
    const mid = (top + plot.y + plot.height) / 2
    const half = (plot.y + plot.height - top) / 2 - 2
    const order = this.items.map((_, i) => i).sort((a, b) => this.items[b].now - this.items[a].now)
    for (let radius = Math.min(half * 0.42, plot.width * 0.1); radius > 2; radius *= 0.94) {
      const set: { x: number; y: number; r: number }[] = []
      const fits = order.every((i) => {
        const o = this.items[i]
        const r = Math.max(small ? 3 : 4, radius * Math.sqrt(Math.max(0, o.now) / largest))
        const x = clamp(this.middle + (o.written / most) * plot.width * 0.44, plot.x + r, plot.x + plot.width - r)
        for (let q = 0; q <= half - r; q += 3)
          for (const y of q === 0 ? [mid] : [mid - q, mid + q])
            if (set.every((s) => Math.hypot(s.x - x, s.y - y) >= s.r + r + 2)) {
              set.push({ x, y, r })
              return true
            }
        return false
      })
      if (!fits && radius * 0.94 > 2) continue
      set.forEach((s, k) => Object.assign(this.bodies[order[k]].field, s))
      break
    }
    this.bodies.forEach((b, i) => {
      const line = Math.floor(i / shelf.per)
      const count = Math.min(shelf.per, this.bodies.length - line * shelf.per)
      b.shelf.x = plot.x + plot.width / 2 + ((i % shelf.per) - (count - 1) / 2) * shelf.each
      b.shelf.y = shelf.y + line * shelf.row + (this.frame.named ? (small ? 9 : 12) : shelf.row / 2)
      b.shelf.r = small ? 5.5 : 7
    })
  }

  private target(i: number) {
    const b = this.bodies[i]
    if (this.thing === null) return { ...b.field, fade: 1 }
    if (i !== this.thing) return { ...b.shelf, fade: 0.55 }
    const own = this.bodyOf()
    return { ...(own ?? { ...b.shelf, r: b.shelf.r * 1.25 }), fade: 1 }
  }

  thingAt(p: { x: number; y: number }): number | null {
    let best: number | null = null
    let near = this.thing === null ? 6 : 14
    this.bodies.forEach((b, i) => {
      const d = Math.hypot(p.x - b.x, p.y - b.y) - b.r
      if (d < near) [best, near] = [i, d]
    })
    return best
  }
  at(p: { x: number; y: number }): Hit | null {
    const part = this.thing === null || p.y > this.frame.shelf.y ? null : this.partAt(p)
    if (part !== null) return { kind: "part", index: part }
    const thing = this.thingAt(p)
    return thing === null || thing === this.thing ? null : { kind: "thing", index: thing }
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = this.thing !== null && this.stepParts(dt)
    this.bodies.forEach((b, i) => {
      const to = this.target(i)
      b.vx += ((to.x - b.x) * 110 - b.vx * 17) * dt
      b.vy += ((to.y - b.y) * 110 - b.vy * 17) * dt
      b.vr += ((to.r - b.r) * 130 - b.vr * 20) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.r = Math.max(0, b.r + b.vr * dt)
      b.fade += (to.fade - b.fade) * Math.min(1, dt * 9)
      if (Math.hypot(b.vx, b.vy, b.vr) > 3 || Math.hypot(to.x - b.x, to.y - b.y, to.r - b.r) > 0.4 || Math.abs(to.fade - b.fade) > 0.01) moving = true
      else Object.assign(b, to, { vx: 0, vy: 0, vr: 0 })
    })
    return moving
  }
  settle() {
    if (this.thing !== null) this.settleParts()
    this.bodies.forEach((b, i) => Object.assign(b, this.target(i), { vx: 0, vy: 0, vr: 0 }))
  }
}

/** A round amount (1, 2 or 5 and noughts) that is at least `least` px long: things are drawn as large as fits, so the screen says how much a length is. */
export function roundLength(scale: number, least: number): number {
  const v = least / scale
  const ten = 10 ** Math.floor(Math.log10(v))
  return Math.max(1, ([1, 2, 5, 10].find((m) => m * ten >= v) ?? 10) * ten)
}
