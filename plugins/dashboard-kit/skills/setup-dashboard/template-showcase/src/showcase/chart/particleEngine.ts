import type { LookMotion } from "../looks.ts"
import { EASES } from "./morph.ts"
import type { ParticleLayout } from "./particleLayout.ts"

// The dots of the particles layout while they move: flying to a new scene, and pushed aside
// under a held pointer. Plain numbers, no DOM: ParticleChart.tsx asks for each frame and
// paints it.

const FRAME = 1000 / 60
/** The push: strength at the pointer, spring back to rest, and damping, per frame at 60 a second. */
const PUSH = 4.2
const SPRING = 0.045
const DAMPING = 0.86

export type Flight = { ms: number; stagger: number; arc: number; ease: LookMotion["ease"]; /** Dots never rise above this: the headline is there. */ top?: number }

/** When a dot starts within the stagger: spread evenly over the dots, in no visible order. */
const turn = (i: number) => (i * 0.618034) % 1

export class ParticleEngine {
  readonly n: number
  readonly x: Float32Array
  readonly y: Float32Array
  size: number
  private to: ParticleLayout
  private readonly fromX: Float32Array
  private readonly fromY: Float32Array
  private fromSize: number
  /** Offset from the dot's place, and its speed, while pushed. */
  private readonly ox: Float32Array
  private readonly oy: Float32Array
  private readonly vx: Float32Array
  private readonly vy: Float32Array
  private flight: (Flight & { start: number | null }) | null = null
  private pointer: { x: number; y: number; reach: number } | null = null
  private last: number | null = null

  constructor(layout: ParticleLayout) {
    const n = layout.x.length
    this.n = n
    this.to = layout
    this.x = layout.x.slice()
    this.y = layout.y.slice()
    this.size = this.fromSize = layout.size
    this.fromX = new Float32Array(n)
    this.fromY = new Float32Array(n)
    this.ox = new Float32Array(n)
    this.oy = new Float32Array(n)
    this.vx = new Float32Array(n)
    this.vy = new Float32Array(n)
  }

  get flying() {
    return this.flight != null
  }

  /** The entrance: the dots start all around the screen. */
  scatter(width: number, height: number) {
    const far = Math.max(width, height)
    for (let i = 0; i < this.n; i++) {
      const d = far * (0.55 + ((i * 0.37) % 1) * 0.5)
      this.x[i] = width / 2 + Math.cos(i * 2.4) * d
      this.y[i] = height / 2 + Math.sin(i * 2.4) * d
    }
  }

  /** Flies every dot from where it is now to its place in `layout`. */
  fly(layout: ParticleLayout, flight: Flight) {
    this.to = layout
    this.fromX.set(this.x)
    this.fromY.set(this.y)
    this.fromSize = this.size
    this.flight = { ...flight, start: null }
  }

  /** Shows `layout` at once. */
  jump(layout: ParticleLayout) {
    this.to = layout
    this.flight = null
    this.x.set(layout.x)
    this.y.set(layout.y)
    this.size = layout.size
  }

  /** Pushes the dots within `reach` px of a point aside for as long as it is held; null lets go. */
  push(pointer: { x: number; y: number; reach: number } | null) {
    this.pointer = pointer
  }

  /** Where a dot is drawn. */
  px = (i: number) => this.x[i] + this.ox[i]
  py = (i: number) => this.y[i] + this.oy[i]

  /** Moves everything to `now`. `busy`: another frame is needed; `flown`: 0–1 of the flight. */
  step(now: number): { busy: boolean; flown: number } {
    // Counted in frames at 60 a second, so a 120 Hz screen moves at the same speed.
    const steps = Math.min(4, this.last == null ? 1 : (now - this.last) / FRAME)
    this.last = now
    const flown = this.moveFlight(now)
    const pushed = this.movePush(steps)
    const busy = this.flight != null || pushed || this.pointer != null
    if (!busy) this.last = null
    return { busy, flown }
  }

  private moveFlight(now: number): number {
    const f = this.flight
    if (!f) return 1
    f.start ??= now
    const p = Math.min(1, (now - f.start) / f.ms)
    const ease = EASES[f.ease]
    for (let i = 0; i < this.n; i++) {
      const q = Math.max(0, Math.min(1, (p - turn(i) * f.stagger) / (1 - f.stagger)))
      const k = q === 0 ? 0 : q === 1 ? 1 : ease(q)
      const dx = this.to.x[i] - this.fromX[i]
      const dy = this.to.y[i] - this.fromY[i]
      const bend = q === 0 || q === 1 ? 0 : Math.sin(Math.PI * q) * f.arc
      this.x[i] = this.fromX[i] + dx * k - dy * bend
      const y = this.fromY[i] + dy * k + dx * bend
      // An arc that would rise into the headline bends back instead.
      this.y[i] = f.top !== undefined && y < f.top ? f.top + (f.top - y) * 0.4 : y
    }
    this.size = this.fromSize + (this.to.size - this.fromSize) * p
    if (p >= 1) this.jump(this.to)
    return p
  }

  private movePush(steps: number): boolean {
    const { pointer, ox, oy, vx, vy } = this
    const damping = DAMPING ** steps
    let moving = false
    for (let i = 0; i < this.n; i++) {
      if (pointer) {
        const dx = this.px(i) - pointer.x
        const dy = this.py(i) - pointer.y
        const d = Math.hypot(dx, dy)
        if (d > 0 && d < pointer.reach) {
          const f = ((1 - d / pointer.reach) * PUSH * steps) / d
          vx[i] += dx * f
          vy[i] += dy * f
        }
      }
      if (!(ox[i] || oy[i] || vx[i] || vy[i])) continue
      vx[i] = (vx[i] - ox[i] * SPRING * steps) * damping
      vy[i] = (vy[i] - oy[i] * SPRING * steps) * damping
      ox[i] += vx[i] * steps
      oy[i] += vy[i] * steps
      if (!pointer && Math.abs(ox[i]) + Math.abs(oy[i]) + Math.abs(vx[i]) + Math.abs(vy[i]) < 0.05) ox[i] = oy[i] = vx[i] = vy[i] = 0
      else moving = true
    }
    return moving
  }
}
