import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, type Sprung } from "./spring.ts"
import type { Point } from "./useCanvas"

// The hand of cards: where the cards lie and how they move. Up to two lie on the table, the others
// are fanned out below. How well the two cover one another decides how much of what they share is gone.

export type CardsFrame = {
  /** The place on the table: its middle and the size of a card there. */
  table: Rect
  /** A card in the hand. */
  hand: { width: number; height: number }
  /** Per card of a full hand, the row and the place in it are worked out by `fan`. */
  plot: Rect
  rows: number
}

export function cardsFrame(plot: Rect, count: number): CardsFrame {
  const low = plot.height < 330
  const upright = plot.width < 600
  const wide = !low && !upright
  const hh = low ? plot.height * 0.42 : wide ? clamp(plot.height * 0.24, 100, 200) : Math.min(plot.height * 0.24, 190)
  // On a wide screen the table takes all that the hand leaves: the two cards there are the picture.
  const th = wide ? Math.min(plot.height - hh * 1.1 - 12, 640) : Math.min(plot.height * (low ? 0.7 : 0.52), 470)
  const tw = Math.min(plot.width * (upright ? 0.92 : 0.6), th * (low ? 2.3 : wide ? 1.95 : 1.45))
  return {
    table: { x: plot.x + plot.width / 2, y: plot.y + th / 2 + 2, width: tw, height: th },
    hand: { width: hh * (low ? 0.95 : wide ? 0.9 : 0.8), height: hh },
    plot,
    rows: upright && count > 6 ? 2 : 1,
  }
}

type Place = { x: number; y: number; angle: number }

/** Where a card of the hand lies: `i` of `n`. */
export function fan(frame: CardsFrame, i: number, n: number): Place {
  const { plot, hand, rows } = frame
  const perRow = rows > 1 ? Math.ceil(n / rows) : n
  const row = Math.floor(i / perRow)
  const inRow = Math.min(perRow, n - row * perRow)
  const t = inRow > 1 ? (i % perRow) / (inRow - 1) - 0.5 : 0
  const spread = Math.min(plot.width - hand.width - 16, (inRow - 1) * hand.width * 1.02)
  // Low enough to feel held, but clear of the bar below (the outer cards lie deeper and turned).
  const out = plot.height < 330 ? 0.08 : 0.6
  const y = plot.y + plot.height - hand.height * out - (rows - 1 - row) * hand.height * 0.6
  return { x: plot.x + plot.width / 2 + t * spread, y: y + t * t * hand.height * 0.3, angle: t * 0.22 }
}

export type Body = { x: Sprung; y: Sprung; angle: number; /** 0 in the hand, 1 on the table: its size. */ big: number; wait: number }

export class CardsEngine {
  bodies: Body[]
  /** The cards on the table: the lower one first. */
  table: number[] = []
  held: number | null = null
  /** The card of the hand that is pointed at. */
  raised: number | null = null
  /** How much the two on the table are one, 0–1. */
  merge = 0
  /** The two that are, or just were, on one another. */
  pair: [number, number] | null = null
  frame: CardsFrame
  private hand: Point = { x: 0, y: 0 }
  /** The upper card, back in the hand while another one is held over the table. */
  private away: number | null = null
  private readonly clock = new Clock()

  constructor(frame: CardsFrame, count: number) {
    this.frame = frame
    this.bodies = Array.from({ length: count }, (_, i) => ({
      x: { at: frame.table.x, v: 0 },
      y: { at: frame.plot.y + frame.plot.height + frame.hand.height, v: 0 },
      angle: 0,
      big: 0,
      wait: i * 0.045,
    }))
  }

  /** The cards of the hand, in order. */
  get inHand() {
    return this.bodies.map((_, i) => i).filter((i) => !this.table.includes(i) && i !== this.held)
  }
  /** From the bottom to the top. */
  get order() {
    const hand = this.inHand
    return [...hand.filter((i) => i !== this.raised), ...hand.filter((i) => i === this.raised), ...this.table.filter((i) => i !== this.held), ...(this.held === null ? [] : [this.held])]
  }
  size(i: number) {
    const { table, hand } = this.frame
    const { big } = this.bodies[i]
    return { width: lerp(hand.width, table.width, big), height: lerp(hand.height, table.height, big) }
  }
  at(p: Point): number {
    const list = this.order
    for (let k = list.length - 1; k >= 0; k--) {
      const b = this.bodies[list[k]]
      const s = this.size(list[k])
      if (Math.abs(p.x - b.x.at) >= s.width / 2 || Math.abs(p.y - b.y.at) >= s.height / 2) continue
      // Two that lie on one another: each is taken by its own side.
      if (this.pair?.includes(list[k]) && this.merge > 0.5) return this.pair[p.x < b.x.at ? 0 : 1]
      return list[k]
    }
    return -1
  }

