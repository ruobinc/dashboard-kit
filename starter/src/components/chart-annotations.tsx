import * as React from "react"
import { usePlotArea, useXAxisScale, useYAxisScale } from "recharts"

import {
  firstClear,
  placeLabel,
  pointBoxes,
  pointsOfPath,
  type Box,
  type Point,
} from "@/lib/annotation-placement"
import { measureLabels, useFontsReady } from "@/lib/chart-axis"

/** A marked point: a dot and a short label ("High $49.9K"). */
export type Mark = { x: string; y: number; label: string; prefer: "above" | "below" }
/** A dated event: <ReferenceLine> draws the line; this draws its label. */
export type ChartEventLabel = { x: string; label: string }

const LABEL_HEIGHT = 16
const DOT_RADIUS = 3.5
const EVENT_LABEL_INSET = 4
/** How long to wait for the lines before drawing the labels without them. */
const MISSING_AFTER_MS = 1000
/** Spacing of the points sampled along each drawn line, in pixels. */
const SAMPLE_STEP = 2
/** Data lines must stay uncovered; reference lines (targets, events) are avoided when possible. */
const DATA_LINES = ".recharts-line-curve"
const REFERENCE_LINES = ".recharts-reference-line-line"

/** `missing`: still no data line a while after the chart rendered. */
type Drawn = { data: Point[]; reference: Point[]; missing: boolean }

function sample(shapes: SVGGeometryElement[]) {
  const points: Point[] = []
  for (const shape of shapes) {
    // Recharts lines are plain M/L/C paths: evaluate them directly. getPointAtLength
    // is the fallback for anything else (it walks the path on every call: slow).
    const parsed =
      shape instanceof SVGPathElement ? pointsOfPath(shape.getAttribute("d") ?? "", SAMPLE_STEP) : null
    if (parsed) {
      points.push(...parsed)
      continue
    }
    const length = shape.getTotalLength()
    for (let at = 0; at <= length; at += SAMPLE_STEP) {
      const { x, y } = shape.getPointAtLength(at)
      points.push({ x, y })
    }
  }
  return points
}

/**
 * Points along every line exactly as Recharts drew it, re-read whenever a line
 * changes (data, filter, size). Empty until the lines are on screen.
 */
