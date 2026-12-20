import { hierarchy, packEnclose, packSiblings, treemap, treemapSquarify } from "d3-hierarchy"

import type { Bucket } from "../data/model.ts"

// Pure layout of the main chart's marks inside the plot safe area. Every mark is a
// rounded rect keyed by product × slot; a circle is a rect with width = height and
// rx = r, so a later tween can move any mark between views (stop 3).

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
}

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
}

export type Rule = { key: string; x1: number; y1: number; x2: number; y2: number }

/** An outline drawn around a group of marks (payment method circles). */
export type Ring = { key: string; cx: number; cy: number; r: number }

export type ChartLayout = { marks: Mark[]; labels: Label[]; rules: Rule[]; rings: Ring[] }

export type Formatters = {
  /** Axis label of a bucket, or null to leave it out. */
  bucket: (bucket: Bucket, index: number) => string
  /** A value label (compact). */
  value: (value: number) => string
}

export const markKey = (product: number, slot: number) => `${product}:${slot}`

const total = (b: Bucket) => b.values.reduce((a, v) => a + v, 0)

/** A "nice" tick step: 1, 2, 2.5 or 5 × 10^n. */
export function niceStep(max: number, count = 4) {
  if (max <= 0) return 1
  const raw = max / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= raw) ?? 10
  return step * power
}

// Stacked bars ---------------------------------------------------------------

const AXIS_LEFT = 56
const AXIS_BOTTOM = 28
const TOP_ROOM = 24
const MIN_LABEL_GAP = 64
const MIN_TOTAL_BAND = 40

export function layoutBars(buckets: Bucket[], rect: Rect, fmt: Formatters): ChartLayout {
  const plot = {
    x: rect.x + AXIS_LEFT,
    y: rect.y + TOP_ROOM,
    width: Math.max(0, rect.width - AXIS_LEFT),
    height: Math.max(0, rect.height - AXIS_BOTTOM - TOP_ROOM),
  }
  const max = Math.max(0, ...buckets.map(total))
  const step = niceStep(max)
  const top = Math.max(step, Math.ceil(max / step) * step)
  const scale = (v: number) => (v / top) * plot.height
  const band = buckets.length ? plot.width / buckets.length : 0
  const barWidth = band * 0.68
  const rx = Math.min(4, barWidth / 4)

  const marks: Mark[] = []
  const labels: Label[] = []
  const rules: Rule[] = []
  const baseline = plot.y + plot.height

  for (let v = 0; v <= top + 1e-9; v += step) {
    const y = baseline - scale(v)
    rules.push({ key: `tick-${v}`, x1: plot.x, y1: y, x2: plot.x + plot.width, y2: y })
    labels.push({
      key: `tick-${v}`,
      x: plot.x - 8,
      y: y + 4,
      text: fmt.value(v),
      anchor: "end",
      size: "caption",
      tone: { kind: "muted" },
    })
  }

  const every = Math.max(1, Math.ceil(MIN_LABEL_GAP / Math.max(band, 1)))
  buckets.forEach((b, slot) => {
    const x = plot.x + slot * band + (band - barWidth) / 2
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
        x: x + barWidth / 2,
        y: baseline + 18,
        text: fmt.bucket(b, slot),
        anchor: "middle",
        size: "caption",
        tone: { kind: "muted" },
      })
    }
    if (band >= MIN_TOTAL_BAND && total(b) > 0) {
      labels.push({
        key: `total-${slot}`,
        x: x + barWidth / 2,
        y: y - 8,
        text: fmt.value(total(b)),
        anchor: "middle",
        size: "caption",
        tone: { kind: "ink" },
        weight: "medium",
      })
    }
  })
  return { marks, labels, rules, rings: [] }
}

// Treemap ----------------------------------------------------------------------

const STORE_GAP = 6
const CELL_GAP = 1
const LABEL_MIN_W = 64
const LABEL_MIN_H = 40
const VALUE_MIN_H = 56
/** Rough width of one caption character (12 px, medium), to keep a store name inside its cell. */
const CAPTION_CHAR = 6.4

