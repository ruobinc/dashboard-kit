import type { Rect } from "./layout.ts"

// Where the particles layout's dots rest in one scene. Groups are round clusters in one or
// more rows; the dates are columns of stacked dots. In both, the series lie from the bottom
// up in the same order, so a color is found at the same height in every group. Pure numbers:
// ParticleChart.tsx draws them.

export type ParticleLayout = {
  /** Center of each dot; dots are ordered by series, the same dot at the same index in every scene. */
  x: Float32Array
  y: Float32Array
  /** The group each dot is in. */
  group: Uint16Array
  /** Diameter of a dot. */
  size: number
  /** Where each group's name goes (middle of its first line's top), and its room. */
  labels: { x: number; y: number; width: number }[]
  /** Each group's box, for the hover details. */
  boxes: Rect[]
}

const PAD = 16
/** Room under a cluster for its name. */
const LABEL = 28
/** Room under the columns for the dates. */
const DATES = 24
const GOLDEN = 2.399963

const total = (row: number[]) => row.reduce((a, b) => a + b, 0)

/** Splits `n` groups into rows: one row when the plot is wide enough, never a row of one under a full one. */
export function clusterRows(n: number, plot: Rect): number[][] {
  const shape = plot.width / Math.max(1, plot.height)
  const per = shape < 1 ? Math.ceil(Math.sqrt(n)) : n <= 3 || shape > 3.4 || (shape > 1.7 && n <= 6) ? n : Math.ceil(n / 2)
  const rows: number[][] = []
  for (let i = 0; i < n; i += per) rows.push(Array.from({ length: Math.min(per, n - i) }, (_, j) => i + j))
  return rows
}

/** `cells`: dots per group and series (data/particles.ts splitDots). */
export function layoutParticles(cells: number[][], columns: boolean, plot: Rect): ParticleLayout {
  return columns ? layoutColumns(cells, plot) : layoutClusters(cells, plot)
}

/** Writes each group's points, already ordered bottom to top, to its dots, series by series. */
function assign(cells: number[][], points: (group: number, i: number) => [number, number]) {
  const series = cells[0]?.length ?? 0
  const n = total(cells.map(total))
  const x = new Float32Array(n)
  const y = new Float32Array(n)
  const group = new Uint16Array(n)
  const used = cells.map(() => 0)
  let dot = 0
  for (let s = 0; s < series; s++)
    for (let g = 0; g < cells.length; g++)
      for (let i = 0; i < cells[g][s]; i++) {
        const [px, py] = points(g, used[g]++)
        x[dot] = px
        y[dot] = py
        group[dot++] = g
      }
  return { x, y, group }
}

function layoutClusters(cells: number[][], plot: Rect): ParticleLayout {
  const sizes = cells.map(total)
  const rows = clusterRows(cells.length, plot)
  // One scale for every cluster (radius = √dots × scale), so area is amount: the largest that fits.
  const radius = (g: number, scale: number) => Math.sqrt(sizes[g]) * scale
  const rowHeight = (row: number[], scale: number) => 2 * Math.max(...row.map((g) => radius(g, scale))) + LABEL
  const fits = (scale: number) =>
    rows.every((row) => total(row.map((g) => 2 * radius(g, scale) + PAD)) + PAD <= plot.width) && total(rows.map((row) => rowHeight(row, scale))) <= plot.height
  let lo = 0
  let hi = 16
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) lo = mid
    else hi = mid
  }
  const scale = lo
  const labels: ParticleLayout["labels"] = []
  const boxes: Rect[] = []
  const points: [number, number][][] = []
  let top = plot.y + (plot.height - total(rows.map((row) => rowHeight(row, scale)))) / 2
  for (const row of rows) {
    const tall = Math.max(...row.map((g) => radius(g, scale)))
    const gap = (plot.width - total(row.map((g) => 2 * radius(g, scale)))) / (row.length + 1)
    let left = plot.x + gap
    for (const g of row) {
      const r = radius(g, scale)
      const cx = left + r
      const cy = top + tall
      // A sunflower fills a disc evenly with any number of dots; sorted from the bottom up, the series lie in bands.
      points[g] = Array.from({ length: sizes[g] }, (_, i): [number, number] => {
        const d = Math.sqrt((i + 0.5) / sizes[g]) * r
        return [cx + d * Math.cos(i * GOLDEN), cy + d * Math.sin(i * GOLDEN)]
      }).sort((a, b) => b[1] - a[1])
      labels[g] = { x: cx, y: cy + r + 6, width: 2 * r + gap - 8 }
      boxes[g] = { x: cx - r, y: cy - r, width: 2 * r, height: 2 * r }
      left += 2 * r + gap
    }
    top += 2 * tall + LABEL
  }
  return { ...assign(cells, (g, i) => points[g][i]), size: scale * 1.5, labels, boxes }
}

function layoutColumns(cells: number[][], plot: Rect): ParticleLayout {
  const sizes = cells.map(total)
  const most = Math.max(1, ...sizes)
  const step = (plot.width - 2 * PAD) / Math.max(1, cells.length)
  const height = plot.height - DATES
  // The largest dots that fit: `across` of them side by side in a column.
  let across = 1
  let size = 0
  for (let n = 1; n <= 16; n++) {
    const d = Math.min((step * 0.88) / n, height / Math.ceil(most / n))
    if (d > size) {
      size = d
      across = n
    }
  }
  const base = plot.y + height
  const left = (g: number) => plot.x + PAD + g * step + (step - across * size) / 2
  return {
    ...assign(cells, (g, i) => [left(g) + ((i % across) + 0.5) * size, base - (Math.floor(i / across) + 0.5) * size]),
    size: size * 0.86,
    labels: sizes.map((_, g) => ({ x: plot.x + PAD + (g + 0.5) * step, y: base + 6, width: step })),
    boxes: sizes.map((n, g) => ({ x: left(g), y: base - Math.ceil(n / across) * size, width: across * size, height: Math.ceil(n / across) * size })),
  }
}

/**
 * Every which of `n` dates is named, so names of `width` px never touch when a column is
 * `step` px wide: days go by weeks (counted back from the last one), months one by one.
 */
export const labelEvery = (n: number, step: number, width: number) => {
  for (const every of n > 12 ? [7, 14] : [1, 2, 3, 4, 6]) if (every * step >= width) return every
  return n
}

/** The dot nearest to a point, within `reach` px; -1 when none is. */
export function nearestDot(layout: ParticleLayout, x: number, y: number, reach: number): number {
  let best = -1
  let bestD = reach * reach
  for (let i = 0; i < layout.x.length; i++) {
    const d = (layout.x[i] - x) ** 2 + (layout.y[i] - y) ** 2
    if (d < bestD) {
      best = i
      bestD = d
    }
  }
  return best
}
