import { t } from "@/i18n"

import type { Changed } from "../data/causes"
import { measure } from "../format"
import { nameSize } from "./balanceEngine"
import { drawName } from "./canvasText"
import { roundLength, type CausesEngine } from "./causesEngine"
import { textWidth } from "./layout"

// How the things look that the jack-in-the-box and the stepping stones share: the field, the shelf, the scale mark.

export type CausesInk = {
  css: CSSStyleDeclaration
  color: (name: string) => string
  /** The colors of a rise and of a fall: good or bad news, as the recipe says. */
  up: string
  down: string
  change: (v: number) => string
  small: boolean
}

export function stroke(g: CanvasRenderingContext2D, points: readonly { x: number; y: number }[], color: string, width: number, dash: number[] = []) {
  g.beginPath()
  for (const p of points) g.lineTo(p.x, p.y)
  g.setLineDash(dash)
  g.strokeStyle = color
  g.lineWidth = width
  g.lineCap = g.lineJoin = "round"
  g.stroke()
  g.setLineDash([])
}
export function disc(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, Math.max(0, r), 0, 2 * Math.PI)
  g.fill()
}
/** A text; `halo` keeps it apart from a line it crosses. */
export function write(g: CanvasRenderingContext2D, ink: CausesInk, text: string, x: number, y: number, size: number, color: string, { weight = 600, align = "center", halo = false }: { weight?: number; align?: CanvasTextAlign; halo?: boolean } = {}) {
  g.font = `${weight} ${size}px ${ink.css.fontFamily}`
  g.textAlign = align
  if (halo) {
    g.strokeStyle = ink.color("--stage")
    g.lineWidth = 6
    g.lineJoin = "round"
    g.strokeText(text, x, y)
  }
  g.fillStyle = color
  g.fillText(text, x, y)
  g.textAlign = "center"
}

/** The words on top: where nothing changed, and the way of a rise and a fall. `real`: where the open thing is now. */
export function drawAxis(g: CanvasRenderingContext2D, ink: CausesInk, frame: CausesEngine["frame"], zero: number, foot: number, real: number | null = null) {
  const { plot } = frame
  const size = ink.small ? 11 : 14
  const y = plot.y + size * 0.6
  const muted = ink.color("--ink-muted")
  stroke(g, [{ x: zero, y: y + size }, { x: zero, y: foot }], muted, 1.3, [3, 6])
  const k = t.showcaseKit
  const same = Math.max(textWidth(k.causesZero, size) / 2 + 2, 0)
  write(g, ink, k.causesZero, Math.max(plot.x + same, Math.min(plot.x + plot.width - same, zero)), y, size, muted, { weight: 500 })
  const ends = [zero, ...(real === null ? [] : [real])]
  const room = (text: string) => textWidth(text, size) + same + 12
  if (Math.min(...ends) - plot.x > room(k.causesDown)) write(g, ink, k.causesDown, plot.x, y, size, ink.down, { align: "left" })
  if (plot.x + plot.width - Math.max(...ends) > room(k.causesUp)) write(g, ink, k.causesUp, plot.x + plot.width, y, size, ink.up, { align: "right" })
  if (real !== null) {
    stroke(g, [{ x: real, y: y + size }, { x: real, y: foot }], ink.color("--ink"), 1.3, [3, 6])
    if (Math.abs(real - zero) > same + textWidth(k.causesNow, size)) write(g, ink, k.causesNow, real, y, size, ink.color("--ink"), { weight: 700 })
  }
}

/** The width a scale mark along the bottom takes with its text. */
export function scaleWidth(scale: number, small: boolean) {
  const v = roundLength(scale, small ? 26 : 44)
  return v * scale + textWidth(measure.short(v), small ? 10 : 12) * 1.1 + 12
}
/** How much a length is: along the bottom, or standing on a line (`up`: 1 up, -1 down). */
export function drawScale(g: CanvasRenderingContext2D, ink: CausesInk, scale: number, at: { x: number; y: number }, up: 0 | 1 | -1) {
  const v = roundLength(scale, ink.small ? 26 : 44)
  const long = v * scale
  const muted = ink.color("--ink-muted")
  const size = ink.small ? 10 : 12
  const text = measure.short(v)
  if (up === 0) {
    stroke(g, [{ x: at.x - long, y: at.y - 4 }, { x: at.x - long, y: at.y }, at, { x: at.x, y: at.y - 4 }], muted, 1.3)
    return write(g, ink, text, at.x - long - 7, at.y - 3, size, muted, { weight: 500, align: "right" })
  }
  const end = at.y - up * long
  stroke(g, [{ x: at.x - 4, y: end }, { x: at.x, y: end }, at, { x: at.x - 4, y: at.y }], muted, 1.3)
  write(g, ink, text, at.x, end - up * size * 0.8, size, muted, { weight: 500 })
}

