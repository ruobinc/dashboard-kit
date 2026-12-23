import type { Rect } from "./layout"
import { clamp, Clock, lerp } from "./spring"
import type { CanvasEngine, Point } from "./useCanvas"

// How the dice roll. Every thing has a place in a box, one side of the box for each property. At rest one looks
// straight at a face, a flat picture of two properties; a push brings the next one up from behind.

export type DiceFrame = { /** The face at rest. */ face: Rect; /** How much of the box is seen behind it, in px. */ deep: number; small: boolean }
export type Face = { x: number; y: number }
export type Axis = keyof Face
type Turn = { axis: Axis; to: number; way: 1 | -1; /** 0 to a quarter turn. */ at: number; v: number; /** Whether it goes on by itself. */ on: boolean }

const QUARTER = Math.PI / 2
/** How far from the edges of the face the outermost points stay. */
const INSET = 0.9

export class DiceEngine implements CanvasEngine {
  turn: Turn | null = null
  private wanted: Face | null = null
  held = false
  private readonly clock = new Clock()

  constructor(
    /** Per side and thing: its place from −1 to 1. */
    private readonly places: readonly (readonly number[])[],
    public face: Face,
    public frame: DiceFrame,
    /** The box came to rest on a face. */
    private readonly onFace: (face: Face) => void
  ) {}
  resize(frame: DiceFrame) {
    this.frame = frame
  }

  /** The next side along the ones that are not on the face. */
  private next(axis: Axis, way: 1 | -1): number {
    const n = this.places.length
    for (let i = 1; i < n; i++) {
      const to = (this.face[axis] + way * i + n * n) % n
      if (to !== this.face.x && to !== this.face.y) return to
    }
    return this.face[axis]
  }
  /** Rolls by itself: sideways another property comes to the width, upwards to the height. */
  roll(axis: Axis, way: 1 | -1 = 1, to = this.next(axis, way)) {
    if (this.turn) this.finish()
    this.turn = { axis, to, way, at: 0, v: 1.5, on: true }
  }
  /** Rolls as often as it takes to stand on a face. */
  show(face: Face) {
    this.wanted = face
    if (!this.turn) this.onward()
  }
  private onward() {
    const w = this.wanted
    if (!w) return
    const { x, y } = this.face
    if (x !== w.x && y !== w.x) this.roll("x", 1, w.x)
    // What is to be the width is the height now: another one first.
    else if (x !== w.x) this.roll("y", 1, w.y !== x ? w.y : this.next("y", 1))
    else if (y !== w.y) this.roll("y", 1, w.y)
    else this.wanted = null
  }
  private finish() {
    if (!this.turn) return
    this.face = { ...this.face, [this.turn.axis]: this.turn.to }
    this.turn = null
  }
  private rest() {
    this.onward()
    if (!this.turn) this.onFace(this.face)
  }

  grab() {
    this.wanted = null
    if (this.turn) this.finish()
    this.held = true
  }
  /** The hand has moved so far since it took the box. */
  drag(dx: number, dy: number) {
    const axis = this.turn?.axis ?? (Math.abs(dy) > Math.abs(dx) ? "y" : "x")
    const { face } = this.frame
    const far = axis === "x" ? dx / (face.width * 0.5) : -dy / (face.height * 0.8)
    const way = far < 0 ? -1 : 1
    if (!this.turn || this.turn.way !== way) this.turn = { axis, to: this.next(axis, way), way, at: 0, v: 0, on: false }
    const at = Math.min(1, Math.abs(far)) * QUARTER
    this.turn.v = lerp(this.turn.v, (at - this.turn.at) * 60, 0.4)
    this.turn.at = at
  }
  /** Let go: on to the next face, or back when it was not pushed far or the push was `cancelled`. */
  drop(cancelled = false) {
    this.held = false
    if (this.turn) this.turn.on = !cancelled && this.turn.at + this.turn.v * 0.12 > 0.5
  }

  step(now: number): boolean {
    const dt = this.clock.tick(now)
    const o = this.turn
    if (this.held || !o) return false
    const to = o.on ? QUARTER : 0
    o.v += ((to - o.at) * 55 - o.v * 11) * dt
    o.at = Math.max(0, o.at + o.v * dt)
    if (Math.abs(to - o.at) > 0.004 || Math.abs(o.v) > 0.06) return true
    if (o.on) this.finish()
    else this.turn = null
    this.rest()
    return this.turn !== null
  }
  settle() {
    // Each roll at once, as many as are wanted.
    for (let i = 0; i < 4 && this.turn && !this.held; i++) {
      if (this.turn.on) this.finish()
      else this.turn = null
      this.rest()
    }
  }

  /** How much of the next side is in sight, 0–1. */
  get seen() {
    return this.turn ? Math.sin(Math.min(QUARTER, this.turn.at)) : 0
  }
  /** A point of the box on the screen; `depth` is above 0 in front. */
  project(x: number, y: number, z: number): Point & { depth: number; scale: number } {
    const { face } = this.frame
    const [a, b] = [face.width / 2, face.height / 2]
    const [cx, cy] = [face.x + a, face.y + b]
    const o = this.turn
    if (!o) return { x: cx + x * a, y: cy - y * b, depth: 0, scale: 1 }
    const at = Math.min(QUARTER, o.at)
    const [c, s] = [Math.cos(at), Math.sin(at)]
    const own = o.axis === "x" ? x : y
    const along = own * c + z * s
    const depth = o.way * (z * c - own * s)
    // The box is narrower while it stands on its edge, and what is in front is larger.
    const fit = 1 / (c + s) ** 0.92
    const scale = 1 + depth * 0.13 * Math.sin(2 * at)
    const other = 1 - (1 - fit) * 0.5
    return o.axis === "x" ? { x: cx + along * a * fit * scale, y: cy - y * b * other * scale, depth, scale } : { x: cx + x * a * other * scale, y: cy - along * b * fit * scale, depth, scale }
  }
  thing(i: number) {
    const z = this.turn ? this.places[this.turn.to][i] : 0
    return this.project(this.places[this.face.x][i] * INSET, this.places[this.face.y][i] * INSET, z * INSET)
  }
  /** The edges of the box, those at the back first. */
  edges() {
    const ends = [-1, 1]
    const lines = this.turn
      ? ends.flatMap((a) => ends.flatMap((b) => [[[a, b, -1], [a, b, 1]], [[a, -1, b], [a, 1, b]], [[-1, a, b], [1, a, b]]]))
      : [[[-1, -1, 0], [1, -1, 0]], [[-1, -1, 0], [-1, 1, 0]], [[1, -1, 0], [1, 1, 0]], [[-1, 1, 0], [1, 1, 0]]]
    return lines.map(([p, q]) => [this.project(p[0], p[1], p[2]), this.project(q[0], q[1], q[2])]).sort((a, b) => a[0].depth + a[1].depth - b[0].depth - b[1].depth)
  }
}

export const placeIn = (v: number, low: number, high: number) => clamp(((v - low) / (high - low)) * 2 - 1, -1, 1)