function useDrawnPoints(group: React.RefObject<SVGGElement | null>) {
  const [points, setPoints] = React.useState<Drawn>({ data: [], reference: [], missing: false })
  React.useLayoutEffect(() => {
    const svg = group.current?.ownerSVGElement
    if (!svg) return
    let lastKey = ""
    let frame = 0
    const read = () => {
      const shapes = [...svg.querySelectorAll<SVGGeometryElement>(`${DATA_LINES}, ${REFERENCE_LINES}`)]
      const key = shapes.map((s) => s.getAttribute("d") ?? `${s.getAttribute("x1")},${s.getAttribute("y1")},${s.getAttribute("x2")},${s.getAttribute("y2")}`).join("|")
      if (key === lastKey) return
      lastKey = key
      setPoints({
        data: sample(shapes.filter((s) => s.matches(DATA_LINES))),
        reference: sample(shapes.filter((s) => s.matches(REFERENCE_LINES))),
        missing: false,
      })
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(read)
    }
    read()
    const timer = window.setTimeout(() => {
      if (!svg.querySelector(DATA_LINES)) setPoints((p) => ({ ...p, missing: true }))
    }, MISSING_AFTER_MS)
    const observer = new MutationObserver(schedule)
    observer.observe(svg, { subtree: true, childList: true, attributes: true, attributeFilter: ["d", "x1", "x2", "y1", "y2"] })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [group])
  return points
}

/**
 * Annotation labels that never cover data (DESIGN.md: Headlines and
 * annotations). Place inside a Recharts <LineChart>, after the lines.
 *
 * Each label tries above / below / right / left / the corners (starting with
 * `prefer`), first next to its point, then a little further out, and takes the
 * first spot that stays inside the chart and touches no data line, no other
 * label and no dot. Reference lines (a target, an event) are avoided too when
 * there is room. No halo or background: the position does the work.
 */
export function ChartAnnotations({
  marks,
  events = [],
  color = "var(--chart-1)",
}: {
  marks: Mark[]
  events?: ChartEventLabel[]
  color?: string
}) {
  const group = React.useRef<SVGGElement>(null)
  const plot = usePlotArea()
  const xScale = useXAxisScale()
  const yScale = useYAxisScale()
  const drawn = useDrawnPoints(group)
  useFontsReady()
  React.useEffect(() => {
    if (drawn.missing && import.meta.env.DEV) {
      console.warn(`[ChartAnnotations] no ${DATA_LINES} found; labels may cover lines`)
    }
  }, [drawn.missing])

  const layout = (() => {
    if (!plot || !xScale || !yScale) return null
    // Wait for the lines. If none appear (for example, a Recharts update renamed its
    // classes), still draw the dots and labels, avoiding only each other.
    if (drawn.data.length === 0 && !drawn.missing) return null
    const bounds: Box = { x0: plot.x, x1: plot.x + plot.width, y0: 0, y1: plot.y + plot.height }
    const obstacles = pointBoxes(drawn.data)
    const soft = pointBoxes(drawn.reference)
    const dots = marks.map((mark) => ({ mark, point: { x: Number(xScale(mark.x)), y: Number(yScale(mark.y)) } }))
    for (const { point } of dots) {
      const r = DOT_RADIUS + 1
      obstacles.push({ x0: point.x - r, x1: point.x + r, y0: point.y - r, y1: point.y + r })
    }

    // High and low labels first: they carry the story, so they get the first pick of space.
    const placed = dots.map(({ mark, point }) => {
      const size = { width: measureLabels([mark.label], 500), height: LABEL_HEIGHT }
      const { box } = placeLabel({ point, size, prefer: mark.prefer, obstacles, soft, bounds })
      obstacles.push(box)
      return { mark, point, box }
    })
    // Event labels after the marks: at the top, right of their line; else left of it; else a row lower.
    const eventLabels = events.map((event) => {
      const lineX = Number(xScale(event.x))
      const width = measureLabels([event.label])
      const options = [0, 1, 2].flatMap((row) => {
        const y0 = plot.y + 2 + row * LABEL_HEIGHT
        return [
          { x0: lineX + EVENT_LABEL_INSET, x1: lineX + EVENT_LABEL_INSET + width, y0, y1: y0 + LABEL_HEIGHT },
          { x0: lineX - EVENT_LABEL_INSET - width, x1: lineX - EVENT_LABEL_INSET, y0, y1: y0 + LABEL_HEIGHT },
        ]
      })
      // Reference lines (its own line included) don't count: the label sits beside its line by design.
      const box = firstClear(options, obstacles, bounds)
      obstacles.push(box)
      return { ...event, box }
    })

    return { eventLabels, placed }
  })()

  return (
    <g ref={group} className="pointer-events-none" data-annotations>
      {layout?.eventLabels.map((e) => (
        <text key={e.x} x={e.box.x0} y={(e.box.y0 + e.box.y1) / 2} dy="0.355em" className="fill-muted-foreground text-xs">
          {e.label}
        </text>
      ))}
      {layout?.placed.map(({ mark, point, box }) => (
        <g key={`${mark.x}-${mark.label}`}>
          <circle cx={point.x} cy={point.y} r={DOT_RADIUS} fill={color} stroke="var(--card)" strokeWidth={2} />
          <text x={box.x0} y={(box.y0 + box.y1) / 2} dy="0.355em" className="fill-foreground text-xs font-medium tabular-nums">
            {mark.label}
          </text>
        </g>
      ))}
    </g>
  )
}
