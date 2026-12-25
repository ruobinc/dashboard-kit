import { hierarchy, packEnclose, packSiblings, treemap, treemapSquarify } from "d3-hierarchy"

import type { Bucket } from "../data/model.ts"
import type { ChartForm } from "../recipe.types.ts"

// Pure layout of the main chart's marks inside the plot safe area. Labels are
// kept to axes, store and method names; values show on hover (MainChart). Every mark is a
// rounded rect keyed by series × slot; a circle is a rect with width = height and
// rx = r, so the morph can move any mark between views (morph.ts). A waffle draws a
// series × slot as several squares: the first keeps the plain key, the others add
// ":i" and grow out of it. A dumbbell's dots are totals, not series: they have a `tone`
// and no series color.

export type Rect = { x: number; y: number; width: number; height: number }

export type Mark = {
  key: string
  product: number
  slot: number
  x: number
  y: number
  w: number
  h: number
  rx: number
  /**
   * Dumbbell dots: "now" (current total, filled) or "was" (previous total, outlined).
   * "ghost": a race row's shadow, the previous period's running total at the same step.
   * "goal": a race row's goal to date (a thin upright mark; only from a goal column).
   * Bridge steps: "good" or "bad" news by the measure's direction, "flat" for no change, and
   * "net" for the last bar, the net change of all.
   */
  tone?: "now" | "was" | "ghost" | "goal" | "good" | "bad" | "flat" | "net"
}

/** The hover group of a mark: every square of a waffle cell lights up together, and both dots of a dumbbell row. */
export const markGroup = (m: Pick<Mark, "key" | "product" | "slot" | "tone">) => (m.tone ? `bell:${m.slot}` : markKey(m.product, m.slot))

export type LabelTone = { kind: "ink" } | { kind: "muted" } | { kind: "series"; product: number }

export type Label = {
  key: string
  x: number
  y: number
  text: string
  anchor: "start" | "middle" | "end"
  size: "caption" | "body"
  tone: LabelTone
  weight?: "medium"
  /** A label that rides with a mark (a race row's name): it moves with that mark instead of fading. */
  follow?: string
}

/** A line: a value rule, a bridge's zero rule, or a dumbbell's link colored by good or bad news. */
export type Rule = { key: string; x1: number; y1: number; x2: number; y2: number; tone?: "good" | "bad" | "flat" | "zero" }

/** A quiet tile under the marks (a calendar day), or an unusual day (stop L): a glow behind a bar, a ring on a calendar day. */
export type Frame = { key: string; x: number; y: number; w: number; h: number; rx: number; tone?: "glow" | "ring" }

/** An outline drawn around a group of marks (payment method circles). */
export type Ring = { key: string; cx: number; cy: number; r: number }

export type ChartLayout = { marks: Mark[]; labels: Label[]; rules: Rule[]; rings: Ring[]; frames?: Frame[] }

export type Formatters = {
  /** Axis label of a bucket, or null to leave it out. */
  bucket: (bucket: Bucket, index: number) => string
  /** The room a bar's name needs when it is a long one (quarters); fewer are written then. */
  nameWidth?: number
  /** An axis value label (compact), in the unit of the top tick `max`, so ticks never mix units. */
  value: (value: number, max: number) => string
  /** A series' display name (beeswarm lanes). */
  series?: (index: number) => string
  /** A weekday's short name from its getUTCDay() number (calendar header). */
  weekday?: (day: number) => string
  /** The waffle's key: what one square stands for. */
  unit?: (value: number) => string
  /** The dumbbell's key: which dot is the previous period and which the current one. */
  dumbbellKey?: string
  /** Which direction is good news for the measure (dumbbell link color). */
  good?: "up" | "down"
  /** Race: the fixed end of the value axis (the largest running total by the period's end), so bars grow as time runs. */
  raceMax?: number
  /** Race: each row's rank, shown before its name (from the buckets' order when missing). */
  rank?: (bucket: Bucket, index: number) => number
  /** The race's key: what the shadow behind each bar is. */
  raceKey?: string
  /** The key of unusual days (a glow behind the day), shown only when a day glows. */
  unusualKey?: string
  /** The bridge's key: what the steps are changes from. */
  bridgeKey?: string
  /** The race: a thing's goal to date (only from a goal column), drawn as a thin mark on its row. */
  goal?: (bucket: Bucket) => number | undefined
  /** The deck (stop O): the chart runs to the screen's edges, bars carry dates only and names are larger. */
  bleed?: boolean
}

export const markKey = (product: number, slot: number) => `${product}:${slot}`

const total = (b: Bucket) => b.values.reduce((a, v) => a + v, 0)

/** A "nice" tick step: 1, 2, 2.5 or 5 × 10^n. */
export function niceStep(max: number, count = 4) {
  if (max <= 0) return 1
  const raw = max / count
  const power = 10 ** Math.floor(Math.log10(raw))
  // A hair of tolerance: shares that sum to 1.0000000002 must still get the step of 1.
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= raw * (1 - 1e-9)) ?? 10
  return step * power
}

// Shares ------------------------------------------------------------------------

const sumOf = (values: readonly number[]) => values.reduce((a, v) => a + v, 0)
const part = (v: number, whole: number) => (whole > 0 ? v / whole : 0)

/**
 * The race in index form (stop J): each thing's bar over its own total at the same point last
 * period, times 100, so the shadow of every row ends at 100. Things without a base never come
 * here (timeline.ts leaves them out of an index race).
 */
export function toIndex(buckets: Bucket[]): Bucket[] {
  return buckets.map((b) => {
    const was = sumOf(b.previous ?? [])
    const k = was > 0 ? 100 / was : 0
    return { ...b, values: b.values.map((v) => v * k), previous: b.previous?.map((v) => v * k) }
  })
}

/** The buckets in shares: each bar sums to 1; a dumbbell's totals are shares of the period's total. */
export function toShares(form: ChartForm, buckets: Bucket[]): Bucket[] {
  if (form === "bars") return buckets.map((b) => ({ ...b, values: b.values.map((v) => part(v, sumOf(b.values))) }))
  const now = sumOf(buckets.map((b) => sumOf(b.values)))
  const was = sumOf(buckets.map((b) => sumOf(b.previous ?? [])))
  return buckets.map((b) => ({ ...b, values: b.values.map((v) => part(v, now)), previous: b.previous?.map((v) => part(v, was)) }))
}

