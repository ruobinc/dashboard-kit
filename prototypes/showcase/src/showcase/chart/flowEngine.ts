import { ballsOf, type FlowCell, type FlowScene, type Gate } from "../data/flow"
import type { Rect } from "./layout"
import { clamp, Clock, hash, lerp, smooth } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the balls of the flow move. Every ball stands for the same amount, and every stream always holds as many of
// them as its amount has: they run at one speed, one behind the other or in a few files, so a large stream is
// crowded and a small one nearly empty. At the end of its stream a ball starts it again (the bar hides that).
// A closed gate holds the balls that want through it; they pile up in front of it.

export type FlowBox = Rect & { /** Its middle. */ cx: number }
/** `side`: room for the names on both sides. */
export type FlowFrame = { area: Rect; bar: number; side: number }
export type FlowLink = { from: Gate; to: Gate; value: number; cells: number[]; y0: number; y1: number; h0: number; h1: number }
type Ball = {
  cell: number
  /** The column its own stream starts at, and its place on that stream. */
  home: number
  phase: number
  /** How far it runs beside the middle of the stream. */
  lane: number
  /** Its radius; less for the rest of an amount that fills no whole ball. */
  r: number
  /** Where it is on its way, 0 the first column; -1 before it came in. */
  t: number
  /** Off its place in the stream: a gate stops it, or did. */
  lost: boolean
  /** Behind a closed gate, it ran out. */
  gone: boolean
  /** The gate that holds it and its place in the pile. */
  held: { gate: number; place: number } | null
  x: number
  y: number
}

/** What a ball needs along its stream and beside it, in radii. */
export const PITCH = 2.3
/** Columns a second. */
const SPEED = 0.32
/** How long the river runs after a change, in s. */
const RUN = { opening: 6.5, change: 4.2 }
export class FlowEngine implements CanvasEngine {
  readonly boxes: FlowBox[][] = []
  readonly links: FlowLink[] = []
  balls: Ball[] = []
  gates: Gate[] = []
  /** How far the river has run, in columns; below 0 it is still on its way in. */
  private run: number
  private left = RUN.opening
  private speed = 1
  private piles = new Map<number, number>()
  private readonly clock = new Clock()
  private readonly length: number

  constructor(
    private readonly scene: FlowScene,
    /** What a ball stands for. */
    private readonly ball: number,
    private radius: number,
    private frame: FlowFrame
  ) {
    this.length = scene.columns.length - 1
    this.run = -this.length - 0.2
    this.left = (this.length + 0.2) / SPEED
    this.place()
    this.fill()
  }

  /** Every stream gets its balls: evenly, in as many files as they need. */
  private fill() {
    const { cells } = this.scene
    const { area, side, bar } = this.frame
    const pitch = this.radius * PITCH
    const file = Math.max(1, ((area.width - 2 * side) / this.length - bar) / pitch)
    this.balls = this.links.flatMap((link, l) => {
      const own = ballsOf(link.cells.map((c) => cells[c].value), this.ball)
      const files = Math.max(1, Math.ceil((own.length * 1.1) / file))
      return own.map(({ of, part }, i): Ball => ({ cell: link.cells[of], home: link.from.column, phase: (i / own.length + hash(l)) % 1, lane: ((i % files) - (files - 1) / 2) * pitch, r: this.radius * Math.max(0.35, Math.sqrt(part)), t: -1, lost: false, gone: false, held: null, x: -99, y: 0 }))
    })
  }

  resize(frame: FlowFrame, radius: number) {
    const { area } = this.frame
    this.frame = frame
    this.place()
    if (radius === this.radius && area.width === frame.area.width) return this.hold()
    // Another width takes other files; whatever stood in a pile goes back to it.
    this.radius = radius
    this.fill()
    this.piles.clear()
    this.settle()
  }