type TreeDatum = { id?: string; slot?: number; product?: number; value?: number; children?: TreeDatum[] }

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
  // big one's. Re-weight each store until its drawn area matches its share (3 passes).
  const weights = buckets.map(() => 1)
  let laid = buildTreemap(buckets, rect, weights)
  for (let pass = 0; pass < 3; pass++) {
    const drawn = buckets.map(() => 0)
    for (const leaf of laid.leaves()) drawn[leaf.data.slot ?? 0] += (leaf.x1 - leaf.x0) * (leaf.y1 - leaf.y0)
    const drawnAll = drawn.reduce((a, v) => a + v, 0)
    buckets.forEach((b, slot) => {
      const want = total(b) / sumAll
      const got = drawn[slot] / drawnAll
      if (want > 0 && got > 0) weights[slot] *= want / got
    })
    laid = buildTreemap(buckets, rect, weights)
  }

  for (const leaf of laid.leaves()) {
    const { product = 0, slot = 0 } = leaf.data
    const w = Math.max(0, leaf.x1 - leaf.x0)
    const h = Math.max(0, leaf.y1 - leaf.y0)
    marks.push({ key: markKey(product, slot), product, slot, x: rect.x + leaf.x0, y: rect.y + leaf.y0, w, h, rx: Math.min(3, w / 2, h / 2) })
  }
  for (const store of laid.children ?? []) {
    const w = store.x1 - store.x0
    const h = store.y1 - store.y0
    if (w < LABEL_MIN_W || h < LABEL_MIN_H) continue
    // The label sits in the store's largest cell (its top-left after sorting).
    const first = store.children?.[0]
    const tone: LabelTone = { kind: "series", product: first?.data.product ?? 0 }
    const cellW = first ? first.x1 - first.x0 : 0
    const cellH = first ? first.y1 - first.y0 : 0
    const name = store.data.id ?? ""
    if (cellW < LABEL_MIN_W || cellH < LABEL_MIN_H || name.length * CAPTION_CHAR > cellW - 12) continue
    labels.push({
      key: `store-${store.data.slot}`,
      x: rect.x + store.x0 + 8,
      y: rect.y + store.y0 + 18,
      text: name,
      anchor: "start",
      size: "caption",
      tone,
      weight: "medium",
    })
    if (cellH >= VALUE_MIN_H) {
      labels.push({
        key: `store-value-${store.data.slot}`,
        x: rect.x + store.x0 + 8,
        y: rect.y + store.y0 + 34,
        text: fmt.value(total(buckets[store.data.slot ?? 0])),
        anchor: "start",
        size: "caption",
        tone,
      })
    }
  }
  return { marks, labels, rules: [], rings: [] }
}

function buildTreemap(buckets: Bucket[], rect: Rect, weights: number[]) {
  const root = hierarchy<TreeDatum>({
    children: buckets.map((b, slot) => ({
      id: b.id,
      slot,
      children: b.values.map((value, product) => ({ product, value: value * weights[slot], slot })),
    })),
  })
    .sum((d) => d.value ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
  return treemap<TreeDatum>()
    .tile(treemapSquarify)
    .size([rect.width, rect.height])
    .paddingInner((node) => (node.depth === 0 ? STORE_GAP : CELL_GAP))
    .round(false)(root)
}

function collapsed(product: number, slot: number, rect: Rect): Mark {
  return { key: markKey(product, slot), product, slot, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, w: 0, h: 0, rx: 0 }
}

// Bubbles ------------------------------------------------------------------------

/** Room under each method circle for its two label lines, in px. */
const BUBBLE_LABEL = 40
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
 */
export function bubbleCircles(buckets: Bucket[], rect: Rect): BubbleCircle[] {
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
  const circles = bubbleCircles(buckets, rect)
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
    labels.push({ key: `method-value-${c.slot}`, x: c.cx, y: c.cy + c.r + 34, text: fmt.value(c.total), anchor: "middle", size: "caption", tone: { kind: "muted" } })
  }
  return { marks, labels, rules: [], rings }
}