// Stacked bars ---------------------------------------------------------------

const AXIS_LEFT = 56
const AXIS_BOTTOM = 28
const TOP_ROOM = 24
const MIN_LABEL_GAP = 64

export function layoutBars(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const axis = fmt.bleed ? 0 : AXIS_LEFT
  const plot = {
    x: rect.x + axis,
    y: rect.y + TOP_ROOM,
    width: Math.max(0, rect.width - axis),
    height: Math.max(0, rect.height - AXIS_BOTTOM - TOP_ROOM),
  }
  const max = Math.max(0, ...buckets.map(total))
  const step = niceStep(max)
  const top = fmt.bleed ? Math.max(max, 1e-9) : Math.max(step, Math.ceil(max / step - 1e-9) * step)
  const scale = (v: number) => (v / top) * plot.height
  const band = buckets.length ? plot.width / buckets.length : 0
  const barWidth = band * (fmt.bleed ? 0.9 : 0.68)
  const rx = Math.min(4, barWidth / 4)

  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const baseline = plot.y + plot.height

  for (let v = 0; !fmt.bleed && v <= top + 1e-9; v += step) {
    const y = baseline - scale(v)
    rules.push({ key: `tick-${v}`, x1: plot.x, y1: y, x2: plot.x + plot.width, y2: y })
    labels.push({
      key: `tick-${v}`,
      x: plot.x - 8,
      y: y + 4,
      text: fmt.value(v, top),
      anchor: "end",
      size: "caption",
      tone: { kind: "muted" },
    })
  }

  // On the deck many days are named once a week, few bars each.
  const gapEvery = Math.max(1, Math.ceil(Math.max(fmt.nameWidth ?? 0, fmt.bleed ? 48 : MIN_LABEL_GAP) / Math.max(band, 1)))
  const every = fmt.bleed && buckets.length > 14 ? Math.max(7, gapEvery) : gapEvery
  const large = fmt.bleed && every === 1 && band > 60
  const frames: Frame[] = []
  buckets.forEach((b, slot) => {
    const x = plot.x + slot * band + (band - barWidth) / 2
    // An unusual day glows: a soft band the plot's height behind its bar.
    if (b.unusual) frames.push({ key: `glow-${b.id}`, x: plot.x + slot * band + band * 0.04, y: plot.y, w: band * 0.92, h: plot.height, rx: Math.min(6, band / 4), tone: "glow" })
    let y = baseline
    b.values.forEach((value, product) => {
      const h = scale(value)
      y -= h
      // A 1 px gap between stacked segments; segments under 2 px stay solid.
      const gap = h > 2 ? 1 : 0
      marks.push({ key: markKey(product, slot), product, slot, x, y, w: barWidth, h: Math.max(0, h - gap), rx: Math.min(rx, h / 2) })
    })
    if (slot % every === 0) {
      labels.push({
        key: `bucket-${slot}`,
        // At the screen's edge the first name starts with its bar instead of leaving the screen.
        x: fmt.bleed && slot === 0 && !large ? Math.max(x, plot.x + 6) : x + barWidth / 2,
        y: baseline + 18,
        text: fmt.bucket(b, slot),
        anchor: fmt.bleed && slot === 0 && !large ? "start" : "middle",
        size: large ? "body" : "caption",
        tone: { kind: large ? "ink" : "muted" },
      })
    }
  })
  if (frames.length && fmt.unusualKey) unusualKey(plot.x + (fmt.bleed ? 24 : 0), rect.y, fmt.unusualKey, "glow", labels, frames)
  return { marks, labels, rules, rings: [], frames }
}

/** The unusual-day key: a small swatch drawn like the days it names, and its text. */
function unusualKey(x: number, top: number, text: string, tone: "glow" | "ring", labels: Label[], frames: Frame[]) {
  frames.push({ key: "unusual-swatch", x, y: top + 4, w: 12, h: 12, rx: 3, tone })
  labels.push({ key: "unusual-key", x: x + 18, y: top + 14, text, anchor: "start", size: "caption", tone: { kind: "muted" } })
}

// Treemap ----------------------------------------------------------------------

const STORE_GAP = 6
const TREEMAP_PASSES = 24
const CELL_GAP = 1
/** Height of the name strip above a store (caption line plus a small gap). */
const STORE_LABEL = 16
/** A store gets a name strip when its block is at least this big. */
const STRIP_MIN_W = 80
/** Room kept free at the end of a store name, so it does not touch the next store's name. */
const STRIP_END_PAD = 8
const STRIP_MIN_H = 48
/** Rough width of one caption character (12 px, medium), to keep a store name inside its cell. */
const CAPTION_CHAR = 6.4
const CAPTION_PX = 12
const BODY_PX = 14

/** Rough text width: CJK and full-width characters about 1 em, others about 0.53 em (as Tooltip.tsx estimates). */
export function textWidth(text: string, size = CAPTION_PX) {
  let w = 0
  for (const ch of text) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? size : size * (CAPTION_CHAR / CAPTION_PX)
  return w
}

/** The text, or as much of it as fits in `width` with "…", or "" when under 6 characters would fit. */
export function fitText(text: string, width: number, size = CAPTION_PX) {
  if (textWidth(text, size) <= width) return text
  let out = ""
  for (const ch of text) {
    if (textWidth(`${out}${ch}…`, size) > width) break
    out += ch
  }
  return [...out].length >= 6 || (/[\u3000-\u9fff]/.test(out) && [...out].length >= 3) ? `${out.trimEnd()}…` : ""
}

type TreeDatum = { id?: string; slot?: number; product?: number; value?: number; raw?: number; children?: TreeDatum[] }

const rawValue = (d: TreeDatum, buckets: Bucket[]) => d.raw ?? (d.slot != null ? total(buckets[d.slot]) : 0)