  private place() {
    const { area, bar, side } = this.frame
    const { columns, cells } = this.scene
    const total = cells.reduce((s, c) => s + c.value, 0)
    this.boxes.length = 0
    this.links.length = 0
    columns.forEach((c, j) => {
      const gap = Math.min(16, area.height * 0.035)
      const high = area.height - gap * (c.nodes.length - 1)
      const cx = area.x + side + ((area.width - 2 * side) * j) / this.length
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

  /** Where a ball is, `t` columns along its way. */
  private at(b: Ball): Point {
    const j = clamp(Math.floor(b.t), 0, this.length - 1)
    const link = this.byCell[b.cell][j]
    const [from, to] = [this.boxes[j][link.from.node], this.boxes[j + 1][link.to.node]]
    const k = clamp(b.t - j, 0, 1)
    return { x: lerp(from.x + from.width, to.x, k), y: lerp(link.y0, link.y1, smooth(k)) + b.lane }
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

  /** How many balls the pile of a gate can come to: those of the streams before it. */
  private pileSize(gate: number, node: number): number {
    return this.balls.filter((b) => b.home < gate && this.scene.cells[b.cell].at[gate] === node).length
  }
  setGates(gates: readonly Gate[]) {
    this.gates = [...gates]
    const still = (b: Ball) => b.held && this.gates.some((o) => o.column === b.held!.gate && o.node === this.scene.cells[b.cell].at[b.held!.gate])
    for (const b of this.balls) if (b.held && !still(b)) b.held = null
    for (const key of [...this.piles.keys()]) if (!this.gates.some((o) => this.key(o) === key)) this.piles.delete(key)
    this.left = Math.max(this.left, RUN.change)
  }
  private key = (g: Gate) => g.column * 100 + g.node
  private catch(b: Ball, gate: number) {
    const key = this.key({ column: gate, node: this.scene.cells[b.cell].at[gate] })
    const place = this.piles.get(key) ?? 0
    this.piles.set(key, place + 1)
    b.held = { gate, place }
    b.lost = true
    b.t = gate
  }
  private hold() {
    for (const b of this.balls) if (b.held) Object.assign(b, this.pile(b.held.gate, this.scene.cells[b.cell].at[b.held.gate], b.held.place))
  }
  /** Its own place on its stream by now. */
  private lap = (b: Ball) => (((this.run + b.phase) % 1) + 1) % 1

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    this.left = Math.max(0, this.left - dt)
    this.speed += ((this.left > 0 ? 1 : 0) - this.speed) * Math.min(1, dt * (this.left > 0 ? 6 : 2.4))
    if (this.left === 0 && this.speed < 0.02) this.speed = 0
    this.run += SPEED * this.speed * dt
    let moving = this.speed > 0
    // How far the first balls have come.
    const front = this.run + this.length + 0.2
    for (const b of this.balls) {
      const cell = this.scene.cells[b.cell]
      if (b.held) {
        const to = this.pile(b.held.gate, cell.at[b.held.gate], b.held.place)
        const k = Math.min(1, dt * 9)
        b.x += (to.x - b.x) * k
        b.y += (to.y - b.y) * k
        if (Math.hypot(to.x - b.x, to.y - b.y) > 0.4) moving = true
        continue
      }
      const lap = this.lap(b)
      if (b.t < 0) {
        if (lap > front - b.home) continue
        b.t = b.home + lap
      }
      if (this.gateOf(cell, 0) >= 0) {
        // Its way is shut: on to the gate, or, behind it, out at the end.
        if (b.gone) continue
        moving = b.lost = true
        const gate = this.gateOf(cell, b.t)
        const next = b.t + dt * SPEED * 2
        if (gate >= 0 && next >= gate) this.catch(b, gate)
        else if (gate < 0 && next >= Math.floor(b.t) + 1) b.gone = true
        else b.t = next
      } else if (b.lost) {
        moving = true
        if (b.gone) Object.assign(b, { gone: false, t: b.home })
        // It hurries after its place; where it is past it, it runs out first and starts again.
        const ahead = b.home + lap - b.t
        const next = b.t + dt * SPEED * (ahead < 0 ? 2.2 : 1 + 6 * ahead)
        if (ahead >= 0 && ahead < 0.03) b.lost = false
        else b.t = ahead < 0 && next >= Math.floor(b.t) + 1 ? b.home : ahead < 0 ? next : Math.min(next, b.home + lap)
      }
      if (!b.lost) b.t = b.home + lap
      if (!b.held) Object.assign(b, this.at(b))
    }
    return moving
  }
  settle() {
    this.left = 0
    this.speed = 0
    this.run = Math.max(0, this.run)
    for (const b of this.balls) {
      const cell = this.scene.cells[b.cell]
      const shut = this.gateOf(cell, 0) >= 0
      if (shut && !b.held) {
        const gate = this.gateOf(cell, b.home + 0.5)
        if (gate >= 0) this.catch(b, gate)
        else Object.assign(b, { gone: true, lost: true })
      }
      if (shut) continue
      Object.assign(b, { t: b.home + this.lap(b), lost: false, gone: false })
      Object.assign(b, this.at(b))
    }
    this.hold()
  }
  /** Runs for a while, with nothing changed. */
  stir() {
    this.left = Math.max(this.left, RUN.change)
  }
  /** Not to be drawn: not in yet, or run out behind a gate. */
  hidden = (b: Ball) => b.gone || b.t < 0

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
