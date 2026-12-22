import * as React from "react"

import { formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { sum } from "../data/model"
import type { MosaicScene } from "../data/mosaic"
import { bucketName, bucketTitle, measure, seriesName } from "../format"
import { SERIES_FILL, type LookMotion } from "../looks"
import type { Selection } from "../select"
import { textWidth, type Rect } from "./layout"
import { levelled, mosaicAt, mosaicCells, mosaicFrame, mosaicMs, type MosaicFrame, type MosaicMove } from "./mosaicLayout"
import { Tooltip } from "./Tooltip"
import { useSwipe } from "./useSwipe"

// The mosaic layout's chart: the total as one surface. React draws the names and the hover
// areas; the moving cells are written on refs, frame by frame (mosaicLayout.ts). Another
// scene levels the columns out and cuts them anew; a press on a column widens it, so its
// colors can be read; a lit series stands on the baseline.

/** Opacity of the cells that do not show the selected series (as in MainChart). */
const DIM = 0.22
const LABEL = 24

export function MosaicChart({
  scenes,
  scene,
  series,
  plot,
  motion,
  selection,
  onStep,
  onTouch,
}: {
  scenes: MosaicScene[]
  /** Index of the shown scene. */
  scene: number
  series: string[]
  plot: Rect
  motion: LookMotion
  selection: Selection | null
  /** A sideways swipe: the next (1) or previous (−1) scene. */
  onStep: (by: 1 | -1) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const reduced = useReducedMotion()
  const shown = scenes[scene]
  const small = plot.height < 300 || plot.width < 600
  const area = React.useMemo<Rect>(() => {
    const left = small ? 12 : 60
    return { x: plot.x + left, y: plot.y + 4, width: plot.width - left - (small ? 12 : 24), height: plot.height - 4 - LABEL }
  }, [plot, small])
  const lit = selection?.kind === "series" ? series.indexOf(selection.series) : -1
  const [hovered, setHovered] = React.useState<{ group: number; series: number } | null>(null)
  const [opened, setOpened] = React.useState(-1)
  // Details and a widened column belong to the scene they were opened in.
  const [shownId, setShownId] = React.useState(shown.id)
  if (shownId !== shown.id) {
    setShownId(shown.id)
    setHovered(null)
    setOpened(-1)
  }

  const groups = React.useMemo(() => shown.buckets.map((b) => b.values), [shown])
  const frame = React.useMemo(() => mosaicFrame(groups, { lit, open: opened }), [groups, lit, opened])
  const cells = React.useMemo(() => mosaicCells(frame, area), [frame, area])
  const columns = Math.max(...scenes.map((s) => s.buckets.length))

  const rects = React.useRef<(SVGRectElement | null)[][]>([])
  const names = React.useRef<SVGGElement>(null)
  const drawn = React.useRef<MosaicFrame | null>(null)
  const last = React.useRef<string | null>(null)
  /** When the first rise began; it goes on through a resize or a press. Null once it has ended. */
  const rise = React.useRef<number | null>(0)
  const swiped = React.useRef(false)

  React.useLayoutEffect(() => {
    const draw = (f: MosaicFrame) => {
      drawn.current = f
      const now = mosaicCells(f, area)
      for (let k = 0; k < columns; k++)
        series.forEach((_, s) => {
          const el = rects.current[k]?.[s]
          const c = now[k]?.[s]
          if (!el) return
          el.setAttribute("x", String(c?.x ?? 0))
          el.setAttribute("y", String(c?.y ?? 0))
          el.setAttribute("width", String(c?.w ?? 0))
          el.setAttribute("height", String(c?.h ?? 0))
          el.setAttribute("rx", String(c?.rx ?? 0))
        })
    }
    const move: MosaicMove = rise.current !== null ? "enter" : last.current !== shown.id ? "cut" : "glide"
    last.current = shown.id
    const from = drawn.current ?? frame
    if (reduced) {
      rise.current = null
      names.current?.setAttribute("opacity", "1")
      draw(frame)
      return
    }
    const total = mosaicMs(move, motion)
    const level = levelled(frame, groups, lit)
    let handle = 0
    let start: number | null = null
    const tick = (time: number) => {
      start ??= (move === "enter" && rise.current) || time
      if (move === "enter") rise.current = start
      const elapsed = time - start
      draw(mosaicAt(from, frame, level, move, elapsed, motion))
      // New names come in over the last part of the way.
      names.current?.setAttribute("opacity", String(move === "glide" ? 1 : Math.min(1, Math.max(0, (elapsed / total) * 4 - 3))))
      if (elapsed < total) handle = requestAnimationFrame(tick)
      else rise.current = null
    }
    tick(performance.now())
    return () => cancelAnimationFrame(handle)
  }, [frame, groups, lit, area, shown.id, series, columns, motion, reduced])

  const swipe = useSwipe(
    (by) => {
      swiped.current = true
      onStep(by)
    },
    () => {
      swiped.current = false
      onTouch()
    }
  )

  const total = sum(groups.flat())
  const columnName = (k: number) => bucketName(shown.view, shown.buckets[k])
  const detail = hovered && cells[hovered.group]?.[hovered.series] ? hovered : null
  /** The baseline name of a column, or nothing where it would be cut to a stump. */
  const fitted = (k: number) => {
    const c = cells[k][0]
    const name = k === opened ? `${columnName(k)} · ${t.showcaseKit.mosaicOpen}` : columnName(k)
    for (const size of [14, 12]) if (textWidth(name, size) <= c.w + 2) return { name, size }
    let cut = name
    while (cut.length > 1 && textWidth(`${cut}…`, 12) > c.w) cut = cut.slice(0, -1)
    return cut.length > 2 ? { name: `${cut}…`, size: 12 } : null
  }

  return (
    <>
      <svg
        className="size-full touch-pan-y"
        role="img"
        aria-label={`${t.showcase.measureTitle}: ${t.showcaseKit.mosaicKey}`}
        data-mosaic={shown.id}
        {...swipe}
        onClick={(e) => {
          if (e.target !== e.currentTarget) return
          setHovered(null)
          setOpened(-1)
        }}
      >
        <g className="pointer-events-none">
          {Array.from({ length: columns }, (_, k) =>
            series.map((s, i) => (
              <rect
                key={`${k}:${s}`}
                ref={(el) => {
                  rects.current[k] ??= []
                  rects.current[k][i] = el
                }}
                className={`${SERIES_FILL[i]} transition-opacity duration-150`}
                opacity={lit >= 0 && lit !== i ? DIM : 1}
              />
            ))
          )}
          {!small &&
            [0, 0.5, 1].map((v) => (
              <text key={v} x={area.x - 8} y={area.y + area.height * (1 - v) + (v === 1 ? 10 : v === 0 ? 0 : 4)} textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
                {formatPercent(v, { maximumFractionDigits: 0 })}
              </text>
            ))}
          <g ref={names}>
            {shown.buckets.map((b, k) => {
              const label = fitted(k)
              return (
                label && (
                  <text key={b.id} x={cells[k][0].x + cells[k][0].w / 2} y={area.y + area.height + 18} textAnchor="middle" className={`font-medium ${k === opened ? "fill-accent" : "fill-ink"} ${label.size === 14 ? "text-body" : "text-caption"}`}>
                    {label.name}
                  </text>
                )
              )
            })}
          </g>
        </g>
        <g opacity={0} className="cursor-pointer">
          {shown.buckets.map((b, k) =>
            series.map(
              (s, i) =>
                b.values[i] > 0 && (
                  <rect
                    key={`${b.id}:${s}`}
                    data-key={`${k}:${i}`}
                    x={cells[k][i].x}
                    y={cells[k][i].y}
                    width={cells[k][i].w}
                    height={cells[k][i].h}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setHovered({ group: k, series: i })
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === "mouse") setHovered(null)
                    }}
                    onClick={() => {
                      if (swiped.current) return
                      setHovered({ group: k, series: i })
                      setOpened((o) => (o === k ? -1 : k))
                    }}
                  />
                )
            )
          )}
        </g>
        {detail && (
          <Tooltip
            mark={{ key: "cell", product: detail.series, slot: detail.group, ...cells[detail.group][detail.series] }}
            bucket={shown.buckets[detail.group]}
            bucketTitle={`${bucketTitle(shown.view, shown.buckets[detail.group])} · ${t.showcaseKit.mosaicWidth.replace("{share}", formatPercent(total ? sum(groups[detail.group]) / total : 0, { maximumFractionDigits: 1 }))}`}
            series={series[detail.series]}
            plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
            exact
          />
        )}
      </svg>
      {/* The same cut for a screen reader: each column's total, then its series. */}
      <ul className="sr-only">
        {shown.buckets.map((b, k) => (
          <li key={b.id}>
            {columnName(k)} {measure.figure(sum(b.values))}: {b.values.map((v, i) => `${seriesName(series[i])} ${measure.figure(v)}`).join(", ")}
          </li>
        ))}
      </ul>
    </>
  )
}
