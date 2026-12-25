// The scale of an axis whose values one far-out thing would push into a corner. An even scale as long as the
// things spread over it; else the crowded end is drawn out, smoothly, and the marks say so.

export type AxisScale = {
  /** From 0 at the lowest value to 1 at the highest; the order never changes. */
  place: (v: number) => number
  uneven: boolean
  /** Places of even steps of the value: they lie closer where the scale is drawn together. */
  steps: number[]
  /** Round values between the ends, for the lower and the upper half of the axis, the best placed first. */
  round: { value: number; place: number }[][]
}

/** The scale is even when more than this share of the things needs more than `REACH` of it. */
const CROWD = 0.85
const REACH = 0.42
/** Where the end of the crowd comes to lie on an uneven one. */
const TO = 0.62
/** The most the crowded end is drawn out. */
const MOST = 150

/** 1, 2 or 5 times a power of ten. */
function roundValue(v: number): number {
  if (v === 0) return 0
  const power = 10 ** Math.floor(Math.log10(Math.abs(v)))
  const [near] = [1, 2, 5, 10].sort((a, b) => Math.abs(Math.abs(v) / power - a) - Math.abs(Math.abs(v) / power - b))
  return Math.sign(v) * near * power
}

export function axisScale(values: readonly number[]): AxisScale {
  const [low, high] = [Math.min(...values), Math.max(...values)]
  const span = high - low || 1
  const part = (v: number) => Math.max(0, Math.min(1, (v - low) / span))
  const order = values.map(part).sort((a, b) => a - b)
  const last = Math.floor((order.length - 1) * CROWD)
  const crowd = order[last]
  const mirrored = 1 - order[order.length - 1 - last]
  // Few things are never drawn out, and neither are those that all but share one value.
  const flip = mirrored < crowd
  const reach = Math.min(crowd, mirrored)
  if (order.length < 6 || reach >= REACH || reach < 0.005) return { place: part, uneven: false, steps: [], round: [] }
  const bend = (u: number, k: number) => Math.log1p(k * u) / Math.log1p(k)
  let k = 1
  while (k < MOST && bend(reach, k) < TO) k *= 1.1
  const place = (v: number) => (flip ? 1 - bend(1 - part(v), k) : bend(part(v), k))
  const back = (p: number) => low + span * (flip ? 1 - Math.expm1((1 - p) * Math.log1p(k)) / k : Math.expm1(p * Math.log1p(k)) / k)
  const round = [[0.25, 0.3, 0.2], [0.75, 0.7, 0.8]].map((places) => [...new Set(places.map((p) => roundValue(back(p))))].filter((v) => v > low && v < high).map((value) => ({ value, place: place(value) })))
  return { place, uneven: true, steps: Array.from({ length: 11 }, (_, i) => place(low + (span * i) / 10)), round }
}
