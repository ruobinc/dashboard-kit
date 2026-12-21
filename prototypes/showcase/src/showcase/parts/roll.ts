import { ROLL_MS } from "../looks.ts"

const easeOut = (t: number) => 1 - (1 - t) ** 4

/** A value between `from` and `to`, `elapsed` ms into a roll of `ms` (useRoll). Exact at both ends. */
export function rollAt(from: number, to: number, elapsed: number, ms = ROLL_MS) {
  const t = Math.min(1, Math.max(0, elapsed / ms))
  return t >= 1 ? to : from + (to - from) * easeOut(t)
}
