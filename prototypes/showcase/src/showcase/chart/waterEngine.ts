import type { Rect } from "./layout"
import { clamp, Clock } from "./spring.ts"

// The water of the water layout: a level that glides to where it is asked, and waves on it. The waves only
// play: what is above is decided by the level, never by a wave.

export const SAMPLES = 80

export type WaterFrame = { x: number; width: number; floor: number; height: number }

export function waterFrame(plot: Rect): WaterFrame {
  const foot = plot.height < 330 ? 20 : 30
  return { x: plot.x, width: plot.width, floor: plot.y + plot.height - foot, height: Math.max(1, plot.height - foot - 26) }
}

export class WaterEngine {
  frame: WaterFrame
  readonly values: readonly number[]
  readonly most: number
  /** The level now, and where it goes. */
  level = 0
  goal: number
  held = false
  /** Where the handle stands, and where it goes, so that it covers no tip just above the water. */
  handle: number | null = null
  private handleGoal = 0
  /** The peaks rise when the screen opens: 0 to 1. */
  risen = 0
  readonly waves = new Float32Array(SAMPLES)
  private readonly speed = new Float32Array(SAMPLES)
  private readonly clock = new Clock()

  constructor(frame: WaterFrame, values: readonly number[], level: number) {
    this.frame = frame
    this.values = values
    this.most = Math.max(...values)
    this.level = this.goal = level
  }

  get slot() {
    return this.frame.width / (this.values.length + 0.5)
  }
  x(i: number) {
    return this.frame.x + (i + 0.75) * this.slot
  }
  y(value: number) {
    return this.frame.floor - (value / this.most) * this.frame.height
  }
  valueAt(y: number) {
    return ((this.frame.floor - y) / this.frame.height) * this.most
  }
  /** The peak nearest to a point, when the point is on it. */
  at(p: { x: number; y: number }): number | null {
    let best: number | null = null
    let near = Math.max(this.slot * 0.8, 10)
    this.values.forEach((v, i) => {
      const d = Math.abs(this.x(i) - p.x)
      if (d < near && p.y > this.y(v) - 14 && p.y < this.frame.floor + 20) [best, near] = [i, d]
    })
    return best
  }
  hold(held: boolean) {
    this.held = held
  }
  /** The handle glides to a place; while it is held it stays under the finger. */
  aim(x: number) {
    if (this.held) return
    this.handleGoal = x
    this.handle ??= x
  }
  set(level: number) {
    this.goal = clamp(level, 0, this.most)
  }
  /** A push on the surface at x, up (above 0) or down. */
  push(x: number, by: number) {
    const at = clamp(Math.round(((x - this.frame.x) / this.frame.width) * (SAMPLES - 1)), 2, SAMPLES - 3)
    for (let k = -6; k <= 6; k++) if (at + k >= 0 && at + k < SAMPLES) this.speed[at + k] += by * Math.exp((-k * k) / 10)
  }
  /** One wave over all of it. */
  splash() {
    for (let i = 0; i < SAMPLES; i++) this.speed[i] += Math.sin(i * 0.35) * 70
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const before = this.level
    this.level += (this.goal - this.level) * Math.min(1, dt * (this.held ? 22 : 5))
    const near = Math.abs(this.goal - this.level) < this.most * 5e-4
    if (near) this.level = this.goal
    // A peak that dives or comes up stirs the water around it.
    const up = this.level > before
    this.values.forEach((v, i) => {
      if (v > Math.min(before, this.level) && v <= Math.max(before, this.level)) this.push(this.x(i), up ? 90 : -90)
    })
    let slides = false
    if (this.handle !== null && this.handle !== this.handleGoal) {
      this.handle += (this.handleGoal - this.handle) * Math.min(1, dt * 7)
      slides = Math.abs(this.handleGoal - this.handle) > 0.5
      if (!slides) this.handle = this.handleGoal
    }
    this.risen = Math.min(1, this.risen + dt * 1.3)
    let most = 0
    const [u, s] = [this.waves, this.speed]
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < SAMPLES; i++) s[i] += (((u[Math.max(0, i - 1)] + u[Math.min(SAMPLES - 1, i + 1)] - 2 * u[i]) * 420 - u[i] * 22 - s[i] * 3.6) * dt) / 4
      for (let i = 0; i < SAMPLES; i++) {
        u[i] += (s[i] * dt) / 4
        most = Math.max(most, Math.abs(u[i]), Math.abs(s[i]) / 20)
      }
    }
    if (most < 0.25) {
      u.fill(0)
      s.fill(0)
    }
    return !near || slides || this.risen < 1 || most >= 0.25
  }
  settle() {
    this.level = this.goal
    this.risen = 1
    if (this.handle !== null) this.handle = this.handleGoal
    this.waves.fill(0)
    this.speed.fill(0)
  }
}
