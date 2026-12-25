import type { Rect } from "./layout"
import { clamp, Clock, pull, type Sprung } from "./spring.ts"

// The strings: each one rests in the shape of its line and swings around it when it is plucked. One can
// lie over another and be shifted along the time axis.

/** Points per string. */
export const POINTS = 136
/** The highest swing, in px. */
const MOST = 46

/** Up to here a line is drawn as it is, in units of its spread; what is further out comes closer, at most `FURTHEST` away. */
const KNEE = 1.6
const FURTHEST = 2.5
/** Whether a value is drawn closer than it is. */
export const farOut = (v: number) => Math.abs(v) > KNEE + 0.3
/** Where a value is drawn: one far-out step neither flattens the others nor runs into the strings around. */
export const drawn = (v: number) => (Math.abs(v) <= KNEE ? v : Math.sign(v) * (KNEE + (FURTHEST - KNEE) * Math.tanh((Math.abs(v) - KNEE) / (FURTHEST - KNEE))))

export type StringsFrame = {
  x: number
  width: number
  top: number
  /** Height for the strings; the dates stand below. */
  height: number
}

export function stringsFrame(plot: Rect, names: number): StringsFrame {
  const x = plot.x + names
  return { x, width: plot.x + plot.width - x - 24, top: plot.y + 6, height: plot.height - 34 }
}

export class Wire {
  y: Sprung
  /** Height of one unit of the shape, in px. */
  size = 0
  /** Shifted sideways by this, in px. */
  shift: Sprung = { at: 0, v: 0 }
  /** 1 bright, less while others are in front. */
  light = 1
  readonly u = new Float32Array(POINTS)
  readonly v = new Float32Array(POINTS)
  to = { y: 0, size: 0, light: 1 }
  /** Plucks that are still to come: the time left, in seconds. */
  due: { wait: number; run: () => void }[] = []
  constructor(y: number) {
    this.y = { at: y, v: 0 }
  }
}

export class StringsEngine {
  wires: Wire[]
  frame: StringsFrame
  /** The string laid over another, and that one. */
  pair: [number, number] | null = null
  /** The shift of the upper one, in steps; while it is dragged, the finger decides. */
  lag = 0
  private slide: number | null = null
  private held: { wire: number; y: number } | null = null
  private readonly steps: number
  private readonly clock = new Clock()

  constructor(frame: StringsFrame, count: number, steps: number) {
    this.frame = frame
    this.steps = steps
    this.wires = Array.from({ length: count }, () => new Wire(frame.top + frame.height / 2))
    this.arrange()
  }

  get stepWidth() {
    return this.frame.width / Math.max(1, this.steps - 1)
  }

  /** Gives every string its place: a pair in the middle, the others above and below it. */
  arrange() {
    const { top, height } = this.frame
    const n = this.wires.length
    if (!this.pair) {
      // A little more room over the first one, whose peaks would reach the words above.
      const slot = height / (n + 0.35)
      this.wires.forEach((w, i) => (w.to = { y: top + (i + 0.85) * slot, size: Math.min(slot * 0.33, this.frame.width * 0.07), light: this.wires[i].to.light }))
      return
    }
    const [a, b] = this.pair
    const rest = this.wires.map((_, i) => i).filter((i) => i !== a && i !== b)
    const slot = (height * 0.3) / Math.max(1, rest.length)
    const middle = rest.length ? height * 0.7 : height
    let y = top
    for (const i of rest.filter((i) => i < b)) {
      this.wires[i].to = { y: y + slot / 2, size: slot * 0.27, light: 0.45 }
      y += slot
    }
    for (const i of [a, b]) this.wires[i].to = { y: y + middle / 2, size: Math.min(middle * 0.17, this.frame.width * 0.15), light: 1 }
    y += middle
    for (const i of rest.filter((i) => i > b)) {
      this.wires[i].to = { y: y + slot / 2, size: slot * 0.27, light: 0.45 }
      y += slot
    }
  }

  /** Lights strings by how much they answer: 1 bright, 0 in the background. */
  light(shares: readonly number[] | null) {
    this.wires.forEach((w, i) => (w.to.light = shares ? 0.3 + 0.7 * shares[i] : 1))
  }

  lay(a: number, b: number) {
    this.pair = [a, b]
    this.lag = 0
    this.arrange()
  }
  part() {
    this.pair = null
    this.light(null)
    this.lag = 0
    this.slide = null
    this.arrange()
  }
  /** The upper string is this many steps off its own days. */
  shiftTo(lag: number) {
    this.lag = lag
  }
  hold(wire: number, y: number) {
    this.held = { wire, y }
  }
  drop() {
    this.held = null
    this.slide = null
  }
  /** The upper string follows the finger, `px` from its own days. */
  slideTo(px: number) {
    this.slide = px
  }

  /** The same after a while, in seconds: an answer that comes some days later. */
  pluckLater(wait: number, ...hit: Parameters<StringsEngine["pluck"]>) {
    this.wires[hit[0]].due.push({ wait, run: () => this.pluck(...hit) })
  }

  /** Hits a string at a share of its length, up to `width` points wide. */
  pluck(wire: number, at: number, strength: number, width = 8) {
    const { v } = this.wires[wire]
    for (let i = 1; i < POINTS - 1; i++) v[i] += strength * Math.exp(-(((i - at * POINTS) / width) ** 2)) * 900
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const h = dt / 4
    let swing = 0
    let moving = this.held !== null || this.slide !== null
    this.wires.forEach((w, i) => {
      if (this.held?.wire === i) w.y.at += (this.held.y - w.y.at) * Math.min(1, dt * 30)
      else if (pull(w.y, w.to.y, dt, 120, 20)) moving = true
      w.size += (w.to.size - w.size) * Math.min(1, dt * 9)
      w.light += (w.to.light - w.light) * Math.min(1, dt * 8)
      if (Math.abs(w.to.size - w.size) > 0.1 || Math.abs(w.to.light - w.light) > 0.01) moving = true
      const shift = this.pair?.[0] === i ? (this.slide ?? this.lag * this.stepWidth) : 0
      if (pull(w.shift, shift, dt, 260, 24)) moving = true
      for (const d of w.due) d.wait -= dt
      for (const d of w.due.filter((d) => d.wait <= 0)) d.run()
      w.due = w.due.filter((d) => d.wait > 0)
      if (w.due.length) moving = true
      const { u, v } = w
      for (let k = 0; k < 4; k++) {
        for (let j = 1; j < POINTS - 1; j++) v[j] += ((u[j - 1] + u[j + 1] - 2 * u[j]) * 6800 - v[j] * 3.4 - u[j] * 160) * h
        for (let j = 1; j < POINTS - 1; j++) u[j] = clamp(u[j] + v[j] * h, -MOST, MOST)
      }
      for (let j = 0; j < POINTS; j += 6) swing = Math.max(swing, Math.abs(u[j]))
    })
    if (swing < 0.15 && !moving) this.still()
    return swing >= 0.15 || moving
  }

  private still() {
    for (const w of this.wires) {
      w.u.fill(0)
      w.v.fill(0)
      w.due = []
    }
  }

  settle() {
    for (const [i, w] of this.wires.entries()) {
      w.y = { at: w.to.y, v: 0 }
      w.size = w.to.size
      w.light = w.to.light
      w.shift = { at: this.pair?.[0] === i ? this.lag * this.stepWidth : 0, v: 0 }
    }
    this.still()
  }
}