export function layoutTreemap(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const products = buckets[0]?.values.length ?? 0
  const marks: Mark[] = []
  const labels: Label[] = []
  const sumAll = buckets.reduce((a, b) => a + total(b), 0)
  if (sumAll <= 0) {
    buckets.forEach((_, slot) => {
      for (let product = 0; product < products; product++) marks.push(collapsed(product, slot, rect))
    })
    return { marks, labels, rules: [], rings: [] }
  }
  // The gaps between stores and cells take more of a small store's area than of a
  // big one's. Re-weight each store until its drawn area matches its share.
  const weights = buckets.map(() => 1)
  let laid = buildTreemap(buckets, rect, weights, null)
  // Which stores get a name strip is decided once, so the passes converge.
  const strips = new Set((laid.children ?? []).filter((c) => c.y1 - c.y0 >= STRIP_MIN_H && c.x1 - c.x0 >= STRIP_MIN_W).map((c) => c.data.slot ?? 0))
  // Squarify reflows rows as weights change, so the passes are damped and the
  // most proportional layout is kept.
  const spread = (t: typeof laid) => {
    const drawn = buckets.map(() => 0)
    for (const leaf of t.leaves()) drawn[leaf.data.slot ?? 0] += (leaf.x1 - leaf.x0) * (leaf.y1 - leaf.y0)
    const drawnAll = drawn.reduce((a, v) => a + v, 0)
    const ratios = buckets.map((b, slot) => (total(b) > 0 ? drawn[slot] / drawnAll / (total(b) / sumAll) : 1))
    return { drawn, drawnAll, worst: Math.max(...ratios) / Math.min(...ratios) }
  }
  laid = buildTreemap(buckets, rect, weights, strips)
  let best = { laid, worst: spread(laid).worst }
  for (let pass = 0; pass < TREEMAP_PASSES && best.worst > 1.005; pass++) {
    const { drawn, drawnAll } = spread(laid)
    buckets.forEach((b, slot) => {
      const want = total(b) / sumAll
      const got = drawn[slot] / drawnAll
      if (want > 0 && got > 0) weights[slot] *= (want / got) ** 0.7
    })
    laid = buildTreemap(buckets, rect, weights, strips)
    const worst = spread(laid).worst
    if (worst < best.worst) best = { laid, worst }
  }
  laid = best.laid

  for (const leaf of laid.leaves()) {
    const { product = 0, slot = 0 } = leaf.data
    const w = Math.max(0, leaf.x1 - leaf.x0)
    const h = Math.max(0, leaf.y1 - leaf.y0)
    marks.push({ key: markKey(product, slot), product, slot, x: rect.x + leaf.x0, y: rect.y + leaf.y0, w, h, rx: Math.min(3, w / 2, h / 2) })
  }
  for (const store of laid.children ?? []) {
    const first = store.children?.[0]
    // A store with a label strip has its cells pushed down by STORE_LABEL.
    if (!first || first.y0 - store.y0 < STORE_LABEL - 1) continue
    const slot = store.data.slot ?? 0
    const width = store.x1 - store.x0 - STRIP_END_PAD
    const name = fmt.bucket(buckets[slot], slot)
    const text = fitText(name, width)
    if (!text) continue
    labels.push({
      key: `store-${slot}`,
      x: rect.x + store.x0,
      y: rect.y + store.y0 + 12,
      text,
      anchor: "start",
      size: "caption",
      tone: { kind: "ink" },
      weight: "medium",
    })
  }
  return { marks, labels, rules: [], rings: [] }
}

function buildTreemap(buckets: Bucket[], rect: Rect, weights: number[], strips: ReadonlySet<number> | null) {
  const root = hierarchy<TreeDatum>({
    children: buckets.map((b, slot) => ({
      id: b.id,
      slot,
      children: b.values.map((value, product) => ({ product, value: value * weights[slot], raw: value, slot })),
    })),
  })
    .sum((d) => d.value ?? 0)
    // Order by the real values, so re-weighting never reorders stores or cells.
    .sort((a, b) => rawValue(b.data, buckets) - rawValue(a.data, buckets) || (a.data.slot ?? 0) - (b.data.slot ?? 0))
  return treemap<TreeDatum>()
    .tile(treemapSquarify)
    .size([rect.width, rect.height])
    .paddingInner((node) => (node.depth === 0 ? STORE_GAP : CELL_GAP))
    // A name strip on the stage above each store that has room. The weights above
    // keep cell areas proportional to sales despite the strip.
    .paddingTop((node) => (node.depth === 1 && strips?.has(node.data.slot ?? -1) ? STORE_LABEL : 0))
    .round(false)(root)
}


function collapsed(product: number, slot: number, rect: Rect): Mark {
  return { key: markKey(product, slot), product, slot, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, w: 0, h: 0, rx: 0 }
}

// Bubbles ------------------------------------------------------------------------

/** Room under each method circle for its name, in px. */
const BUBBLE_LABEL = 24
/** Inner padding between a method circle and its product circles, as a fraction of its radius. */
const BUBBLE_PADDING = 0.08
/** Gap between method circles, as a fraction of the largest radius. */
const BUBBLE_GAP = 0.12

export type BubbleCircle = { slot: number; total: number; cx: number; cy: number; r: number; inner: { product: number; value: number; cx: number; cy: number; r: number }[] }

/**
 * Area-true bubbles (report section 4, F3):
 * 1. method radius R = k·√total;
 * 2. product circles get raw radii √value, placed with packSiblings, enclosed by E;
 * 3. one global factor s = min(R·(1 − padding) / (k·E)) scales every product circle;
 * 4. method circles are placed with packSiblings, and k fits the group into the rect.
 * `inRow`: side by side instead when that makes them larger (a wide, low area on the deck).
 */
