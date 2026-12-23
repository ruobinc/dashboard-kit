import { CausesEngine } from "./causesEngine.ts"
import { clamp, pull, type Sprung } from "./spring.ts"

// The jack-in-the-box: the open thing's parts jump out of a box on springs, those that rose above it, those that
// fell below, each as far as its change; the whole has a spring of its own on the same scale. A head that is
// pushed in is a part that did not change.

type Head = Sprung & { wait: number; x: number }

export class JackboxEngine extends CausesEngine {
  heads: Head[] = []
  /** The head in the hand. */
  held: number | null = null
  /** The box: `wide` when names stand in one row, else in two. */
  box = { x: 0, y: 0, width: 0, height: 0, rows: 1 }
  /** Between one head and the next. */
  slot = 1
  radius = 1
  /** px per unit. */
  scale = 1
  /** Where the whole stands. */
  whole = 0

  protected lay(fresh: boolean) {
    const { stage, small } = this.frame
    const { parts } = this
    const rise = parts.reduce((s, p) => s + Math.max(0, p.written), 0)
    const fall = parts.reduce((s, p) => s - Math.min(0, p.written), 0)
    this.slot = Math.min(stage.width / (parts.length + 1.5), small ? 130 : 170)
    const rows = this.slot < 62 ? 2 : 1
    const height = rows === 2 ? 36 : small ? 22 : 40
    this.radius = Math.min(this.slot * 0.3, stage.height * 0.085, 34)
    // A head, and the value beyond it.
    const pad = 2 * this.radius + (small ? 16 : 26)
    const [above, below] = [rise > 0 ? pad : 4, fall > 0 ? pad : 4]
    // Room for either side in full: with the other side pushed in, the whole reaches that far.
    this.scale = Math.max(10, stage.height - height - above - below) / Math.max(1, rise + fall)
    const width = this.slot * (parts.length + 1.5)
    this.box = { x: stage.x + (stage.width - width) / 2, y: stage.y + above + rise * this.scale, width, height, rows }
    this.whole = this.box.x + this.slot * 0.65
    if (fresh) this.heads = parts.map((_, i) => ({ at: 0, v: 0, wait: 0.2 + i * 0.09, x: 0 }))
    this.heads.forEach((h, i) => (h.x = this.box.x + this.slot * (i + 1.95)))
    this.held = null
  }
  /** What a part comes to now: nothing when it is pushed in. */
  value(part: number) {
    return this.held === part ? this.heads[part].at : this.out.has(part) ? 0 : this.parts[part].written
  }
  get sum() {
    return this.heads.reduce((s, h) => s + h.at, 0)
  }
  /** The edge a spring stands on, and where its head sits for a value. */
  foot(up: boolean) {
    return up ? this.box.y : this.box.y + this.box.height
  }
  head(part: number) {
    const up = this.parts[part].written >= 0
    const h = this.heads[part]
    return { x: h.x, y: this.foot(up) - h.at * this.scale - (up ? this.radius : -this.radius), up }
  }
  partAt(p: { x: number; y: number }) {
    const inBox = p.y > this.box.y - 4 && p.y < this.box.y + this.box.height + 4
    let best: number | null = null
    let near = 12
    this.heads.forEach((h, i) => {
      if (inBox && Math.abs(p.x - h.x) < this.slot / 2) [best, near] = [i, -1]
      const head = this.head(i)
      const d = Math.hypot(p.x - head.x, p.y - head.y) - this.radius
      if (!this.out.has(i) && d < near) [best, near] = [i, d]
    })
    return best
  }

  /** A head follows the hand, between the box and a little past its real place. */
  push(part: number, from: number, by: number) {
    this.held = part
    const real = this.parts[part].written
    Object.assign(this.heads[part], { at: clamp(from - by / this.scale, Math.min(0, real), Math.max(0, real)), v: 0, wait: 0 })
  }
  /** Let go: nearly all the way in, it stays in; true when that changes what is out. */
  release(cancelled = false): boolean {
    const part = this.held
    this.held = null
    if (part === null || cancelled) return false
    const into = Math.abs(this.heads[part].at) < Math.abs(this.parts[part].written) * 0.2
    if (into === this.out.has(part)) return false
    this.toggle(part)
    return true
  }

  protected stepParts(dt: number) {
    let moving = false
    this.heads.forEach((h, i) => {
      if (this.held === i) return
      if (h.wait > 0) {
        h.wait -= dt
        moving = true
      } else if (pull(h, this.value(i), dt, 210, 9, 0.4 / this.scale)) moving = true
    })
    return moving
  }
  protected settleParts() {
    this.heads.forEach((h, i) => Object.assign(h, { at: this.value(i), v: 0, wait: 0 }))
  }
}
