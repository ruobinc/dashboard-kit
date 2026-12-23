import { t } from "@/i18n"

import type { Part } from "../data/causes"
import { displayValue } from "../format"
import { drawName } from "./canvasText"
import { disc, drawScale, stroke, write, type CausesInk } from "./causesPaint"
import type { JackboxEngine } from "./jackboxEngine"
import { textWidth } from "./layout"

const COILS = 9

/** The box, the heads on their springs, and the whole on its own. */
export function drawJackbox(g: CanvasRenderingContext2D, e: JackboxEngine, parts: readonly Part[], hot: number | null, ink: CausesInk) {
  const { box, radius: r, slot } = e
  const { small } = ink
  const muted = ink.color("--ink-muted")
  const strong = ink.color("--ink")
  const spring = (x: number, from: number, to: number, color: string) =>
    stroke(g, Array.from({ length: COILS + 1 }, (_, i) => ({ x: i === 0 || i === COILS ? x : x + (i % 2 ? 1 : -1) * r * 0.5, y: from + ((to - from) * i) / COILS })), color, small ? 2 : 3)
  const value = (v: number, x: number, y: number, color: string, most: number, weight = 700) => {
    const text = ink.change(v)
    write(g, ink, text, x, y, Math.min(small ? 12 : 16, (most - 4) / (textWidth(text, 1) * 1.08)), color, { weight })
  }
  const beyond = small ? 9 : 13
  parts.forEach((p, i) => {
    const h = e.head(i)
    const out = e.out.has(i) && e.held !== i
    if (out && Math.abs(e.heads[i].at * e.scale) < r) return
    g.globalAlpha = hot !== null && hot !== i ? 0.55 : 1
    spring(h.x, e.foot(h.up), h.y + (h.up ? r : -r), muted)
    disc(g, h.x, h.y, r, ink.color(`--series-${p.color + 1}`))
    if (!out) value(e.value(i), h.x, h.y + (h.up ? -1 : 1) * (r + beyond), e.value(i) >= 0 && h.up ? ink.up : ink.down, slot)
    g.globalAlpha = 1
  })

  const total = parts.reduce((s, _, i) => s + e.value(i), 0)
  const up = e.sum >= 0
  const end = e.foot(up) - e.sum * e.scale
  spring(e.whole, e.foot(up), end, strong)
  // The whole is no part: it takes the color of none.
  g.fillStyle = strong
  g.beginPath()
  g.roundRect(e.whole - r * 1.15, up ? end - 2 * r : end, r * 2.3, 2 * r, r * 0.4)
  g.fill()
  value(total, e.whole, end + (up ? -1 : 1) * (2 * r + beyond), strong, slot * 1.25)

  // On the side with more room, so that it stands clear of the heads.
  const { stage } = e.frame
  const above = box.y - stage.y >= stage.y + stage.height - box.y - box.height
  drawScale(g, ink, e.scale, { x: e.whole + slot * 0.72, y: e.foot(above) }, above ? 1 : -1)

  g.fillStyle = ink.color("--panel")
  g.beginPath()
  g.roundRect(box.x, box.y, box.width, box.height, small ? 6 : 10)
  // Glass panels let the springs shine through; the box does not.
  g.fillStyle = ink.color("--stage")
  g.fill()
  g.fillStyle = ink.color("--panel")
  g.fill()
  g.strokeStyle = ink.color("--panel-border")
  g.lineWidth = 1.5
  g.stroke()
  const size = small ? 12 : 15
  const label = (text: string, x: number, row: number, color: string | null, fill: string | null) => {
    const most = Math.min(slot * box.rows - 4, 2 * Math.min(x - box.x, box.x + box.width - x) - 4)
    const y = box.rows === 1 ? box.y + box.height / 2 : box.y + box.height * (row % 2 ? 0.73 : 0.27)
    if (fill) {
      const width = Math.min(most, textWidth(text, size) * 1.1 + 14)
      const height = box.rows === 1 ? box.height - 6 : box.height / 2 - 2
      g.fillStyle = fill
      g.beginPath()
      g.roundRect(x - width / 2, y - height / 2, width, height, 6)
      g.fill()
    }
    g.fillStyle = color ?? strong
    drawName(g, ink.css, text, { x, y }, most, size, 600)
  }
  label(t.showcaseKit.causesWhole, e.whole, 1, null, null)
  parts.forEach((p, i) => {
    const out = e.out.has(i) && e.held !== i
    label(displayValue(p.id), e.heads[i].x, i, out ? ink.color(`--on-series-${p.color + 1}`) : null, out ? ink.color(`--series-${p.color + 1}`) : null)
  })
}
