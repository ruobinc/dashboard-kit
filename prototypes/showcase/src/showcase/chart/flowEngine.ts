import type { FlowCell, FlowScene, Gate } from "../data/flow"
import type { Rect } from "./layout"
import { clamp, Clock, hash, lerp, smooth } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the grains of the flow move. Each grain stands for the same amount and runs from the left column to the
// right one, always in its own place in the stream, so that the river at rest is as even as the one that runs.
// A closed gate holds the grains that want through it; they pile up in front of it.

export type FlowBox = Rect & { /** Its middle. */ cx: number }
/** `side`: room for the names on both sides; `lead`: room for the balls that wait on the left. */
export type FlowFrame = { area: Rect; bar: number; side: number; lead: number }
export type FlowLink = { from: Gate; to: Gate; value: number; cells: number[]; y0: number; y1: number; h0: number; h1: number }
type Grain = { cell: number; lane: number; phase: number; /** Where it is on its way, 0 the first column. */ t: number; /** The gate that holds it and its place in the pile. */ held: { gate: number; place: number } | null; x: number; y: number }

/** Columns a second. */
const SPEED = 0.42
/** How long the river runs after a change, in s. */
const RUN = { opening: 6.5, change: 4.2 }
/** Every source lets its grains out through a mouth of the same height, so that more of them come out closer together; by this part of the way they have spread to the width of the stream. */
const MOUTH = 0.3

export class FlowEngine implements CanvasEngine {
  readonly boxes: FlowBox[][] = []
  readonly links: FlowLink[] = []
  grains: Grain[] = []
  gates: Gate[] = []
  /** How far the river has run, in columns; below 0 it is still on its way in. */
  private run: number
  private left = RUN.opening
  private speed = 1
  /** How many grains run through each bar. */
  private readonly passes: number[][]
  private piles = new Map<number, number>()
  private readonly clock = new Clock()
  private readonly length: number

  constructor(
    private readonly scene: FlowScene,
    counts: readonly number[],
    public radius: number,
    private frame: FlowFrame
  ) {
    this.length = scene.columns.length - 1
    this.run = -this.length - 0.2
    this.left = (this.length + 0.2) / SPEED
    this.passes = scene.columns.map((c, j) => c.nodes.map((_, n) => scene.cells.reduce((s, cell, k) => s + (cell.at[j] === n ? counts[k] : 0), 0)))
    let i = 0
    scene.cells.forEach((_, cell) => {
      // Even gaps along the way, with a little unrest.
      for (let k = 0; k < counts[cell]; k++, i++) this.grains.push({ cell, lane: hash(i) - 0.5, phase: ((i * 0.61803) % 1) * this.length, t: -1, held: null, x: -99, y: 0 })
    })
    this.place()
  }

  resize(frame: FlowFrame, radius: number) {
    this.frame = frame
    this.radius = radius
    this.place()
    this.hold()
  }

  private place() {
    const { area, bar, side, lead } = this.frame
    const { columns, cells } = this.scene
    const total = cells.reduce((s, c) => s + c.value, 0)
    this.boxes.length = 0
    this.links.length = 0
    columns.forEach((c, j) => {
      const gap = Math.min(16, area.height * 0.035)
      const high = area.height - gap * (c.nodes.length - 1)
      const cx = area.x + side + lead + ((area.width - 2 * side - lead) * j) / this.length
      let y = area.y
      this.boxes.push(
        c.nodes.map((n) => {
          const height = (n.value / total) * high
          const box = { x: cx - bar / 2, cx, y, width: bar, height: Math.max(1, height) }
          y += height + gap
          return box
        })
      )
    })
    this.mouth = Math.max(this.radius * 6, Math.min(...this.boxes[0].map((b) => b.height)) * 0.6)
    for (let j = 0; j < this.length; j++) {
      const by = new Map<string, FlowLink>()
      cells.forEach((c, i) => {
        const [a, b] = [c.at[j], c.at[j + 1]]
        const link = by.get(`${a} ${b}`) ?? { from: { column: j, node: a }, to: { column: j + 1, node: b }, value: 0, cells: [], y0: 0, y1: 0, h0: 0, h1: 0 }
        link.value += c.value
        link.cells.push(i)
        by.set(`${a} ${b}`, link)
      })
      const list = [...by.values()]
      const stack = (end: "from" | "to") => {
        const used = this.boxes[end === "from" ? j : j + 1].map((b) => b.y)
        const other = end === "from" ? "to" : "from"
        for (const l of [...list].sort((a, b) => a[other].node - b[other].node)) {
          const { column, node } = l[end]
          const h = (l.value / columns[column].nodes[node].value) * this.boxes[column][node].height
          if (end === "from") Object.assign(l, { y0: used[node] + h / 2, h0: h })
          else Object.assign(l, { y1: used[node] + h / 2, h1: h })
          used[node] += h
        }
      }
      stack("from")
      stack("to")
      this.links.push(...list)
    }
    this.byCell = cells.map((c) => c.at.slice(0, -1).map((a, j) => this.links.find((l) => l.from.column === j && l.from.node === a && l.to.node === c.at[j + 1])!))
  }
  private byCell: FlowLink[][] = []
  private mouth = 0

