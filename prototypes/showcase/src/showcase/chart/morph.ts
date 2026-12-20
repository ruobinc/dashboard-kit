import type { Mark } from "./layout.ts"

// The keyed morph between two views (review/stop-1-plan/report.md, section 4).
// A key in both views moves. A key only in the old view shrinks into the
// same-product survivor whose new position is nearest, fading out in 0–500 ms; a
// key only in the new view grows out of the same-product survivor whose old
// position is nearest, fading in at 250–750 ms. Ties go to the lower slot.
// (Stop 1 planned 250 ms fades; the frames showed a near-empty plot mid-switch.
// Stop 3 review: 500 ms fades overlapping by 250 ms looked hazy, so the overlap is now 100 ms.)

export const MORPH_MS = 750
/** Unmatched marks fade: exits in 0–400 ms, entries in 300–750 ms. */
export const EXIT_MS = 400
export const ENTER_START_MS = 300
/** Labels, axis rules and rings fade out at the start and back in after the move. */
export const LABEL_FADE_MS = 150

export type Geometry = { x: number; y: number; w: number; h: number; rx: number }

export type TransitionItem = {
  key: string
  product: number
  kind: "stay" | "exit" | "enter"
  from: Geometry
  to: Geometry
}

const center = (g: Geometry) => ({ x: g.x + g.w / 2, y: g.y + g.h / 2 })
const geometry = (m: Geometry): Geometry => ({ x: m.x, y: m.y, w: m.w, h: m.h, rx: m.rx })
const distance = (a: Geometry, b: Geometry) => {
  const p = center(a)
  const q = center(b)
  return Math.hypot(p.x - q.x, p.y - q.y)
}
/** A zero-size rect at a geometry's center: where a mark with nowhere to go shrinks. */
const point = (g: Geometry): Geometry => ({ ...center(g), w: 0, h: 0, rx: 0 })

/**
 * Pairs the marks of two layouts. `from` may hold the geometry currently drawn
 * (mid-transition), so a switch during a switch starts from where marks are.
 */
export function buildTransition(from: Mark[], to: Mark[]): TransitionItem[] {
  const before = new Map(from.map((m) => [m.key, m]))
  const after = new Map(to.map((m) => [m.key, m]))
  const survivors = to.filter((m) => before.has(m.key)).sort((a, b) => a.slot - b.slot)
  const byProduct = new Map<number, Mark[]>()
  for (const m of survivors) byProduct.set(m.product, [...(byProduct.get(m.product) ?? []), m])

  const nearest = (product: number, target: Geometry, side: "old" | "new") => {
    let best: Mark | null = null
    let bestD = Infinity
    for (const s of byProduct.get(product) ?? []) {
      const g = side === "new" ? s : before.get(s.key)!
      const d = distance(g, target)
      if (d < bestD) {
        best = s
        bestD = d
      }
    }
    return best
  }

  const items: TransitionItem[] = []
  for (const m of to) {
    const old = before.get(m.key)
    if (old) {
      items.push({ key: m.key, product: m.product, kind: "stay", from: geometry(old), to: geometry(m) })
    } else {
      const source = nearest(m.product, m, "old")
      items.push({ key: m.key, product: m.product, kind: "enter", from: source ? geometry(before.get(source.key)!) : point(m), to: geometry(m) })
    }
  }
  for (const m of from) {
    if (after.has(m.key)) continue
    const sink = nearest(m.product, m, "new")
    items.push({ key: m.key, product: m.product, kind: "exit", from: geometry(m), to: sink ? geometry(sink) : point(m) })
  }
  return items
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** Geometry and opacity of one item `elapsed` ms into the morph. */
export function frameAt(item: TransitionItem, elapsed: number) {
  const e = easeInOut(clamp01(elapsed / MORPH_MS))
  const lerp = (a: number, b: number) => a + (b - a) * e
  const g: Geometry = {
    x: lerp(item.from.x, item.to.x),
    y: lerp(item.from.y, item.to.y),
    w: Math.max(0, lerp(item.from.w, item.to.w)),
    h: Math.max(0, lerp(item.from.h, item.to.h)),
    rx: Math.max(0, lerp(item.from.rx, item.to.rx)),
  }
  const opacity =
    item.kind === "exit"
      ? 1 - clamp01(elapsed / EXIT_MS)
      : item.kind === "enter"
        ? clamp01((elapsed - ENTER_START_MS) / (MORPH_MS - ENTER_START_MS))
        : 1
  return { ...g, opacity }
}

/** Opacity of the old and new label layers `elapsed` ms into the morph. */
export function labelOpacity(elapsed: number) {
  return {
    old: 1 - clamp01(elapsed / LABEL_FADE_MS),
    next: clamp01((elapsed - MORPH_MS) / LABEL_FADE_MS),
  }
}

/** Total length of a switch: the move, then the new labels fading in. */
export const SWITCH_MS = MORPH_MS + LABEL_FADE_MS
