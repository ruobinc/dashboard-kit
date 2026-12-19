// Axis helpers shared by charts that follow DESIGN.md's axis rules: y-axis
// labels in their own column, fitted ranges for lines, zero baselines for bars.

import * as React from "react"

/** A "nice" step (1, 2, 2.5 or 5 × 10^n) close to `raw`. */
export function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw))
  const unit = [1, 2, 2.5, 5, 10].find((u) => u * power >= raw) ?? 10
  return unit * power
}

/**
 * Line charts fit the data range plus ~10% (DESIGN.md: Axis baselines),
 * rounded out to round tick values.
 */
export function fitAxis(values: number[], tickCount: number) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = (max - min) * 0.1
  const step = niceStep((max - min + 2 * pad) / (tickCount - 1))
  const low = Math.max(0, Math.floor((min - pad) / step) * step)
  const high = Math.ceil((max + pad) / step) * step
  const ticks: number[] = []
  for (let v = low; v <= high + step / 2; v += step) ticks.push(v)
  return { domain: [low, high] as [number, number], ticks }
}

/** Bars start at zero (DESIGN.md: Axis baselines): 0 up to a round value above `max`. */
export function zeroAxis(max: number, tickCount: number) {
  const step = niceStep(max / (tickCount - 1) || 1)
  const high = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= high + step / 2; v += step) ticks.push(v)
  return { domain: [0, high] as [number, number], ticks }
}

/** Gap between the y-axis label column and the plot (DESIGN.md: Line chart). */
export const LABEL_GAP = 8
/** Axis tick text size: the chart container's text-xs. */
const TICK_FONT_SIZE = "12px"

/**
 * Width of the widest label as the browser draws it: same font, size and
 * tabular numerals as the ticks. A hidden element is cheaper to keep right than
 * canvas, which cannot apply tabular numerals.
 */
export function measureLabels(labels: string[], fontWeight = 400) {
  const probe = document.createElement("span")
  probe.style.cssText =
    `position:absolute;visibility:hidden;white-space:nowrap;` +
    `font-size:${TICK_FONT_SIZE};font-weight:${fontWeight};font-variant-numeric:tabular-nums`
  document.body.append(probe)
  const widths = labels.map((label) => {
    probe.textContent = label
    return probe.getBoundingClientRect().width
  })
  probe.remove()
  return Math.max(0, ...widths)
}

/** Re-renders once web fonts have loaded, so measurements use Geist rather than a fallback. */
export function useFontsReady() {
  const [ready, setReady] = React.useState(() => document.fonts?.status === "loaded")
  React.useEffect(() => {
    let active = true
    document.fonts?.ready.then(() => active && setReady(true))
    return () => {
      active = false
    }
  }, [])
  return ready
}

