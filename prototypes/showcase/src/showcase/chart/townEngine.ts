import type { GridScene } from "../data/grid"
import type { Rect } from "./layout"
import { clamp, Clock, lerp, pull, smooth, type Sprung } from "./spring.ts"
import type { CanvasEngine, Point } from "./useCanvas"

// How the town turns. Its floor has a row for every part (across) and one for every thing (into the depth), and
// on every crossing a pillar as high as the change there. Turned to its front the pillars of a part stand behind
// each other, so they pile up into one tower; turned to its side those of a thing do. From above it is a map.

export type TownStop = "all" | "parts" | "things" | "top"
export const STOPS: readonly TownStop[] = ["all", "parts", "things", "top"]
/** The turn and the tilt of each, in degrees. */
const AT: Record<TownStop, [number, number]> = { all: [45, 33], parts: [0, 33], things: [90, 33], top: [0, 90] }
/** Half the floor, in its own units, and where the names stand beside it. */
const HALF = 6
const BESIDE = 6.4

/** `foot`: room under the picture for names and totals. */
export type TownFrame = { area: Rect; foot: number; small: boolean; upright: boolean; /** Room for the names of the things, from above. */ names: number }
export type Pillar = { thing: number; part: number; change: number; /** Its share of the largest. */ size: number; x: number; z: number; /** Where it starts once its part, or its thing, is piled up. */ inPart: number; inThing: number; rise: Sprung; wait: number }
export type Face = { pillar: Pillar; side: "front" | "flank" | "roof"; corners: [number, number][] }
type View = { x: number; z: number; up: number; cx: number; cy: number }
export type Camera = View & { weight: Record<TownStop, number>; cos: number; sin: number; flat: number; tilt: number }

/** One on the other: what grew from the ground up, what shrank from it down, the largest nearest to it. */
function pile(list: Pillar[], key: "inPart" | "inThing"): { up: number; down: number } {
  let [up, down] = [0, 0]
  for (const p of [...list].sort((a, b) => Math.abs(b.change) - Math.abs(a.change))) {
    p[key] = p.change >= 0 ? up : down
    if (p.change >= 0) up += p.change
    else down += p.change
  }
  return { up, down: -down }
}

export class TownEngine implements CanvasEngine {
  readonly pillars: Pillar[]
  stop: TownStop = "all"
  private readonly yaw: Sprung
  private readonly pitch: Sprung = { at: AT.all[1], v: 0 }
  private readonly highest: { up: number; down: number }[]
  private readonly most: number
  private views!: Record<TownStop, View>
  private held = false
  private lately = { x: 0, y: 0 }
  private readonly clock = new Clock()

  private readonly scene: GridScene
  private frame: TownFrame

  constructor(
    scene: GridScene,
    frame: TownFrame,
    /** Whether it turns in when it opens. */
    opens: boolean
  ) {
    this.scene = scene
    this.frame = frame
    this.yaw = { at: opens ? 96 : AT.all[0], v: 0 }
    const [n, m] = [scene.things.length, scene.parts.length]
    this.most = Math.max(...scene.things.flatMap((o) => o.cells.map((c) => Math.abs(c.change))))
    this.pillars = scene.things.flatMap((o, thing) =>
      o.cells.map((c, part): Pillar => ({ thing, part, change: c.change, size: Math.abs(c.change) / this.most, x: this.across(part, m), z: -this.across(thing, n), inPart: 0, inThing: 0, rise: { at: 0, v: 0 }, wait: 0.15 + (thing + part) * 0.045 }))
    )
    const piles = [scene.parts.map((_, k) => pile(this.pillars.filter((p) => p.part === k), "inPart")), scene.things.map((_, k) => pile(this.pillars.filter((p) => p.thing === k), "inThing"))]
    this.highest = piles.map((l) => ({ up: Math.max(...l.map((p) => p.up)), down: Math.max(...l.map((p) => p.down)) }))
    this.lay()
  }

  resize(frame: TownFrame) {
    this.frame = frame
    this.lay()
  }

  private across = (i: number, of: number) => -HALF + (2 * HALF * (i + 0.5)) / of
  partAt = (part: number) => this.across(part, this.scene.parts.length)
  thingAt = (thing: number) => -this.across(thing, this.scene.things.length)

