import * as React from "react"

import type { Bucket, ViewId } from "../data/model"
import { ON_SERIES_FILL, SERIES_FILL } from "../palettes"
import type { Label, Rect } from "./layout"
import { layoutView } from "./views"

// The main chart: one SVG over the whole stage. Resting marks are laid out inside
// the plot safe area; the background grid runs full-bleed. Views switch instantly
// at this stop; the keyed morph comes at stop 3.

const GRID_STEP = 48

function labelClass(label: Label) {
  const size = label.size === "body" ? "text-body" : "text-caption"
  const weight = label.weight === "medium" ? "font-medium" : ""
  const tone =
    label.tone.kind === "series" ? ON_SERIES_FILL[label.tone.product] : label.tone.kind === "muted" ? "fill-ink-muted" : "fill-ink"
  return `${size} ${weight} ${tone} tabular-nums`
}

export function MainChart({ view, buckets, plot, title }: { view: ViewId; buckets: Bucket[]; plot: Rect; title: string }) {
  const layout = React.useMemo(() => layoutView(view, buckets, plot), [view, buckets, plot])
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const ref = React.useRef<SVGSVGElement>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const lines = Math.ceil(size.height / GRID_STEP)

  return (
    <svg ref={ref} className="size-full" role="img" aria-label={title}>
      <g aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <line key={i} x1={0} x2={size.width} y1={(i + 1) * GRID_STEP} y2={(i + 1) * GRID_STEP} className="stroke-grid" />
        ))}
      </g>
      <g aria-hidden="true">
        {layout.rules.map((r) => (
          <line key={r.key} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} className="stroke-grid" />
        ))}
      </g>
      <g>
        {layout.rings.map((r) => (
          <circle key={r.key} cx={r.cx} cy={r.cy} r={r.r} className="fill-panel/60 stroke-ink-muted/40" strokeDasharray="4 4" />
        ))}
      </g>
      <g>
        {layout.marks.map((m) => (
          <rect key={m.key} x={m.x} y={m.y} width={m.w} height={m.h} rx={m.rx} className={SERIES_FILL[m.product]} />
        ))}
      </g>
      <g>
        {layout.labels.map((l) => (
          <text key={l.key} x={l.x} y={l.y} textAnchor={l.anchor} className={labelClass(l)}>
            {l.text}
          </text>
        ))}
      </g>
    </svg>
  )
}
