import { fitText, textWidth, type Rect } from "./layout"

// Text and chips that the canvases of the layouts one plays with share.

/** The most a name may shrink to fit its place, in px. */
const LEAST = 9

/** A name in the middle of its place: smaller when it has to be, then cut. */
export function drawName(g: CanvasRenderingContext2D, css: CSSStyleDeclaration, name: string, at: { x: number; y: number }, width: number, size: number, weight = 500) {
  const fit = Math.max(LEAST, Math.min(size, (width * size) / Math.max(1, textWidth(name, size) * 1.08)))
  g.font = `${weight} ${fit}px ${css.fontFamily}`
  g.fillText(fitText(name, width, fit) || `${[...name].slice(0, 3).join("")}…`, at.x, at.y)
}

export type Chip = Rect & { text: string; /** Position in the series colors, or none for a plain one. */ color: number | null }

/** Chips side by side in the middle of a strip; they shrink together when they are too wide for it. */
export function chipRow(texts: { text: string; color: number | null }[], strip: Rect, size: number): Chip[] {
  const gap = 8
  const widths = texts.map((c) => textWidth(c.text, size) * 1.08 + size * 1.7)
  const all = widths.reduce((a, b) => a + b, 0) + gap * (texts.length - 1)
  const k = Math.min(1, strip.width / Math.max(1, all))
  let x = strip.x + (strip.width - all * k) / 2
  return texts.map((c, i) => {
    const chip = { ...c, x, y: strip.y, width: widths[i] * k, height: strip.height }
    x += (widths[i] + gap) * k
    return chip
  })
}

export function drawChips(g: CanvasRenderingContext2D, css: CSSStyleDeclaration, chips: readonly Chip[], size: number) {
  for (const c of chips) {
    const color = (name: string) => css.getPropertyValue(name)
    g.beginPath()
    g.roundRect(c.x, c.y, c.width, c.height, c.height / 2)
    if (c.color === null) {
      g.strokeStyle = color("--ink-muted")
      g.lineWidth = 1.2
      g.stroke()
    } else {
      g.fillStyle = color(`--series-${c.color + 1}`)
      g.fill()
    }
    g.fillStyle = c.color === null ? color("--ink") : color(`--on-series-${c.color + 1}`)
    drawName(g, css, c.text, { x: c.x + c.width / 2, y: c.y + c.height / 2 + 0.5 }, c.width - size, size, 600)
  }
}

/** The chip under a point, a finger's width around it included. */
export const chipAt = (chips: readonly Chip[], p: { x: number; y: number }) => chips.find((c) => p.x > c.x - 4 && p.x < c.x + c.width + 4 && Math.abs(p.y - c.y - c.height / 2) < Math.max(22, c.height / 2)) ?? null

/** Chips to choose one of: the chosen one is filled. */
export function drawChoice(g: CanvasRenderingContext2D, css: CSSStyleDeclaration, chips: readonly Chip[], chosen: number, size: number) {
  const ink = css.getPropertyValue("--ink")
  chips.forEach((c, i) => {
    g.beginPath()
    g.roundRect(c.x, c.y, c.width, c.height, c.height / 2)
    g.fillStyle = g.strokeStyle = i === chosen ? ink : css.getPropertyValue("--ink-muted")
    g.lineWidth = 1.2
    if (i === chosen) g.fill()
    else g.stroke()
    g.fillStyle = i === chosen ? css.getPropertyValue("--stage") : ink
    drawName(g, css, c.text, { x: c.x + c.width / 2, y: c.y + c.height / 2 + 0.5 }, c.width - size, size, 600)
  })
}
