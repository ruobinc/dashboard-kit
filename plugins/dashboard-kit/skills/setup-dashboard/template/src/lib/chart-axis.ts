// Axis helpers shared by charts that follow DESIGN.md's axis rules: y-axis
// labels in their own column, fitted ranges for lines, zero baselines for bars.

import * as React from "react"

/** A "nice" step (1, 2, 2.5 or 5 × 10^n) close to `raw`. 1 when `raw` is not a positive number. */
export function niceStep(raw: number) {
  if (!Number.isFinite(raw) || raw <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(raw))
  const unit = [1, 2, 2.5, 5, 10].find((u) => u * power >= raw) ?? 10
  return unit * power
}

/** Ticks from `low` to `high` every `step`, without floating-point drift (0.30000000000000004). */
function ticksBetween(low: number, high: number, step: number) {
  const count = Math.round((high - low) / step)
  return Array.from({ length: count + 1 }, (_, i) => Number((low + i * step).toPrecision(12)))
}

/**
 * Line charts fit the data range plus ~10% (DESIGN.md: Axis baselines),
 * rounded out to round tick values. The axis goes below zero only when the data
 * does. A flat series (one value, or all equal) gets a span around its value; no
 * data gives 0–1.
 */
export function fitAxis(values: number[], tickCount: number) {
  const finite = values.filter(Number.isFinite)
  if (finite.length === 0) return { domain: [0, 1] as [number, number], ticks: [0, 1] }
  const dataMin = Math.min(...finite)
  let min = dataMin
  let max = Math.max(...finite)
  if (min === max) {
    const half = min === 0 ? 1 : Math.abs(min) * 0.1
    min -= half
    max += half
  }
  const pad = (max - min) * 0.1
  const step = niceStep((max - min + 2 * pad) / (Math.max(2, tickCount) - 1))
  let low = Math.floor((min - pad) / step) * step
  if (dataMin >= 0) low = Math.max(0, low)
  const high = Math.ceil((max + pad) / step) * step
  return { domain: [low, high] as [number, number], ticks: ticksBetween(low, high, step) }
}

/** Bars start at zero (DESIGN.md: Axis baselines): 0 up to a round value above `max`. */
export function zeroAxis(max: number, tickCount: number) {
  const top = Number.isFinite(max) && max > 0 ? max : 1
  const step = niceStep(top / (Math.max(2, tickCount) - 1))
  const high = Math.ceil(top / step) * step
  return { domain: [0, high] as [number, number], ticks: ticksBetween(0, high, step) }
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

