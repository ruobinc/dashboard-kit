import { STAGGER, type LookMotion } from "../looks.ts"
import type { Mark } from "./layout.ts"

// The keyed morph between two views (review/stop-1-plan/report.md, section 4).
// A key in both views moves. A key only in the old view shrinks into the
// same-product survivor whose new position is nearest, fading out in 0–500 ms; a
// key only in the new view grows out of the same-product survivor whose old
// position is nearest, fading in at 250–750 ms. Ties go to the lower slot.
// (Stop 1 planned 250 ms fades; the frames showed a near-empty plot mid-switch.
// Stop 3 review: 500 ms fades overlapping by 250 ms looked hazy, so the overlap is now 100 ms.)

// A mark whose series has no survivor (every mark of a dumbbell, which shows totals, and
// every mark when switching to or from one) moves to or from the nearest mark of any
// series instead, so the plot never empties mid-switch (stop F).

// Each look sets its own length (600–900 ms) and easing (looks.ts); the fades keep
// their place in the move: exits over the first 8/15, entries from 2/5 to the end.

/** The length used when no look is given (tests, and the default look's neighbor). */
export const MORPH_MS = 750
/** Unmatched marks fade: exits in 0–400 ms, entries in 300–750 ms (at 750 ms). */
export const EXIT_MS = 400
export const ENTER_START_MS = 300
const DEFAULT_MOTION: LookMotion = { ms: MORPH_MS, ease: "calm" }
/** Labels, axis rules and rings fade out at the start and back in after the move. */
export const LABEL_FADE_MS = 150

export type Geometry = { x: number; y: number; w: number; h: number; rx: number }

export type TransitionItem = {
  key: string
  product: number
  kind: "stay" | "exit" | "enter"
  from: Geometry
  to: Geometry
  /** A dumbbell dot's tone (layout.ts); series marks have none. */
  tone?: Mark["tone"]
  /** 0–1: when the mark starts within the stagger, by its place from left to right. */
  order?: number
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

  /** The nearest visible mark of a whole layout, whatever its series. */
  const nearestAny = (marks: Mark[], target: Geometry) => {
    let best: Mark | null = null
    let bestD = Infinity
    for (const m of marks) {
      if (m.w * m.h <= 0) continue
      const d = distance(m, target)
      if (d < bestD) {
        best = m
        bestD = d
      }
    }
    return best
  }

  const items: TransitionItem[] = []
  for (const m of to) {
    const old = before.get(m.key)
    if (old) {
      items.push({ key: m.key, product: m.product, kind: "stay", from: geometry(old), to: geometry(m), tone: m.tone })
    } else {
      const source = nearest(m.product, m, "old")
      const fallback = byProduct.has(m.product) ? null : nearestAny(from, m)
      const start = source ? geometry(before.get(source.key)!) : fallback ? geometry(fallback) : point(m)
      items.push({ key: m.key, product: m.product, kind: "enter", from: start, to: geometry(m), tone: m.tone })
    }
  }
  for (const m of from) {
    if (after.has(m.key)) continue
    const sink = nearest(m.product, m, "new")
    const fallback = byProduct.has(m.product) ? null : nearestAny(to, m)
    const end = sink ? geometry(sink) : fallback ? geometry(fallback) : point(m)
    items.push({ key: m.key, product: m.product, kind: "exit", from: geometry(m), to: end, tone: m.tone })
  }
  // The stagger order: by where a mark lands (where it leaves from, for an exit), left to right.
  const anchorX = (i: TransitionItem) => center(i.kind === "exit" ? i.from : i.to).x
  const xs = items.map(anchorX)
  const lo = Math.min(...xs)
  const span = Math.max(...xs) - lo
  for (const [n, item] of items.entries()) item.order = span > 0 ? (xs[n] - lo) / span : 0
  return items
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const easeInOutQuint = (t: number) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2)
const easeOutQuart = (t: number) => 1 - (1 - t) ** 4
/** easeOutBack with a small overshoot (about 4%). */
const easeOutBack = (t: number) => {
  const c1 = 0.9
  const c3 = c1 + 1
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
}

/** Most of the way in the first third, then a long, firm stop. */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))

/**
 * A damped spring (damping ratio 0.7, about 4.6% overshoot) that has settled by t = 1:
 * it moves like a thing with weight, not along a curve.
 */
const SPRING_ZETA = 0.7
const SPRING_OMEGA = 9
const springRaw = (t: number) => {
  const wd = SPRING_OMEGA * Math.sqrt(1 - SPRING_ZETA ** 2)
  const decay = Math.exp(-SPRING_ZETA * SPRING_OMEGA * t)
  return 1 - decay * (Math.cos(wd * t) + ((SPRING_ZETA * SPRING_OMEGA) / wd) * Math.sin(wd * t))
}
const SPRING_END = springRaw(1)
/** The tiny remainder at t = 1 (about 0.2%) is blended out over the last fifth, so the end is exact. */
const spring = (t: number) => springRaw(t) + (t > 0.8 ? ((t - 0.8) / 0.2) * (1 - SPRING_END) : 0)

/** The easing curve of each motion character. */
export const EASES: Record<LookMotion["ease"], (t: number) => number> = {
  calm: easeInOut,
  bouncy: easeOutBack,
  heavy: easeInOutQuint,
  crisp: easeOutQuart,
  snap: easeOutExpo,
  spring,
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** Geometry and opacity of one item `elapsed` ms into the morph. */
export function frameAt(item: TransitionItem, elapsed: number, motion: LookMotion = DEFAULT_MOTION) {
  // Staggered start: a mark waits its turn (up to `stagger` of the move), then moves over the rest.
  const stagger = motion.stagger ?? STAGGER
  const delay = (item.order ?? 0) * stagger * motion.ms
  const t = clamp01((elapsed - delay) / (motion.ms * (1 - stagger)))
  // Exact at both ends, whatever rounding the curve has.
  const e = t === 0 ? 0 : t === 1 ? 1 : EASES[motion.ease](t)
  const exitMs = (EXIT_MS / MORPH_MS) * motion.ms
  const enterStart = (ENTER_START_MS / MORPH_MS) * motion.ms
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
      ? 1 - clamp01(elapsed / exitMs)
      : item.kind === "enter"
        ? clamp01((elapsed - enterStart) / (motion.ms - enterStart))
        : 1
  return { ...g, opacity }
}

/** A move this short is a data update (looks.ts UI_MOTION): its labels cross-fade within the move. */
const FAST_MS = 300

/**
 * Opacity of the old and new label layers `elapsed` ms into the morph. A view switch fades
 * the old labels out at the start and the new ones in after the move. A data update
 * cross-fades them within its short move, so the axis never goes missing on a filter click.
 */
export function labelOpacity(elapsed: number, motion: LookMotion = DEFAULT_MOTION) {
  if (motion.ms <= FAST_MS) {
    const t = clamp01(elapsed / motion.ms)
    return { old: 1 - t, next: t }
  }
  return {
    old: 1 - clamp01(elapsed / LABEL_FADE_MS),
    next: clamp01((elapsed - motion.ms) / LABEL_FADE_MS),
  }
}

/** Total length of a switch: the move, then (for a view switch) the new labels fading in. */
export const switchMs = (motion: LookMotion = DEFAULT_MOTION) => (motion.ms <= FAST_MS ? motion.ms : motion.ms + LABEL_FADE_MS)
export const SWITCH_MS = switchMs()