  private lay() {
    const { area, foot, small, upright, names } = this.frame
    const middle = area.x + area.width / 2
    const front = (k: number): View => {
      const top = small ? 18 : 28
      const { up, down } = this.highest[k]
      const scale = (area.height - foot - top) / Math.max(1e-9, up + down)
      return { x: (area.width * (upright ? 0.98 : 0.94)) / (2 * HALF), z: 20, up: scale, cx: middle, cy: area.y + top + up * scale }
    }
    const near = Math.min((area.width * (upright ? 0.8 : 0.72)) / 17, (area.height * (small ? 0.56 : 0.6)) / 9.3)
    // A low, wide place: the floor goes to the sides, where there is room.
    const wide = upright ? 1 : small ? 2 : clamp((area.width / area.height) * 0.52, 1.3, 2)
    this.views = {
      all: { x: Math.min(near * wide, (area.width * 0.8) / 17), z: near, up: (area.height * (upright ? 0.22 : 0.37)) / this.most, cx: middle, cy: area.y + area.height * 0.56 },
      parts: front(0),
      things: front(1),
      top: { x: Math.min((area.width - names - 12) / 12, small ? 60 : 92), z: (area.height - foot) / 12.2, up: (area.height * 0.2) / this.most, cx: middle + names / 2 - 4, cy: area.y + (area.height - foot) / 2 },
    }
  }

  /** Where one looks from: between two stops, some of either. */
  camera(): Camera {
    const top = smooth((this.pitch.at - 42) / 46)
    const parts = smooth(1 - this.yaw.at / 32) * (1 - top)
    const things = smooth(1 - (90 - this.yaw.at) / 32) * (1 - top)
    const weight = { all: Math.max(0, 1 - parts - things - top), parts, things, top }
    const mixed = (key: keyof View) => STOPS.reduce((s, stop) => s + weight[stop] * this.views[stop][key], 0)
    const turn = (this.yaw.at * Math.PI) / 180
    // Seen from the front the ground is a line: there every height starts from it.
    const tilt = (this.pitch.at * (1 - Math.max(parts, things)) * Math.PI) / 180
    return { x: mixed("x"), z: mixed("z"), up: mixed("up"), cx: mixed("cx"), cy: mixed("cy"), weight, cos: Math.cos(turn), sin: Math.sin(turn), flat: Math.cos(tilt), tilt: Math.sin(tilt) }
  }
  project(c: Camera, x: number, height: number, z: number): [number, number] {
    return [c.cx + c.x * (x * c.cos - z * c.sin), c.cy - height * c.up * c.flat - c.z * (x * c.sin + z * c.cos) * c.tilt]
  }
  floor = (c: Camera) => ([[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]] as const).map(([x, z]) => this.project(c, x, 0, z))
  /** Where the name of a row stands on the floor's edge. */
  partEdge = (c: Camera, part: number) => this.project(c, this.partAt(part), 0, -BESIDE)
  thingEdge = (c: Camera, thing: number) => this.project(c, -BESIDE, 0, this.thingAt(thing))