  /** Where a grain is in the stream, `t` columns along its way. */
  at(cell: number, lane: number, t: number): Point {
    const j = clamp(Math.floor(t), 0, this.length - 1)
    const link = this.byCell[cell][j]
    const [a, b] = [this.boxes[j][link.from.node], this.boxes[j + 1][link.to.node]]
    const k = clamp(t - j, 0, 1)
    const y = lerp(link.y0 + lane * link.h0 * 0.88, link.y1 + lane * link.h1 * 0.88, smooth(k))
    if (j > 0 || k >= MOUTH) return { x: lerp(a.x + a.width, b.x, k), y }
    const middle = a.y + a.height / 2
    const mouth = middle + ((link.y0 + lane * link.h0 * 0.88 - middle) / a.height) * Math.min(a.height, this.mouth)
    return { x: lerp(a.x + a.width, b.x, k), y: lerp(mouth, y, smooth(k / MOUTH)) }
  }

  private gateOf(cell: FlowCell, from: number): number {
    for (let j = 0; j <= this.length; j++) if (j >= from - 1e-6 && this.gates.some((g) => g.column === j && g.node === cell.at[j])) return j
    return -1
  }
  /** A place in the pile in front of a gate: rows as high as the gate, one behind the other. */
  private pile(gate: number, node: number, place: number): Point {
    const box = this.boxes[gate][node]
    const gap = this.radius * 2.15
    const rows = Math.max(1, Math.floor(box.height / gap))
    // A low bar has a long pile: it is packed closer, so that it leaves most of the way free.
    const room = ((this.boxes[gate][0].x - (this.boxes[gate - 1]?.[0].x ?? 0)) * 0.35) / Math.max(1, this.pileSize(gate, node) / rows)
    return { x: box.x - this.radius - 2 - Math.floor(place / rows) * Math.min(gap, room), y: box.y + (box.height - rows * gap) / 2 + ((place % rows) + 0.5) * gap }
  }

