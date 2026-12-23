import type { Part } from "../data/causes"
import { displayValue } from "../format"
import { drawAxis, disc, drawScale, scaleWidth, stroke, write, type CausesInk } from "./causesPaint"
import type { HopsEngine } from "./hopsEngine"
import { textWidth } from "./layout"

/** The arches between where the thing stood and where it is, with their names where they have room. */
export function drawHops(g: CanvasRenderingContext2D, e: HopsEngine, parts: readonly Part[], written: number, hot: number | null, ink: CausesInk) {
  const { small } = ink
  const { stage, shelf, chips } = e.frame
  const { line } = e
  drawAxis(g, ink, e.frame, e.zero, line, e.zero + written * e.scale)
  stroke(g, [{ x: stage.x, y: line }, { x: stage.x + stage.width, y: line }], ink.color("--panel-border"), 2)
  const muted = ink.color("--ink-muted")
  const large = parts.map((_, i) => i).sort((a, b) => Math.abs(parts[b].written) - Math.abs(parts[a].written))
  for (const i of large) {
    const { from, to, top } = e.arch(i)
    const wide = Math.abs(to - from) / 2
    if (wide < 0.5) continue
    const done = e.drawn(i)
    const middle = (from + to) / 2
    const color = ink.color(`--series-${parts[i].color + 1}`)
    const half = (share: number) => {
      g.beginPath()
      // A rise goes over the line from left to right, a fall under it from right to left.
      if (top >= 0) g.ellipse(middle, line, wide, top, 0, Math.PI, Math.PI * (1 + share))
      else g.ellipse(middle, line, wide, -top, 0, 0, Math.PI * share)
    }
    half(1)
    g.fillStyle = color
    g.globalAlpha = (hot === i ? 0.42 : 0.2) * (done > 0 ? 1 : 0.4)
    g.fill()
    g.strokeStyle = color
    g.lineWidth = small ? 3 : 5
    g.lineCap = "butt"
    g.globalAlpha = 0.3
    g.stroke()
    g.globalAlpha = 1
    half(done)
    if (done > 0) g.stroke()
  }
  for (const i of e.order) {
    const { from, to } = e.arch(i)
    disc(g, from, line, small ? 3.5 : 5, muted)
    disc(g, to, line, small ? 3.5 : 5, muted)
  }
  const size = small ? 11 : 15
  const high = size * 1.25
  const used: { x: number; y: number; right: number; bottom: number }[] = []
  // Where a larger part finds no room for its name, no smaller one gets it: a name on the small one alone would mislead.
  const full = new Set<number>()
  for (const i of large) {
    if (e.out.has(i) || e.drawn(i) < 0.5) continue
    const { from, to, top } = e.arch(i)
    const middle = (from + to) / 2
    const wide = Math.abs(to - from)
    const side = top >= 0 ? 1 : -1
    if (full.has(side)) continue
    full.add(side)
    const [name, value] = [displayValue(parts[i].id), ink.change(parts[i].written)]
    const width = Math.max(textWidth(name, size) * 1.05, textWidth(value, size) * 1.05)
    const x = Math.max(stage.x + width / 2, Math.min(stage.x + stage.width - width / 2, middle))
    // Next to the arch, else further out with a thin line to it; a name that finds no room is on the press or hover card.
    for (const step of [0, 1, 2, 3]) {
      const near = line - top - side * (7 + step * high * 2.1)
      const far = near - side * high * 2
      const spot = { x: x - width / 2 - 3, right: x + width / 2 + 3, y: Math.min(near, far), bottom: Math.max(near, far) }
      if (spot.y < stage.y + size * 1.3 || spot.bottom > shelf.y - size) continue
      if (used.some((u) => spot.x < u.right && u.x < spot.right && spot.y < u.bottom && u.y < spot.bottom)) continue
      // A name on another part's arch reads as that part's.
      const onOther = parts.some((_, j) => {
        if (j === i || e.out.has(j)) return false
        const other = e.arch(j)
        const [left, right] = [Math.min(other.from, other.to), Math.max(other.from, other.to)]
        // The name of an arch too narrow to see needs the plain ground.
        const inset = wide < 6 ? 0 : (right - left) * 0.2
        return spot.x < right - inset && left + inset < spot.right && spot.y < Math.max(line, line - other.top) && Math.min(line, line - other.top) < spot.bottom
      })
      if (onOther) continue
      used.push(spot)
      full.delete(side)
      if (step > 0) stroke(g, [{ x: middle, y: line - top - side * 3 }, { x, y: near }], muted, 1)
      const y = (row: number) => spot.y + high * (row + 0.5)
      write(g, ink, name, x, y(0), size, ink.color("--ink"), { weight: 700, halo: true })
      write(g, ink, value, x, y(1), size, ink.color("--ink"), { halo: true })
      break
    }
  }
  // The scale mark takes a corner that no arch, name or ball is in.
  const wide = scaleWidth(e.scale, small)
  const ball = small ? 14 : 24
  const taken = [...used, ...parts.map((_, i) => {
    const { from, to, top } = e.arch(i)
    return { x: Math.min(from, to), right: Math.max(from, to), y: Math.min(line, line - top) - 4, bottom: Math.max(line, line - top) + 4 }
  }), ...[e.zero + written * e.scale, e.zero + parts.reduce((s, p, i) => s + (e.out.has(i) ? 0 : p.written), 0) * e.scale].map((x) => ({ x: x - ball, right: x + ball, y: line - ball, bottom: line + ball }))]
  const bottom = stage.y + stage.height
  const top = stage.y + size * 3
  // Beside the chips there is room while they are few.
  const beside = e.out.size < 2 ? [chips.y + chips.height / 2 + 4] : []
  const lines = [e.zero, e.zero + written * e.scale].map((x) => ({ x: x - 4, right: x + 4, y: stage.y, bottom: line }))
  taken.push(...lines)
  const corners = [bottom, ...beside, top].flatMap((y) => [stage.x + stage.width - 2, stage.x + wide].map((x) => ({ x, y })))
  const free = corners.find(({ x, y }) => !(y - 14 < line && line < y + 4) && !taken.some((s) => x - wide < s.right && s.x < x + 4 && y - 14 < s.bottom && s.y < y + 4))
  if (free) drawScale(g, ink, e.scale, free, 0)
}