  /** The faces of a pillar one can see, back ones first. */
  faces(c: Camera, p: Pillar): Face[] {
    const { weight: w } = c
    const [wide, deep] = [lerp(0.31, 0.43, w.top) * ((2 * HALF) / this.scene.parts.length), lerp(0.32, 0.44, w.top) * ((2 * HALF) / this.scene.things.length)]
    const [x, z] = [lerp(p.x, 0, w.things), lerp(p.z, 0, w.parts)]
    const from = (w.parts * p.inPart + w.things * p.inThing) * Math.min(1, p.rise.at)
    const to = from + p.change * p.rise.at
    const [low, high] = [Math.min(from, to), Math.max(from, to)]
    // In a row of towers a thing takes the width of its place there.
    const at = (dx: number, height: number, dz: number) => this.project(c, x + dx * wide, height, z + dz * deep)
    const out: Face[] = []
    if (c.cos > 0.01) out.push({ pillar: p, side: "front", corners: [at(-1, low, -1), at(1, low, -1), at(1, high, -1), at(-1, high, -1)] })
    if (c.sin > 0.01) out.push({ pillar: p, side: "flank", corners: [at(-1, low, -1), at(-1, low, 1), at(-1, high, 1), at(-1, high, -1)] })
    if (c.tilt > 0.01) out.push({ pillar: p, side: "roof", corners: [at(-1, high, -1), at(1, high, -1), at(1, high, 1), at(-1, high, 1)] })
    return out
  }
  /** Far ones first; `below` the floor, or on it. */
  inOrder(c: Camera, below: boolean): Pillar[] {
    const far = (p: Pillar) => p.x * c.sin + p.z * c.cos
    return this.pillars.filter((p) => p.change < 0 === below).sort((a, b) => far(b) - far(a) || Math.abs(a.change) - Math.abs(b.change))
  }
  /** The pillar under a point, the front one. */
  at(point: Point): Pillar | null {
    const c = this.camera()
    const order = [...this.inOrder(c, true), ...this.inOrder(c, false)].reverse()
    return order.find((p) => this.faces(c, p).some((f) => inside(point, f.corners))) ?? null
  }
  /** Where a pillar shows, as a box. */
  box(p: Pillar): Rect {
    const all = this.faces(this.camera(), p).flatMap((f) => f.corners)
    const [xs, ys] = [all.map((o) => o[0]), all.map((o) => o[1])]
    const [x, y] = [Math.min(...xs), Math.min(...ys)]
    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
  }
  /** From where to where the pillars that hang below the floor show between two heights of the screen, one by one. */
  hanging(c: Camera, top: number, bottom: number): [number, number][] {
    return this.inOrder(c, true).flatMap((p) => {
      const xs = this.faces(c, p).flatMap((f) => between(f.corners, top, bottom))
      return xs.length ? [[Math.min(...xs), Math.max(...xs)] as [number, number]] : []
    })
  }

  turn(stop: TownStop) {
    this.stop = stop
    this.held = false
  }
  /** The hand turns it, by px. */
  drag(dx: number, dy: number) {
    const each = 90 / Math.min(this.frame.area.width * 0.55, 620)
    this.held = true
    this.yaw.at = clamp(this.yaw.at - dx * each, -6, 96)
    this.pitch.at = clamp(this.pitch.at + dy * each * 1.1, 20, 94)
    this.yaw.v = this.pitch.v = 0
    this.lately = { x: this.lately.x * 0.5 + dx * each, y: this.lately.y * 0.5 + dy * each }
  }
  /** Let go: on to the stop it was turned towards; back to the one it came from when `cancelled`. */
  drop(cancelled = false) {
    if (cancelled) {
      this.lately = { x: 0, y: 0 }
      return this.turn(this.stop)
    }
    const [yaw, pitch] = [this.yaw.at - this.lately.x * 2.2, this.pitch.at + this.lately.y * 2.2]
    this.lately = { x: 0, y: 0 }
    this.turn(pitch > 60 ? "top" : yaw < 24 ? "parts" : yaw > 66 ? "things" : "all")
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    let moving = false
    for (const p of this.pillars) {
      if (p.wait > 0) {
        p.wait -= dt
        moving = true
      } else if (pull(p.rise, 1, dt, 120, 15, 0.002)) moving = true
    }
    if (this.held) return moving
    const [yaw, pitch] = AT[this.stop]
    const turning = pull(this.yaw, yaw, dt, 60, 14, 0.03)
    return pull(this.pitch, pitch, dt, 60, 14, 0.03) || turning || moving
  }
  settle() {
    for (const p of this.pillars) Object.assign(p, { wait: 0, rise: { at: 1, v: 0 } })
    if (this.held) return
    ;[this.yaw.at, this.pitch.at] = AT[this.stop]
    this.yaw.v = this.pitch.v = 0
  }
}

/** Where the outline of a shape runs between two heights. */
function between(corners: readonly [number, number][], top: number, bottom: number): number[] {
  return corners.flatMap(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length]
    const cuts = [top, bottom].filter((y) => ay > y !== by > y).map((y) => ax + ((bx - ax) * (y - ay)) / (by - ay))
    return ay >= top && ay <= bottom ? [ax, ...cuts] : cuts
  })
}

function inside({ x, y }: Point, corners: readonly [number, number][]): boolean {
  let within = false
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + corners.length - 1) % corners.length]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within
  })
  return within
}
