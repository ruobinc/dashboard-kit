import type { GridScene } from "../data/grid"
import type { Rect } from "./layout"
import { clamp, Clock, pull, type Sprung } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the bead curtain hangs. Every thing is a string with one bead for each part, further right the more it
// grew there, further left the more it shrank. A string follows the hand that pulls it, most of all at the bead
// that is held, and falls once it is out. The average of what still hangs moves with it.

/** `strip`: where the beads hang; the names stand left of it (over it when `upright`), the sums right. */
export type CurtainFrame = { plot: Rect; strip: Rect; small: boolean; upright: boolean }
export type Bead = { x: number; y: number; vx: number; vy: number; home: Point }
export type Hanging = { thing: number; radius: number; beads: Bead[]; out: boolean; wait: number }

/** How much of a lane its beads may fill, where many lie at one place. */
const FILL = 0.45

export class CurtainEngine implements CanvasEngine {
  strings: Hanging[]
  /** The average of the hanging ones in every part, in px from the middle. */
  averages: Sprung[]
  /** Where nothing changed, and how many px one unit of change is. */
  middle = 0
  scale = 1
  lane = 1
  held: { string: Hanging; part: number; dx: number; dy: number } | null = null
  private readonly clock = new Clock()

  constructor(
    private readonly scene: GridScene,
    private frame: CurtainFrame
  ) {
    this.strings = scene.things.map((_, thing) => ({ thing, radius: 1, beads: scene.parts.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, home: { x: 0, y: 0 } })), out: false, wait: 0.1 + thing * Math.min(0.05, 0.7 / scene.things.length) }))
    this.averages = scene.parts.map(() => ({ at: 0, v: 0 }))
    this.lay()
    for (const s of this.strings) for (const b of s.beads) Object.assign(b, { x: this.middle, y: frame.plot.y - 40 })
  }

  resize(frame: CurtainFrame) {
    this.frame = frame
    this.lay()
    for (const s of this.strings) if (!s.out) for (const b of s.beads) Object.assign(b, b.home, { vx: 0, vy: 0 })
  }

  laneAt = (part: number) => this.frame.strip.y + this.lane * (part + (this.frame.upright ? 0.62 : 0.5))

  private lay() {
    const { strip, small, upright } = this.frame
    const { things, parts } = this.scene
    this.lane = strip.height / parts.length
    this.middle = strip.x + strip.width / 2
    this.scale = (strip.width / 2 / Math.max(...things.flatMap((o) => o.cells.map((c) => Math.abs(c.change))))) * 0.96
    const most = Math.max(...things.map((o) => o.now))
    const many = things.length > 14
    const large = Math.min(this.lane * (many ? 0.15 : 0.21), small ? (many ? 6 : 10) : many ? 12 : 19)
    this.strings.forEach((s) => (s.radius = Math.max(small ? 3.2 : 4, large * Math.sqrt(things[s.thing].now / most))))
    const room = this.lane * (upright ? 0.32 : FILL)
    parts.forEach((_, part) => {
      // Beads that would cover each other step aside, the large ones first.
      const put: { x: number; off: number; r: number }[] = []
      for (const s of [...this.strings].sort((a, b) => b.radius - a.radius)) {
        const x = this.middle + things[s.thing].cells[part].change * this.scale
        const free = (off: number) => Math.abs(off) + s.radius < room && put.every((o) => Math.hypot(o.x - x, o.off - off) > o.r + s.radius + 0.8)
        const tries = Array.from({ length: 60 }, (_, k) => (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.6)
        const off = tries.find(free) ?? (room - s.radius) * (put.length % 2 ? -1 : 1)
        put.push({ x, off, r: s.radius })
        s.beads[part].home = { x, y: this.laneAt(part) + off }
      }
    })
  }

  get hanging() {
    return this.strings.filter((s) => !s.out)
  }
  average(part: number): number {
    const all = this.hanging
    return all.reduce((sum, s) => sum + this.scene.things[s.thing].cells[part].change, 0) / Math.max(1, all.length)
  }

  /** The bead under a point. */
  at(p: Point): { string: Hanging; part: number } | null {
    let best: { string: Hanging; part: number; off: number } | null = null
    for (const string of this.hanging)
      string.beads.forEach((b, part) => {
        const off = Math.hypot(b.x - p.x, b.y - p.y) - string.radius
        if (off < (this.frame.small ? 13 : 9) && (!best || off < best.off)) best = { string, part, off }
      })
    return best
  }
  grab(string: Hanging, part: number) {
    this.held = { string, part, dx: 0, dy: 0 }
  }
  drag(dx: number, dy: number) {
    if (this.held) Object.assign(this.held, { dx, dy })
  }
  /** Let go; true when it was pulled far enough to come out. The last two stay: there is nothing to compare with one. */
  drop(cancelled: boolean): boolean {
    const { held } = this
    this.held = null
    if (!held || cancelled || Math.hypot(held.dx, held.dy) < (this.frame.small ? 46 : 80) || this.hanging.length <= 2) return false
    this.take(held.string.thing)
    return true
  }
  take(thing: number) {
    const s = this.strings[thing]
    s.out = true
    for (const b of s.beads) b.vy = -260
  }
  /** Hangs one again: it comes down from the rail. */
  hang(thing: number) {
    const s = this.strings[thing]
    s.out = false
    s.beads.forEach((b, i) => Object.assign(b, { x: b.home.x, y: this.frame.plot.y - 60 - i * 4, vx: 0, vy: 0 }))
  }
  /** Below the picture: nothing to draw. */
  gone = (s: Hanging) => s.out && s.beads.every((b) => b.y > this.floor)
  private get floor() {
    return this.frame.plot.y + this.frame.plot.height * 1.5
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = false
    for (const s of this.strings) {
      if (s.wait > 0) {
        s.wait -= dt
        moving = true
        continue
      }
      if (this.gone(s)) continue
      const { held } = this
      const pulled = held?.string === s ? held : null
      s.beads.forEach((b, part) => {
        let [x, y, stiff, damp] = [b.home.x, b.home.y, 150, 16]
        if (s.out) [x, y, stiff, damp] = [b.x, this.floor + 400, 26, 9]
        else if (pulled) {
          // The held bead goes with the hand, those further off lag behind.
          const far = Math.abs(part - pulled.part)
          x += pulled.dx * (1 - far * 0.05)
          y += pulled.dy * (1 - far * 0.05)
          ;[stiff, damp] = far ? [170 / (1 + far * 0.7), 15] : [900, 55]
        }
        // Stiff springs need short steps.
        for (let i = 0; i < 3; i++) {
          b.vx += (((x - b.x) * stiff - b.vx * damp) * dt) / 3
          b.vy += (((y - b.y) * stiff - b.vy * damp) * dt) / 3
          b.x += (b.vx * dt) / 3
          b.y += (b.vy * dt) / 3
        }
        if (s.out || Math.abs(b.vx) + Math.abs(b.vy) > 4 || Math.abs(x - b.x) + Math.abs(y - b.y) > 0.6) moving = true
        else Object.assign(b, { x, y, vx: 0, vy: 0 })
      })
    }
    this.averages.forEach((a, part) => {
      if (pull(a, this.average(part) * this.scale, dt, 90, 13)) moving = true
    })
    return moving
  }
  settle() {
    for (const s of this.strings) {
      s.wait = 0
      const pulled = this.held?.string === s ? this.held : { dx: 0, dy: 0 }
      for (const b of s.beads) Object.assign(b, s.out ? { y: this.floor + 1 } : { x: b.home.x + pulled.dx, y: b.home.y + pulled.dy }, { vx: 0, vy: 0 })
    }
    this.averages.forEach((a, part) => Object.assign(a, { at: this.average(part) * this.scale, v: 0 }))
  }
  /** Where a name stands beside a bead: inside the strip. */
  within = (x: number, half: number) => clamp(x, this.frame.strip.x + half, this.frame.strip.x + this.frame.strip.width - half)
}
