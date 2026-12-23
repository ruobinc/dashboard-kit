import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, type Sprung } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the tablecloth comes off. Every bar is one part of one thing, as high as its change, and the cloth lies
// over it as high as it would be had it grown like that part does everywhere. The hand pulls the cloth out to the
// right; a bar whose cloth is gone comes down by what was common, and what is its own is left.

export type ClothBy = "parts" | "things"
export type ClothFrame = { area: Rect; small: boolean; /** Room under the bars for the names of the groups. */ foot: number; /** Room over them for words. */ head: number }
export type Bar = { thing: number; part: number; change: number; shared: number; group: number; to: number; x: Sprung; /** 0 under the cloth, 1 without it. */ bare: Sprung; rise: Sprung; wait: number }

/** The cloth's edge this far past a bar's middle, in px, has let it go. */
const LOOSE = 8

export class ClothEngine implements CanvasEngine {
  readonly bars: Bar[]
  /** How far the cloth is out, 0 to 1, and where it goes when the hand lets go. */
  readonly out: Sprung = { at: 0, v: 0 }
  goal: 0 | 1 = 0
  private start = 0
  held = false
  /** Where a change of nothing stands, px for one unit of change, and the width of a group and of a bar. */
  zero = 0
  scale = 1
  group = 1
  width = 1
  gap = 0
  private readonly clock = new Clock()

  constructor(
    cells: readonly { thing: number; part: number; change: number; shared: number }[],
    private readonly count: { things: number; parts: number },
    private by: ClothBy,
    private frame: ClothFrame
  ) {
    this.bars = cells.map((c) => ({ ...c, group: 0, to: 0, x: { at: 0, v: 0 }, bare: { at: 0, v: 0 }, rise: { at: 0, v: 0 }, wait: 0.1 + (c.part * count.things + c.thing) * 0.006 }))
    this.lay()
    for (const b of this.bars) b.x.at = b.to
  }

  resize(frame: ClothFrame) {
    this.frame = frame
    this.lay()
    for (const b of this.bars) b.x = { at: b.to, v: 0 }
  }
  /** Sorts the bars into groups anew. */
  sort(by: ClothBy) {
    this.by = by
    this.lay()
  }
  private lay() {
    const { area, small, foot, head } = this.frame
    const { things, parts } = this.count
    const [groups, inside] = this.by === "things" ? [things, parts] : [parts, things]
    this.gap = Math.min((area.width / groups) * 0.22, this.by === "things" ? (small ? 5 : 14) : small ? 9 : 30)
    this.group = (area.width - this.gap * (groups - 1)) / groups
    this.width = this.group / inside
    for (const b of this.bars) {
      const [g, k] = this.by === "things" ? [b.thing, b.part] : [b.part, b.thing]
      b.group = g
      b.to = this.left(g) + (k + 0.5) * this.width
    }
    // One scale with the cloth and without it, so that nothing grows by being uncovered.
    const heights = this.bars.flatMap((b) => [b.change, b.change - b.shared, b.shared])
    const [up, down] = [Math.max(0, ...heights), -Math.min(0, ...heights)]
    this.scale = (area.height - head - foot - (small ? 10 : 20)) / Math.max(1e-9, up + down)
    this.zero = area.y + head + up * this.scale
  }
  left = (group: number) => this.frame.area.x + group * (this.group + this.gap)

  /** How far the cloth's edge has come. */
  get edge() {
    const { area, small } = this.frame
    return lerp(area.x - 14, area.x + area.width + (small ? 30 : 70), clamp(this.out.at, 0, 1.05))
  }
  covered = (b: Bar) => this.out.at < 1 && b.x.at >= this.edge - LOOSE
  /** What a bar shows by now. */
  value = (b: Bar) => (b.change - b.shared * b.bare.at) * b.rise.at
  /** Whether the hand is moving the cloth, or it still moves. */
  get waving() {
    return this.held || Math.abs(this.out.v) > 0.01
  }

  grab() {
    this.held = true
    this.start = this.out.at
  }
  drag(dx: number) {
    this.out.at = clamp(this.start + dx / (this.frame.area.width * 0.7), 0, 1)
    this.out.v = 0
  }
  /** Let go: a short pull is enough, either way. */
  drop(cancelled: boolean) {
    this.held = false
    const by = this.out.at - this.start
    this.pull(cancelled || Math.abs(by) < 0.12 ? (Math.round(this.start) as 0 | 1) : by > 0 ? 1 : 0)
  }
  pull(goal: 0 | 1) {
    this.goal = goal
  }

  /** The bar under a point. */
  at(p: Point): Bar | null {
    const reach = Math.max(this.width * 0.6, this.frame.small ? 7 : 5)
    const near = this.bars.filter((b) => {
      const end = this.zero - this.value(b) * this.scale
      return Math.abs(b.x.at - p.x) < reach && p.y > Math.min(this.zero, end) - 14 && p.y < Math.max(this.zero, end) + 14
    })
    return near.length ? near.reduce((a, b) => (Math.abs(b.x.at - p.x) < Math.abs(a.x.at - p.x) ? b : a)) : null
  }
  box(b: Bar): Rect {
    const height = Math.abs(this.value(b)) * this.scale
    return { x: b.x.at - this.width / 2, y: this.value(b) >= 0 ? this.zero - height : this.zero, width: this.width, height }
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = !this.held && pull(this.out, this.goal, dt, 70, 14, 0.0008)
    for (const b of this.bars) {
      if (b.wait > 0) {
        b.wait -= dt
        moving = true
        continue
      }
      const bare = pull(b.bare, this.covered(b) ? 0 : 1, dt, 260, 17, 0.003)
      const rise = pull(b.rise, 1, dt, 150, 15, 0.003)
      if (pull(b.x, b.to, dt, 120, 20) || bare || rise) moving = true
    }
    return moving
  }
  settle() {
    if (!this.held) Object.assign(this.out, { at: this.goal, v: 0 })
    for (const b of this.bars) {
      b.wait = 0
      b.x = { at: b.to, v: 0 }
      b.rise = { at: 1, v: 0 }
      b.bare = { at: this.covered(b) ? 0 : 1, v: 0 }
    }
  }
}
