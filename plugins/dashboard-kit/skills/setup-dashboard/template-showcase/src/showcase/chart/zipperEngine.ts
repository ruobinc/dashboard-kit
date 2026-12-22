import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, smooth, type Sprung } from "./spring.ts"

// The zipper: two tapes along the period, joined in front of the slider and as far apart behind it as
// the two running totals. Places along it are in steps: 0 is before the first, `count` after the last.

export type ZipperFrame = {
  x0: number
  x1: number
  /** Height of the closed zipper. */
  center: number
  /** Half of the widest opening. */
  half: number
  tape: number
  slider: number
}

/** Where the zipper lies. `left` and `right`: room for the names and for the ruler. */
export function zipperFrame(plot: Rect, small: boolean, left: number, right: number): ZipperFrame {
  const axis = 24
  const tape = small ? 13 : 28
  return {
    x0: plot.x + left,
    x1: plot.x + plot.width - right,
    center: plot.y + (plot.height - axis) / 2,
    half: Math.max(20, Math.min((plot.height - axis) / 2 - tape - 6, plot.width * 0.32)),
    tape,
    slider: small ? 13 : 20,
  }
}

/** The largest round amount (1, 2 or 5 times a power of ten) that is not above `max`. */
export function roundUnder(max: number): number {
  if (!(max > 0)) return 0
  const power = 10 ** Math.floor(Math.log10(max) + 1e-9)
  return ([5, 2, 1].find((m) => m * power <= max * (1 + 1e-9)) ?? 1) * power
}

export class ZipperEngine {
  /** Where the slider is, in steps. */
  slider: Sprung = { at: 0, v: 0 }
  /** How far the pull tab swings, in radians. */
  tab: Sprung = { at: 0, v: 0 }
  private to = 0
  private held = false
  /** Seconds left in which the slider travels at an even speed (play). */
  private speed: number | null = null
  private readonly clock = new Clock()
  /** Called when another number of steps is open. */
  onOpen: (steps: number) => void = () => {}
  private told = 0
  readonly gap: readonly number[]
  readonly most: number

  constructor(gap: readonly number[]) {
    this.gap = gap
    this.most = Math.max(1e-9, ...gap.map(Math.abs))
  }

  get count() {
    return this.gap.length - 1
  }
  /** The slider closes the last bit in front of it. */
  get taper() {
    return this.count * 0.057
  }
  get end() {
    return this.count + this.taper
  }
  /** How many steps are open: where the slider is going, or where it is while it travels by itself. */
  get open() {
    return clamp(Math.round((this.speed === null ? this.to : this.slider.at) - this.taper), 0, this.count)
  }

  /** Sends the slider there; `seconds`: at an even speed, as play does. */
  send(to: number, seconds?: number) {
    this.to = clamp(to, 0, this.end)
    this.speed = seconds ? Math.abs(this.to - this.slider.at) / seconds : null
  }
  /** Opens so that `steps` are fully open. */
  sendOpen(steps: number) {
    this.send(steps <= 0 ? 0 : steps + this.taper)
  }
  hold(to: number) {
    this.held = true
    this.send(to)
  }
  release() {
    this.held = false
    this.sendOpen(this.open)
  }

  gapAt(place: number): number {
    const k = clamp(Math.floor(place), 0, this.count - 1)
    return lerp(this.gap[k], this.gap[k + 1], clamp(place - k, 0, 1))
  }
  /** Half the opening at a place, 0–1 of the widest. */
  opening(place: number): number {
    return (Math.abs(this.gapAt(place)) / this.most) * smooth((this.slider.at - place) / this.taper)
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const before = this.slider.at
    if (this.speed !== null) {
      const left = this.to - this.slider.at
      this.slider.at += Math.sign(left) * Math.min(Math.abs(left), this.speed * dt)
      if (this.slider.at === this.to) this.speed = null
    } else this.slider.at += (this.to - this.slider.at) * Math.min(1, dt * (this.held ? 26 : 4))
    if (Math.abs(this.to - this.slider.at) < 0.004) this.slider.at = this.to
    if (this.open !== this.told) this.onOpen((this.told = this.open))
    const pace = (this.slider.at - before) / Math.max(dt, 1e-3) / this.count
    this.tab.v -= clamp(pace, -2.2, 2.2) * 15 * dt
    const swinging = pull(this.tab, 0, dt, 140, 6, 0.004)
    return this.held || this.slider.at !== this.to || swinging
  }

  settle() {
    this.slider.at = this.to
    this.speed = null
    this.tab = { at: 0, v: 0 }
    if (this.open !== this.told) this.onOpen((this.told = this.open))
  }
}