/** Names of circles too small to hold one, beside them, where there is room: of a few things all, of many those that changed most. */
function namesBeside(g: CanvasRenderingContext2D, e: CausesEngine, things: readonly Changed[], names: readonly string[], ink: CausesInk) {
  const { small, plot } = e.frame
  // Not while they are on their way.
  if (e.bodies.some((b) => Math.hypot(b.x - b.field.x, b.y - b.field.y) > 1.5)) return
  const size = small ? 11 : 13
  const most = things.length <= 14 ? things.length : 6
  const used: { x: number; right: number; y: number; bottom: number }[] = []
  const byChange = things.map((_, i) => i).sort((a, b) => Math.abs(things[b].change) - Math.abs(things[a].change))
  for (const i of byChange.slice(0, most)) {
    const b = e.bodies[i]
    if (nameSize(b.r, textWidth(names[i], 1)) >= 9) continue
    const width = textWidth(names[i], size) * 1.08
    const side = b.r + 5 + width / 2
    const off = b.r + size * 0.85
    for (const [x, y] of [[b.x, b.y + off], [b.x, b.y - off], [b.x + side, b.y], [b.x - side, b.y]]) {
      const box = { x: x - width / 2, right: x + width / 2, y: y - size * 0.6, bottom: y + size * 0.6 }
      if (box.x < plot.x || box.right > plot.x + plot.width || box.y < plot.y + size * 2 || box.bottom > plot.y + plot.height) continue
      if (box.x < e.middle + 3 && e.middle - 3 < box.right) continue
      if (used.some((u) => box.x < u.right + 4 && u.x < box.right + 4 && box.y < u.bottom && u.y < box.bottom)) continue
      if (e.bodies.some((o) => Math.hypot(Math.max(box.x - o.x, 0, o.x - box.right), Math.max(box.y - o.y, 0, o.y - box.bottom)) < o.r)) continue
      used.push(box)
      write(g, ink, names[i], x, y, size, ink.color("--ink"))
      break
    }
  }
}

/** Every thing: on the field by its change, or on the shelf while one is open. */
export function drawField(g: CanvasRenderingContext2D, e: CausesEngine, things: readonly Changed[], names: readonly string[], hot: number | null, ink: CausesInk) {
  const { small, plot, named, shelf } = e.frame
  if (e.thing === null) drawAxis(g, ink, e.frame, e.middle, plot.y + plot.height)
  if (e.thing !== null) {
    // The open thing left its place on the shelf: a ring keeps it.
    const { shelf: home } = e.bodies[e.thing]
    g.beginPath()
    g.arc(home.x, home.y, home.r, 0, 2 * Math.PI)
    g.strokeStyle = ink.color("--ink-muted")
    g.lineWidth = 1.5
    g.stroke()
  } else namesBeside(g, e, things, names, ink)
  const order = things.map((_, i) => i).sort((a, b) => Number(a === e.thing) - Number(b === e.thing))
  for (const i of order) {
    const b = e.bodies[i]
    const open = i === e.thing
    g.globalAlpha = hot === i ? 1 : hot !== null && e.thing === null ? b.fade * 0.6 : b.fade
    disc(g, b.x, b.y, b.r, things[i].change === 0 ? ink.color("--ink-muted") : things[i].change > 0 ? ink.up : ink.down)
    if (open) {
      g.globalAlpha = 1
      g.beginPath()
      g.arc(b.x, b.y, b.r + 2.5, 0, 2 * Math.PI)
      g.strokeStyle = ink.color("--ink")
      g.lineWidth = 2
      g.stroke()
    }
    const size = Math.min(small ? 12 : 16, nameSize(b.r, textWidth(names[i], 1)))
    if (e.thing === null && size >= 9) write(g, ink, names[i], b.x, b.y, size, ink.color("--stage"))
    if (e.thing !== null && named && (!open || b.y > shelf.y)) {
      g.globalAlpha = 1
      g.fillStyle = ink.color(open ? "--ink" : "--ink-muted")
      drawName(g, ink.css, names[i], { x: b.shelf.x, y: b.shelf.y + (small ? 14 : 19) }, shelf.each - 4, small ? 10 : 12, open ? 700 : 500)
    }
  }
  g.globalAlpha = 1
}