  /** How many grains the pile of a gate can come to. */
  private pileSize(gate: number, node: number): number {
    return this.passes[gate][node]
  }
  setGates(gates: readonly Gate[]) {
    this.gates = [...gates]
    const still = (g: Grain) => g.held && this.gates.some((o) => o.column === g.held!.gate && o.node === this.scene.cells[g.cell].at[g.held!.gate])
    for (const g of this.grains) if (g.held && !still(g)) g.held = null
    for (const key of [...this.piles.keys()]) if (!this.gates.some((o) => this.key(o) === key)) this.piles.delete(key)
    this.left = Math.max(this.left, RUN.change)
  }
  private key = (g: Gate) => g.column * 100 + g.node
  private catch(g: Grain, gate: number) {
    const key = this.key({ column: gate, node: this.scene.cells[g.cell].at[gate] })
    const place = this.piles.get(key) ?? 0
    this.piles.set(key, place + 1)
    g.held = { gate, place }
    g.t = gate
  }
  private hold() {
    for (const g of this.grains) if (g.held) Object.assign(g, this.pile(g.held.gate, this.scene.cells[g.cell].at[g.held.gate], g.held.place))
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    this.left = Math.max(0, this.left - dt)
    this.speed += ((this.left > 0 ? 1 : 0) - this.speed) * Math.min(1, dt * (this.left > 0 ? 6 : 2.4))
    if (this.left === 0 && this.speed < 0.02) this.speed = 0
    this.run += SPEED * this.speed * dt
    let moving = this.speed > 0
    for (const g of this.grains) {
      const cell = this.scene.cells[g.cell]
      if (g.held) {
        const to = this.pile(g.held.gate, cell.at[g.held.gate], g.held.place)
        const k = Math.min(1, dt * 9)
        g.x += (to.x - g.x) * k
        g.y += (to.y - g.y) * k
        if (Math.hypot(to.x - g.x, to.y - g.y) > 0.4) moving = true
        continue
      }
      const own = g.phase + this.run
      if (own < 0) {
        g.t = -1
        continue
      }
      const gate = this.gateOf(cell, Math.max(0, g.t))
      const barred = this.gateOf(cell, 0) >= 0
      const target = own % this.length
      // Where it belongs, ahead of it; one that was held hurries after its place in the stream.
      let ahead = target - g.t
      if (g.t < 0) {
        g.t = barred ? 0 : target
        ahead = 0
      }
      if (ahead < -1e-6) ahead += this.length
      let go = ahead > 0.03 ? Math.min(ahead, dt * (SPEED + 2.2 * ahead)) : ahead
      if (barred) {
        go = dt * SPEED * 2
        moving = true
      } else if (ahead > 0.03) moving = true
      const next = g.t + go
      if (gate >= 0 && next >= gate) this.catch(g, gate)
      else g.t = next >= this.length ? (barred ? 0 : next - this.length) : next
      Object.assign(g, this.at(g.cell, g.lane, g.t))
    }
    return moving
  }
  settle() {
    this.left = 0
    this.speed = 0
    this.run = Math.max(0, this.run)
    for (const g of this.grains) {
      const gate = this.gateOf(this.scene.cells[g.cell], 0)
      if (gate >= 0 && !g.held) this.catch(g, gate)
      if (g.held) continue
      g.t = (g.phase + this.run) % this.length
      Object.assign(g, this.at(g.cell, g.lane, g.t))
    }
    this.hold()
  }
  /** Runs for a while, with nothing changed. */
  stir() {
    this.left = Math.max(this.left, RUN.change)
  }
  /** How far the balls in front of the river have moved up, in places from 0 to 1. */
  get queue() {
    return (Math.max(0, this.run) * 2) % 1
  }
  /** Not to be drawn: not in yet, or kept back at the source. */
  hidden = (g: Grain) => (g.held ? g.held.gate === 0 : g.t < 0)

  /** The bar under a point; a finger's width around a thin one. */
  node(p: Point): Gate | null {
    let best: (Gate & { off: number }) | null = null
    this.boxes.forEach((c, column) =>
      c.forEach((b, node) => {
        const off = Math.hypot(Math.max(0, Math.abs(p.x - b.cx) - b.width / 2), 2 * Math.max(b.y - p.y, 0, p.y - b.y - b.height))
        if (off < 24 && (!best || off < best.off)) best = { column, node, off }
      })
    )
    return best && { column: (best as Gate).column, node: (best as Gate).node }
  }
  /** The stream under a point, the thinner one where two cross. */
  link(p: Point): number | null {
    let best: number | null = null
    this.links.forEach((l, i) => {
      const [a, b] = [this.boxes[l.from.column][l.from.node], this.boxes[l.to.column][l.to.node]]
      const [x0, x1] = [a.x + a.width, b.x]
      if (p.x < x0 || p.x > x1) return
      const k = smooth((p.x - x0) / (x1 - x0))
      if (Math.abs(p.y - lerp(l.y0, l.y1, k)) <= Math.max(3, lerp(l.h0, l.h1, k) / 2) && (best === null || l.value < this.links[best].value)) best = i
    })
    return best
  }
}