  /** Lifts a card of the hand a little; null lowers it. Returns whether that changed anything. */
  raise(i: number | null): boolean {
    const next = i !== null && i >= 0 && !this.table.includes(i) ? i : null
    if (next === this.raised) return false
    this.raised = next
    return true
  }
  hold(i: number, p: Point) {
    this.held = i
    this.raised = null
    this.hand = p
  }
  moveTo(p: Point) {
    this.hand = p
    if (this.held === null) return
    // Over the table, the held card takes the place of the upper one at once, so that what is seen is what will lie there.
    if (this.over && this.table.length === 2 && !this.table.includes(this.held)) this.away = this.table.pop()!
    else if (!this.over && this.away !== null) {
      this.table.push(this.away)
      this.away = null
    }
  }
  /** What lies there, or would if the held card were let go now. */
  get shown(): number[] {
    if (this.held === null) return this.table
    const rest = this.table.filter((i) => i !== this.held)
    return this.over ? [...rest.slice(0, 1), this.held] : rest
  }
  private get over() {
    return this.hand.y < this.frame.table.y + this.frame.table.height * 0.62
  }
  /** Lets go: on the table when it is over it. Returns whether it is there now. */
  release(): boolean {
    const i = this.held
    this.held = null
    if (i === null) return false
    const on = this.over
    this.away = null
    if (on) this.put(i)
    else this.table = this.table.filter((k) => k !== i)
    return on
  }
  /** Lays a card on the one that lies there; a third takes the place of the upper one. */
  put(i: number) {
    this.table = [...this.table.filter((k) => k !== i).slice(0, 1), i]
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const { table, hand } = this.frame
    let moving = this.held !== null
    const inHand = this.inHand
    this.bodies.forEach((b, i) => {
      if (b.wait > 0) {
        b.wait -= dt
        moving = true
        return
      }
      if (i === this.held) {
        const near = clamp(1 - Math.hypot(b.x.at - table.x, b.y.at - table.y) / (table.height * 0.85), 0, 1)
        const to = Math.min(1, near * 1.5)
        b.x.at += (this.hand.x - b.x.at) * Math.min(1, dt * 26)
        b.y.at += (this.hand.y - b.y.at) * Math.min(1, dt * 26)
        b.x.v = b.y.v = 0
        b.angle += (clamp((this.hand.x - b.x.at) * 0.02, -0.3, 0.3) - b.angle) * 0.2
        b.big += (to - b.big) * Math.min(1, dt * 14)
        return
      }
      const on = this.table.includes(i)
      const k = inHand.indexOf(i)
      const place = on ? { x: table.x, y: table.y, angle: 0 } : fan(this.frame, k, inHand.length)
      const up = i === this.raised
      const y = place.y - (up ? hand.height * 0.34 : 0)
      if (pull(b.x, place.x, dt)) moving = true
      if (pull(b.y, y, dt)) moving = true
      const angle = up ? 0 : place.angle
      b.angle += (angle - b.angle) * Math.min(1, dt * 12)
      b.big += ((on ? 1 : 0) - b.big) * Math.min(1, dt * 11)
      if (Math.abs(angle - b.angle) > 0.003 || Math.abs((on ? 1 : 0) - b.big) > 0.003) moving = true
    })
    // The held card counts as soon as it comes close.
    const under = this.table.find((i) => i !== this.held)
    const over = this.held ?? this.table[1]
    const two = under !== undefined && over !== undefined && under !== over
    let to = 0
    if (two) {
      const [a, b] = [this.bodies[under], this.bodies[over]]
      to = clamp(1.25 - Math.hypot(a.x.at - b.x.at, a.y.at - b.y.at) / (table.height * 0.5), 0, 1) * clamp(b.big * 1.6 - 0.6, 0, 1)
      if (to > 0.02) this.pair = [under, over]
    }
    this.merge += (to - this.merge) * Math.min(1, dt * 9)
    if (Math.abs(to - this.merge) > 0.003) moving = true
    else this.merge = to
    if (this.merge < 0.02 && !two) this.pair = null
    return moving
  }

  settle() {
    const inHand = this.inHand
    this.bodies.forEach((b, i) => {
      const on = this.table.includes(i)
      const place = on ? { x: this.frame.table.x, y: this.frame.table.y, angle: 0 } : fan(this.frame, inHand.indexOf(i), inHand.length)
      Object.assign(b, { x: { at: place.x, v: 0 }, y: { at: place.y - (i === this.raised ? this.frame.hand.height * 0.34 : 0), v: 0 }, angle: place.angle, big: on ? 1 : 0, wait: 0 })
    })
    this.pair = this.table.length === 2 ? [this.table[0], this.table[1]] : null
    this.merge = this.pair ? 1 : 0
  }
}