export function bubbleCircles(buckets: Bucket[], rect: Rect, inRow = false): BubbleCircle[] {
  type Inner = { product: number; value: number; x: number; y: number; r: number }
  const methods = buckets.map((b, slot) => {
    const inner: Inner[] = b.values.map((value, product) => ({ product, value, x: 0, y: 0, r: Math.sqrt(Math.max(0, value)) }))
    const visible = inner.filter((c) => c.r > 0)
    packSiblings(visible)
    const enclose = visible.length ? packEnclose(visible) : { x: 0, y: 0, r: 0 }
    return { slot, total: total(b), raw: Math.sqrt(Math.max(0, total(b))), inner, enclose }
  })
  const present = methods.filter((m) => m.raw > 0)
  if (present.length === 0) {
    return methods.map((m) => ({ slot: m.slot, total: 0, cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2, r: 0, inner: m.inner.map((c) => ({ product: c.product, value: 0, cx: rect.x + rect.width / 2, cy: rect.y + rect.height / 2, r: 0 })) }))
  }
  const s = Math.min(...present.map((m) => (m.enclose.r ? (m.raw * (1 - BUBBLE_PADDING)) / m.enclose.r : Infinity)))
  const maxRaw = Math.max(...present.map((m) => m.raw))
  // Fit: the label room is a fixed number of px, so solve for k in two passes.
  let k = 1
  let placed: { x: number; y: number; r: number; m: (typeof methods)[number] }[] = []
  let box = { x0: 0, y0: 0, x1: 0, y1: 0 }
  for (let pass = 0; pass < 3; pass++) {
    const labelRaw = BUBBLE_LABEL / k
    placed = methods.map((m) => ({ x: 0, y: 0, r: m.raw + maxRaw * BUBBLE_GAP + (m.raw > 0 ? labelRaw / 2 : 0), m }))
    packSiblings(placed)
    box = {
      x0: Math.min(...placed.map((p) => p.x - p.r)),
      x1: Math.max(...placed.map((p) => p.x + p.r)),
      y0: Math.min(...placed.map((p) => p.y - p.r)),
      y1: Math.max(...placed.map((p) => p.y + p.r)),
    }
    k = Math.min(rect.width / (box.x1 - box.x0), rect.height / (box.y1 - box.y0))
  }
  const gaps = maxRaw * BUBBLE_GAP * 2 * (present.length - 1)
  const rowK = Math.min(rect.width / (2 * sumOf(present.map((m) => m.raw)) + gaps), Math.max(0, rect.height - BUBBLE_LABEL) / (2 * maxRaw))
  if (inRow && rowK > k) {
    k = rowK
    // Spare width goes between the circles; their middles share one line.
    const spare = (rect.width / k - 2 * sumOf(present.map((m) => m.raw))) / (present.length + 1)
    let x = spare
    placed = methods.map((m) => {
      if (m.raw === 0) return { x: 0, y: 0, r: 0, m }
      const at = { x: x + m.raw, y: 0, r: m.raw, m }
      x += 2 * m.raw + spare
      return at
    })
    box = { x0: 0, x1: rect.width / k, y0: 0, y1: 0 }
  }
  const cx0 = rect.x + rect.width / 2 - ((box.x0 + box.x1) / 2) * k
  const cy0 = rect.y + rect.height / 2 - ((box.y0 + box.y1) / 2) * k
  return placed.map((p) => {
    // Each slot's circle sits in the top part of its packed disc; the label goes below it.
    const labelShift = p.m.raw > 0 ? BUBBLE_LABEL / 2 : 0
    const cx = cx0 + p.x * k
    const cy = cy0 + p.y * k - labelShift
    const R = p.m.raw * k
    return {
      slot: p.m.slot,
      total: p.m.total,
      cx,
      cy,
      r: R,
      inner: p.m.inner.map((c) => ({
        product: c.product,
        value: c.value,
        cx: c.r > 0 ? cx + (c.x - p.m.enclose.x) * s * k : cx,
        cy: c.r > 0 ? cy + (c.y - p.m.enclose.y) * s * k : cy,
        r: c.r * s * k,
      })),
    }
  })
}

export function layoutBubbles(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const circles = bubbleCircles(buckets, rect, fmt.bleed)
  const marks: Mark[] = []
  const labels: Label[] = []
  const rings: Ring[] = []
  for (const c of circles) {
    for (const i of c.inner) {
      marks.push({ key: markKey(i.product, c.slot), product: i.product, slot: c.slot, x: i.cx - i.r, y: i.cy - i.r, w: 2 * i.r, h: 2 * i.r, rx: i.r })
    }
    if (c.r <= 0) continue
    rings.push({ key: `ring-${c.slot}`, cx: c.cx, cy: c.cy, r: c.r })
    labels.push({ key: `method-${c.slot}`, x: c.cx, y: c.cy + c.r + 18, text: fmt.bucket(buckets[c.slot], c.slot), anchor: "middle", size: "body", tone: { kind: "ink" }, weight: "medium" })
  }
  return { marks, labels, rules: [], rings }
}

// Calendar ---------------------------------------------------------------------------

/** Room above the grid for the weekday names. */
const CAL_HEAD = 28
const CAL_GAP = 8
/** Room above the calendar for the unusual-day key. */
const CAL_KEY = 24
/** Room at the top of a day for its number. */
const CAL_DAY = 24
const CAL_PAD = 6
const CAL_TIGHT = 48

/** Monday = 0 … Sunday = 6, from "YYYY-MM-DD". */
const mondayIndex = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7

/**
 * The days of the period on a Monday-first calendar. Each day is a quiet tile with its
 * series stacked from the tile's floor, the largest day filling its tile: the same
 * marks as the day bars, so switching from them folds the bars into weeks.
 */
