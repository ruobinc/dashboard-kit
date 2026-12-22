// Springs and a clock for the engines of the layouts that are played with.

export type Sprung = { /** Where it is. */ at: number; /** How fast it moves, per second. */ v: number }

/** Moves a spring one step towards `to`; true while it still moves by more than `rest`. */
export function pull(o: Sprung, to: number, dt: number, stiffness = 130, damping = 17, rest = 0.4): boolean {
  o.v += ((to - o.at) * stiffness - o.v * damping) * dt
  o.at += o.v * dt
  if (Math.abs(o.v) > rest * 8 || Math.abs(to - o.at) > rest) return true
  o.at = to
  o.v = 0
  return false
}

/** Frame lengths in seconds: at most a thirtieth, and a usual frame after a rest. */
export class Clock {
  private last: number | null = null
  tick(now: number): number {
    const dt = this.last === null || now - this.last > 200 ? 1 / 60 : Math.min(1 / 30, Math.max(0, (now - this.last) / 1000))
    this.last = now
    return dt
  }
}

export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Slow at both ends, for t from 0 to 1. */
export const smooth = (t: number) => {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}
/** A fixed "random" number from 0 to 1. */
export const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 3.7) * 43758.5453
  return x - Math.floor(x)
}
