// The line a viewer draws, as plain numbers: `FINE` points per step, so it keeps the shape of the hand
// between the steps. The first point is the last known value; null is not drawn yet.

export const FINE = 8

export type Stroke = readonly (number | null)[]

/** Nothing drawn: only the known value it starts from. */
export const emptyStroke = (steps: number, from: number): Stroke => [from, ...Array.from({ length: steps * FINE }, () => null)]

/** The stroke through given step values, drawn up to `share` of its length. */
export function strokeOf(from: number, values: readonly number[], share = 1): Stroke {
  const all = [from, ...values]
  const count = values.length * FINE
  return Array.from({ length: count + 1 }, (_, i) => {
    if (i > count * share) return null
    const k = Math.floor(i / FINE)
    const part = i / FINE - k
    return all[k] + (part ? (all[k + 1] - all[k]) * part : 0)
  })
}

type Pen = { /** In steps after the last known one. */ step: number; value: number }

/** The stroke after the pen moved from `a` to `b`: every point it passed takes its height. The first point stays. */
export function drawOn(stroke: Stroke, a: Pen, b: Pen): Stroke {
  const last = stroke.length - 1
  const at = (p: Pen) => Math.max(1, Math.min(last, Math.round(p.step * FINE)))
  const [i, j] = [at(a), at(b)]
  const out = [...stroke]
  const dir = i <= j ? 1 : -1
  for (let k = i; ; k += dir) {
    out[k] = Math.max(0, i === j ? b.value : a.value + ((b.value - a.value) * (k - i)) / (j - i))
    if (k === j) return out
  }
}

/** Whether it reaches the last step (half a step short is close enough). */
export const reachesEnd = (stroke: Stroke) => stroke.slice(-FINE / 2 - 1).some((v) => v !== null)

/** The parts nobody drew: straight between their ends, level after the last one. */
export function filled(stroke: Stroke): number[] {
  const out: number[] = []
  let before = 0
  stroke.forEach((v, i) => {
    if (v === null) return
    for (let k = before + 1; k < i; k++) out[k] = out[before] + ((v - out[before]) * (k - before)) / (i - before)
    out[i] = v
    before = i
  })
  for (let k = before + 1; k < stroke.length; k++) out[k] = out[before]
  return out
}

/** The value at every step after the known ones. */
export const stepValues = (line: readonly number[]) => line.filter((_, i) => i > 0 && i % FINE === 0)