export function layoutCalendar(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const frames: Frame[] = []
  if (buckets.length === 0) return { marks, labels, rules: [], rings: [], frames }
  // Room above the grid for the unusual-day key, only when a day glows.
  const keyRoom = fmt.unusualKey && buckets.some((b) => b.unusual) ? CAL_KEY : 0
  if (keyRoom) {
    unusualKey(rect.x, rect.y, fmt.unusualKey!, "ring", labels, frames)
    rect = { ...rect, y: rect.y + keyRoom, height: Math.max(0, rect.height - keyRoom) }
  }
  const offset = mondayIndex(buckets[0].id)
  const weeks = Math.ceil((offset + buckets.length) / 7)
  // Weeks too low for a number over each bar (a phone held sideways) keep the bars, closer together.
  const tight = (rect.height - CAL_HEAD - CAL_GAP * (weeks - 1)) / weeks < CAL_TIGHT
  const gap = tight ? 3 : CAL_GAP
  const head = tight ? 20 : CAL_HEAD
  const pad = tight ? 3 : CAL_PAD
  const cellW0 = (rect.width - gap * 6) / 7
  const cellH0 = (rect.height - head - gap * (weeks - 1)) / weeks
  // Keep days roughly square: a one-week period does not stretch into columns.
  const cellH = Math.max(0, Math.min(cellH0, cellW0 * 1.1))
  const cellW = Math.max(0, Math.min(cellW0, cellH0 * (tight ? 4 : 1.8)))
  const gridW = cellW * 7 + gap * 6
  const gridH = head + cellH * weeks + gap * (weeks - 1)
  const x0 = rect.x + (rect.width - gridW) / 2
  const y0 = rect.y + (rect.height - gridH) / 2

  for (let col = 0; col < 7; col++) {
    // getUTCDay numbers, Monday first.
    const day = (col + 1) % 7
    labels.push({ key: `weekday-${col}`, x: x0 + col * (cellW + gap) + cellW / 2, y: y0 + head - 12, text: fmt.weekday?.(day) ?? "", anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  const max = Math.max(0, ...buckets.map(total))
  const dayRoom = tight ? pad : CAL_DAY
  const fillMax = Math.max(0, cellH - dayRoom - pad)
  buckets.forEach((b, slot) => {
    const i = offset + slot
    const x = x0 + (i % 7) * (cellW + gap)
    const y = y0 + head + Math.floor(i / 7) * (cellH + gap)
    frames.push({ key: `day-${slot}`, x, y, w: cellW, h: cellH, rx: 8 })
    if (b.unusual) frames.push({ key: `glow-${b.id}`, x, y, w: cellW, h: cellH, rx: 8, tone: "ring" })
    const dayOfMonth = Number(b.id.slice(8, 10))
    if (!tight) labels.push({
      key: `date-${slot}`,
      x: x + 8,
      y: y + 17,
      text: (slot === 0 || dayOfMonth === 1) && cellW >= 60 ? fmt.bucket(b, slot) : String(dayOfMonth),
      anchor: "start",
      size: "caption",
      tone: { kind: "muted" },
    })
    const w = Math.max(0, cellW - pad * 2)
    let top = y + cellH - pad
    b.values.forEach((value, product) => {
      const h = max > 0 ? (value / max) * fillMax : 0
      top -= h
      const seam = h > 2 ? 1 : 0
      marks.push({ key: markKey(product, slot), product, slot, x: x + pad, y: top, w, h: Math.max(0, h - seam), rx: Math.min(3, h / 2) })
    })
  })
  return { marks, labels, rules: [], rings: [], frames }
}

// Waffle -------------------------------------------------------------------------------

/** Squares to a row: 10, or 5 when tall narrow columns fill the stage better. Both count easily. */
const WAFFLE_COLS = [10, 5] as const
/** The largest category gets at most this many squares; the unit is rounded up to a nice amount. */
export const WAFFLE_MAX_SQUARES = 150
const WAFFLE_GAP = 2
const WAFFLE_MAX_CELL = 30
const WAFFLE_TOP = 28
const WAFFLE_BOTTOM = 32

/** The smallest 1, 2, 2.5 or 5 × 10^n at or above `raw`. */
export function niceUnit(raw: number) {
  if (!(raw > 0)) return 1
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= raw - 1e-9 * power) ?? 10
  return step * power
}

/** Squares per series for one bucket: the bucket's total rounded, split by largest remainder. */
export function waffleCounts(values: number[], unit: number): number[] {
  const want = Math.round(values.reduce((a, v) => a + v, 0) / unit)
  const raw = values.map((v) => Math.max(0, v) / unit)
  const counts = raw.map(Math.floor)
  let left = want - counts.reduce((a, v) => a + v, 0)
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; left > 0 && k < order.length; k++, left--) counts[order[k].i]++
  return counts
}

/**
 * A few categories, side by side, as columns of squares that each stand for one
 * fixed amount (the key at the top left says how much). Squares fill from the bottom,
 * series by series, ten (or five) to a row.
 */
export function layoutWaffle(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const n = buckets.length
  const maxTotal = Math.max(0, ...buckets.map(total))
  const baseline = rect.y + rect.height - WAFFLE_BOTTOM
  const band = n ? rect.width / n : 0
  if (maxTotal <= 0) {
    buckets.forEach((b, slot) =>
      b.values.forEach((_, product) => marks.push({ key: markKey(product, slot), product, slot, x: rect.x + band * (slot + 0.5), y: baseline, w: 0, h: 0, rx: 0 }))
    )
    return { marks, labels, rules: [], rings: [] }
  }
  const unit = niceUnit(maxTotal / WAFFLE_MAX_SQUARES)
  const counts = buckets.map((b) => waffleCounts(b.values, unit))
  const maxSquares = Math.max(1, ...counts.map((c) => c.reduce((a, v) => a + v, 0)))
  const fit = (cols: number) => Math.min((band * 0.78) / cols, (rect.height - WAFFLE_TOP - WAFFLE_BOTTOM) / Math.ceil(maxSquares / cols), WAFFLE_MAX_CELL)
  const cols = WAFFLE_COLS.reduce((best, c) => (fit(c) > fit(best) + 1e-9 ? c : best))
  const step = fit(cols)
  const size = Math.max(0, step - WAFFLE_GAP)
  const gridW = step * cols - WAFFLE_GAP

  buckets.forEach((b, slot) => {
    const left = rect.x + band * slot + (band - gridW) / 2
    let k = 0
    counts[slot].forEach((count, product) => {
      if (count === 0) marks.push({ key: markKey(product, slot), product, slot, x: left + gridW / 2, y: baseline, w: 0, h: 0, rx: 0 })
      for (let i = 0; i < count; i++, k++) {
        const col = k % cols
        const row = Math.floor(k / cols)
        marks.push({
          key: i === 0 ? markKey(product, slot) : `${markKey(product, slot)}:${i}`,
          product,
          slot,
          x: left + col * step,
          y: baseline - (row + 1) * step + WAFFLE_GAP,
          w: size,
          h: size,
          rx: Math.min(2, size / 4),
        })
      }
    })
    const name = fmt.bucket(b, slot)
    const room = band - 8
    labels.push({
      key: `waffle-${slot}`,
      x: left + gridW / 2,
      y: baseline + 22,
      text: fitText(name, room, BODY_PX) || [...name][0],
      anchor: "middle",
      size: "body",
      tone: { kind: "ink" },
      weight: "medium",
    })
  })
  if (fmt.unit) labels.push({ key: "waffle-unit", x: rect.x, y: rect.y + 14, text: fmt.unit(unit), anchor: "start", size: "caption", tone: { kind: "muted" } })
  return { marks, labels, rules: [], rings: [] }
}

// Beeswarm -----------------------------------------------------------------------------

/** Room on the left for the lane names. */
const SWARM_LEFT = 128
const SWARM_RIGHT = 12
const SWARM_BOTTOM = 28
const SWARM_MAX_R = 9
const SWARM_MIN_R = 2
/** Space between neighboring dots, in px. */
const SWARM_GAP = 1.5

/**
 * Offsets from the lane's center line so that no two dots overlap, nearest the line
 * first. `xs` must be sorted. Returns null when a dot would leave the lane.
 */
export function dodge(xs: number[], r: number, half: number): number[] | null {
  const d = 2 * r + SWARM_GAP
  const ys: number[] = []
  for (let i = 0; i < xs.length; i++) {
    const near: number[] = []
    for (let j = i - 1; j >= 0 && xs[i] - xs[j] < d; j--) near.push(j)
    const candidates = [0]
    for (const j of near) {
      const dy = Math.sqrt(Math.max(0, d * d - (xs[i] - xs[j]) ** 2))
      candidates.push(ys[j] + dy, ys[j] - dy)
    }
    candidates.sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)
    const y = candidates.find((c) => near.every((j) => Math.hypot(xs[i] - xs[j], c - ys[j]) >= d - 1e-6))
    if (y === undefined || Math.abs(y) > half - r) return null
    ys.push(y)
  }
  return ys
}

/**
 * Many things (stores, agents, pages), one dot per thing in a lane per series, placed by
 * its value: the spread, the clusters and the outliers. Dots keep the treemap's keys, so
 * a treemap of the same field folds its cells into dots. Lanes of unchecked series are left out.
 */
export function layoutBeeswarm(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const products = buckets[0]?.values.length ?? 0
  const lanes = Array.from({ length: products }, (_, p) => p).filter((p) => buckets.some((b) => b.values[p] > 0))
  if (lanes.length === 0) return { marks, labels, rules, rings: [] }
  const plot = { x: rect.x + SWARM_LEFT, width: Math.max(0, rect.width - SWARM_LEFT - SWARM_RIGHT) }
  const max = Math.max(0, ...buckets.flatMap((b) => lanes.map((p) => b.values[p])))
  const step = niceStep(max)
  const top = Math.max(step, Math.ceil(max / step) * step)
  const laneH = (rect.height - SWARM_BOTTOM) / lanes.length
  const bottom = rect.y + rect.height - SWARM_BOTTOM

  // One dot size for every lane: the largest that fits the most crowded lane.
  const columns = lanes.map((p) => {
    const items = buckets.map((b, slot) => ({ slot, x: plot.x + (Math.max(0, b.values[p]) / top) * plot.width })).sort((a, b) => a.x - b.x || a.slot - b.slot)
    return { p, items }
  })
  let r = Math.min(SWARM_MAX_R, laneH / 4)
  let placed = columns.map((c) => dodge(c.items.map((i) => i.x), r, laneH / 2))
  while (placed.some((ys) => ys === null) && r > SWARM_MIN_R) {
    r = Math.max(SWARM_MIN_R, r * 0.88)
    placed = columns.map((c) => dodge(c.items.map((i) => i.x), r, laneH / 2))
  }

  columns.forEach((c, lane) => {
    const cy = rect.y + laneH * (lane + 0.5)
    // At the smallest size a crowded lane may still overflow: clamp it to the lane.
    const ys = placed[lane] ?? clampedDodge(c.items.map((i) => i.x), r, laneH / 2)
    c.items.forEach((item, i) => {
      const y = cy + ys[i]
      marks.push({ key: markKey(c.p, item.slot), product: c.p, slot: item.slot, x: item.x - r, y: y - r, w: 2 * r, h: 2 * r, rx: r })
    })
    const name = fmt.series?.(c.p) ?? ""
    const room = SWARM_LEFT - 16
    labels.push({
      key: `lane-${c.p}`,
      x: rect.x,
      y: cy + 4,
      text: fitText(name, room, fmt.bleed ? BODY_PX : CAPTION_PX),
      anchor: "start",
      size: fmt.bleed ? "body" : "caption",
      tone: { kind: "ink" },
      weight: "medium",
    })
  })
  for (let v = 0; v <= top + 1e-9; v += step) {
    const x = plot.x + (v / top) * plot.width
    rules.push({ key: `tick-${v}`, x1: x, y1: rect.y, x2: x, y2: bottom })
    labels.push({ key: `tick-${v}`, x, y: bottom + 18, text: fmt.value(v, top), anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  return { marks, labels, rules, rings: [] }
}

/** The dodge with dots kept inside the lane, overlapping where they must. */
function clampedDodge(xs: number[], r: number, half: number): number[] {
  const ys = dodge(xs, r, Infinity) ?? xs.map(() => 0)
  const limit = Math.max(0, half - r)
  return ys.map((y) => Math.max(-limit, Math.min(limit, y)))
}

// Dumbbell -----------------------------------------------------------------------------

const BELL_LABEL_MAX = 200
const BELL_RIGHT = 16
/** Room above the rows for the key (○ previous ● current). */
const BELL_TOP = 28
const BELL_BOTTOM = 28
/** A change that rounds to 0.0% (as the tooltip shows it) is drawn as flat. */
export const BELL_FLAT = 0.0005

/**
 * Up to 12 categories, one row each: an outlined dot at the previous period's total,
 * a filled dot at the current one, and a line between them in good- or bad-news color.
 * The axis starts near the smallest total, not at zero: the dots compare positions.
 */
export function layoutDumbbell(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const n = buckets.length
  if (n === 0) return { marks, labels, rules, rings: [] }
  const now = buckets.map(total)
  const was = buckets.map((b) => (b.previous ?? []).reduce((a, v) => a + v, 0))
  const lo = Math.min(...now, ...was)
  const hi = Math.max(...now, ...was)
  const step = niceStep(Math.max(hi - lo, hi * 0.05, 1e-9))
  const start = Math.max(0, Math.floor(lo / step) * step)
  const end = Math.max(start + step, Math.ceil(hi / step) * step)
  const labelW = Math.min(BELL_LABEL_MAX, rect.width * 0.24)
  const x0 = rect.x + labelW
  const width = Math.max(0, rect.width - labelW - BELL_RIGHT)
  const sx = (v: number) => x0 + ((v - start) / (end - start)) * width
  const rowH = (rect.height - BELL_TOP - BELL_BOTTOM) / n
  const r = Math.max(3, fmt.bleed ? Math.min(14, rowH * 0.26) : Math.min(6, rowH * 0.2))
  const bottom = rect.y + rect.height - BELL_BOTTOM

  for (let v = start; v <= end + 1e-9 * end; v += step) {
    const x = sx(v)
    rules.push({ key: `tick-${v}`, x1: x, y1: rect.y + BELL_TOP, x2: x, y2: bottom })
    labels.push({ key: `tick-${v}`, x, y: bottom + 18, text: fmt.value(v, end), anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  buckets.forEach((b, slot) => {
    const cy = rect.y + BELL_TOP + rowH * (slot + 0.5)
    const xw = sx(was[slot])
    const xn = sx(now[slot])
    // No previous total: no rate of change (the tooltip shows none either), so the link is flat.
    const change = was[slot] > 0 ? (now[slot] - was[slot]) / was[slot] : 0
    const up = change > 0
    const tone = Math.abs(change) < BELL_FLAT ? "flat" : up === ((fmt.good ?? "up") === "up") ? "good" : "bad"
    rules.push({ key: `link-${slot}`, x1: xw, y1: cy, x2: xn, y2: cy, tone })
    marks.push({ key: `was:${slot}`, product: -1, slot, x: xw - r, y: cy - r, w: 2 * r, h: 2 * r, rx: r, tone: "was" })
    marks.push({ key: `now:${slot}`, product: -1, slot, x: xn - r, y: cy - r, w: 2 * r, h: 2 * r, rx: r, tone: "now" })
    const name = fmt.bucket(b, slot)
    const room = labelW - 16
    labels.push({
      key: `row-${slot}`,
      x: rect.x,
      y: cy + 4,
      text: fitText(name, room, fmt.bleed ? BODY_PX : CAPTION_PX),
      anchor: "start",
      size: fmt.bleed ? "body" : "caption",
      tone: { kind: "ink" },
      weight: "medium",
    })
  })
  if (fmt.dumbbellKey) labels.push({ key: "bell-key", x: x0, y: rect.y + 14, text: fmt.dumbbellKey, anchor: "start", size: "caption", tone: { kind: "muted" } })
  return { marks, labels, rules, rings: [] }
}

// Bridge -----------------------------------------------------------------------------

/** Room above the rows for the bridge's key. */
const BRIDGE_TOP = 28
const BRIDGE_BOTTOM = 28
const BRIDGE_RIGHT = 16
/** The smallest drawn step, so a change that rounds to nothing still marks its row. */
const BRIDGE_MIN_W = 2

/**
 * What drove the change (stop L): one row per category, each its change from the previous
 * period as a floating step that starts where the one above ended, largest rise first; the
 * last row (NET, model.ts) is the net change, a bar from zero. The axis is the change, so a
 * 2% move of a large total is as readable as the total would hide it. Steps are good- or
 * bad-news colored by the measure's direction; a thin rule joins each step to the next.
 */
export function layoutBridge(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const n = buckets.length
  if (n === 0) return { marks, labels, rules, rings: [] }
  const change = buckets.map((b) => total(b) - sumOf(b.previous ?? []))
  // Where each step starts and ends; the last bucket (NET) starts at zero.
  const spans: [number, number][] = []
  let run = 0
  change.forEach((d, i) => {
    if (i === n - 1) spans.push([0, d])
    else {
      spans.push([run, run + d])
      run += d
    }
  })
  const lo = Math.min(0, ...spans.flat())
  const hi = Math.max(0, ...spans.flat())
  const step = niceStep(Math.max(hi - lo, 1e-9))
  const start = Math.floor(lo / step + 1e-9) * step
  const end = Math.max(start + step, Math.ceil(hi / step - 1e-9) * step)
  const labelW = Math.min(BELL_LABEL_MAX, rect.width * 0.24)
  const x0 = rect.x + labelW
  const width = Math.max(0, rect.width - labelW - BRIDGE_RIGHT)
  const sx = (v: number) => x0 + ((v - start) / (end - start)) * width
  const top = rect.y + BRIDGE_TOP
  const bottom = rect.y + rect.height - BRIDGE_BOTTOM
  const rowH = (bottom - top) / Math.max(n, LIMIT_BRIDGE_ROWS)
  const barH = Math.max(6, Math.min(28, rowH * 0.56))
  const rx = Math.min(4, barH / 4)
  const unit = Math.max(Math.abs(start), Math.abs(end))
  const good = fmt.good ?? "up"

  for (let v = start; v <= end + 1e-9 * unit; v += step) {
    const x = sx(v)
    const zero = Math.abs(v) < step * 1e-6
    rules.push({ key: `tick-${v}`, x1: x, y1: top, x2: x, y2: bottom, tone: zero ? "zero" : undefined })
    const text = zero ? fmt.value(0, unit) : `${v > 0 ? "+" : "−"}${fmt.value(Math.abs(v), unit)}`
    labels.push({ key: `tick-${v}`, x, y: bottom + 18, text, anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  spans.forEach(([a, b], slot) => {
    const cy = top + rowH * (slot + 0.5)
    const y = cy - barH / 2
    const left = sx(Math.min(a, b))
    const w = Math.max(BRIDGE_MIN_W, sx(Math.max(a, b)) - left)
    const d = change[slot]
    const net = slot === n - 1
    const flat = Math.abs(d) < 1e-9
    const tone = net ? "net" : flat ? "flat" : (d > 0) === (good === "up") ? "good" : "bad"
    marks.push({ key: `step:@${buckets[slot].id}`, product: -1, slot, x: flat ? sx(a) - BRIDGE_MIN_W / 2 : left, y, w, h: barH, rx: Math.min(rx, w / 2), tone })
    // The step's end joins the next step's start (the net bar starts at zero, so the last join is skipped).
    if (slot < n - 2) rules.push({ key: `join-${slot}`, x1: sx(b), y1: y + barH, x2: sx(b), y2: cy + rowH - barH / 2 })
    labels.push({
      key: `row-${slot}`,
      x: rect.x,
      y: cy + 4,
      text: fitText(fmt.bucket(buckets[slot], slot), labelW - 16, fmt.bleed ? BODY_PX : CAPTION_PX),
      anchor: "start",
      size: fmt.bleed ? "body" : "caption",
      tone: { kind: "ink" },
      weight: net ? "medium" : undefined,
    })
  })
  if (fmt.bridgeKey) labels.push({ key: "bridge-key", x: x0, y: rect.y + 14, text: fmt.bridgeKey, anchor: "start", size: "caption", tone: { kind: "muted" } })
  return { marks, labels, rules, rings: [] }
}

/** Bridge rows keep their height with fewer categories, so a filter does not stretch the steps. */
const LIMIT_BRIDGE_ROWS = 5

// Race (the timeline layout) --------------------------------------------------------

const RACE_LABEL_MAX = 200
const RACE_RIGHT = 16
const RACE_TOP = 8
/** Room above the rows for the race's key. */
const RACE_KEY = 20
/** The top of the race's rows, below its key: a pin never goes higher (MainChart). */
export const RACE_PIN_TOP = RACE_TOP + RACE_KEY
const RACE_BOTTOM = 28
/** The shadow band reaches this far above and below its bar. */
const GHOST_PAD = 5
/** The goal mark's width. */
const GOAL_W = 3

/** Keys of a race row follow the thing, not its place, so a new order moves the bars. */
export const raceKey = (product: number, id: string) => `${product}:@${id}`

/**
 * The timeline's chart: one row per thing, in rank order, its running total as a stacked
 * bar. Behind each bar a quiet band reaches the previous period's running total at the
 * same step: ahead of last period's pace when the bar passes it. The value axis is fixed
 * to `fmt.raceMax`, so bars grow as time runs; keys follow the thing, so overtaking moves
 * whole bars.
 */
export function layoutRace(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const n = buckets.length
  if (n === 0) return { marks, labels, rules, rings: [] }
  const labelW = Math.min(RACE_LABEL_MAX, rect.width * 0.24)
  const x0 = rect.x + labelW
  const width = Math.max(0, rect.width - labelW - RACE_RIGHT)
  const most = Math.max(fmt.raceMax ?? 0, ...buckets.map((b) => Math.max(total(b), sumOf(b.previous ?? []), fmt.goal?.(b) ?? 0)))
  const step = niceStep(most)
  const top = Math.max(step, Math.ceil(most / step - 1e-9) * step)
  const sx = (v: number) => (v / top) * width
  const bottom = rect.y + rect.height - RACE_BOTTOM
  const top0 = RACE_TOP + (fmt.raceKey ? RACE_KEY : 0)
  const rowH = (bottom - rect.y - top0) / Math.max(n, LIMIT_ROWS)
  const barH = Math.max(6, Math.min(28, rowH * 0.5))
  const rx = Math.min(4, barH / 4)

  for (let v = 0; v <= top + 1e-9 * top; v += step) {
    const x = x0 + sx(v)
    rules.push({ key: `tick-${v}`, x1: x, y1: rect.y + top0, x2: x, y2: bottom })
    labels.push({ key: `tick-${v}`, x, y: bottom + 18, text: fmt.value(v, top), anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  buckets.forEach((b, slot) => {
    const cy = rect.y + top0 + rowH * (slot + 0.5)
    const y = cy - barH / 2
    const was = sumOf(b.previous ?? [])
    marks.push({ key: `ghost:@${b.id}`, product: -1, slot, x: x0, y: y - GHOST_PAD, w: sx(was), h: barH + GHOST_PAD * 2, rx: rx + 2, tone: "ghost" })
    let x = x0
    b.values.forEach((value, product) => {
      const w = sx(value)
      const gap = w > 2 ? 1 : 0
      marks.push({ key: raceKey(product, b.id), product, slot, x, y, w: Math.max(0, w - gap), h: barH, rx: Math.min(rx, w / 2) })
      x += w
    })
    const goal = fmt.goal?.(b)
    if (goal !== undefined)
      marks.push({ key: `goal:@${b.id}`, product: -1, slot, x: x0 + sx(goal) - GOAL_W / 2, y: y - GHOST_PAD - 2, w: GOAL_W, h: barH + GHOST_PAD * 2 + 4, rx: 1, tone: "goal" })
    const rank = fmt.rank?.(b, slot) ?? slot + 1
    // The rank stays with the row's place; the name rides with the thing's bar (MainChart).
    labels.push({ key: `rank-${slot}`, x: rect.x, y: cy + 4, text: String(rank), anchor: "start", size: "caption", tone: { kind: "muted" } })
    labels.push({
      key: `row-${b.id}`,
      follow: `ghost:@${b.id}`,
      x: rect.x + 24,
      y: cy + 4,
      text: fitText(fmt.bucket(b, slot), labelW - 24 - 12),
      anchor: "start",
      size: "caption",
      tone: { kind: "ink" },
      weight: "medium",
    })
  })
  if (fmt.raceKey) labels.push({ key: "race-key", x: x0, y: rect.y + 14, text: fmt.raceKey, anchor: "start", size: "caption", tone: { kind: "muted" } })
  return { marks, labels, rules, rings: [] }
}

/** Rows keep their height when fewer things race, so a filter does not stretch the bars. */
const LIMIT_ROWS = 10
