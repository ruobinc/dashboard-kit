import * as React from "react"

import { formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { sum } from "../data/model"
import { winsBetween, type Breakdown, type Versus } from "../data/versus"
import { displayValue, measure, stepLabel, weekdayLabel, weekdayLong } from "../format"
import type { LookMotion } from "../looks"
import { recipe } from "../recipe"
import { LIMITS, periodUnit } from "../recipe.types"
import { faceoffFrame, layoutFaceoff, moveMs, nearestDot, type FaceoffFrame, type FaceoffMove } from "./faceoffLayout"
import { fitText, textWidth, type Rect } from "./layout"
import { placeTooltip } from "./tooltipPlace"
import { useSwipe } from "./useSwipe"

// The face-off layout's chart: the left half's color, mirrored bars around a center spine,
// and a strip with one dot per day or month on its winner's side. React draws the texts and
// the hover areas; the moving shapes are written on refs, frame by frame (faceoffLayout.ts).
// Changing an opponent glides the same bars and lets the winner push the center line;
// changing the breakdown closes the bars and opens new ones.

type Shapes = { half: SVGRectElement | null; moving: SVGGElement | null; bars: (SVGRectElement | null)[][]; dots: (SVGCircleElement | null)[] }
const ROWS = LIMITS.faceoff.rows

export function FaceoffChart({
  versus,
  breakdown,
  sides,
  plot,
  motion,
  onStep,
  onTouch,
}: {
  versus: Versus
  breakdown: Breakdown
  /** The two things shown: left, right. */
  sides: [string, string]
  plot: Rect
  motion: LookMotion
  /** A sideways swipe: the next (1) or previous (−1) opponent. */
  onStep: (by: 1 | -1) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const [a, b] = sides
  const good = recipe.data.measure.good ?? "up"
  const reduced = useReducedMotion()
  const rowName = (row: string) => (breakdown.kind === "weekday" ? weekdayLabel(row) : displayValue(row))
  const wins = React.useMemo(() => winsBetween(versus, a, b, good), [versus, a, b, good])
  const won = [0, 1].map((side) => wins.filter((w) => w.winner === side).length)
  const ties = wins.length - won[0] - won[1]
  const small = plot.height < 300 || plot.width < 600
  const wonLabel = (periodUnit(recipe) === "month" ? t.showcaseKit.monthsWon : t.showcaseKit.daysWon) + (ties ? ` · ${t.showcaseKit.ties.replace("{count}", String(ties))}` : "")
  const wonWidth = Math.max(textWidth(wonLabel, 12) + 20, small ? 0 : 88)
  const layout = React.useMemo(() => {
    const none = breakdown.rows.map(() => 0)
    const names = breakdown.rows.map((row) => (breakdown.kind === "weekday" ? weekdayLabel(row) : displayValue(row)))
    return layoutFaceoff({ values: [breakdown.values.get(a) ?? none, breakdown.values.get(b) ?? none], names, wins, steps: versus.steps, plot, labelWidth: wonWidth })
  }, [versus, breakdown, a, b, wins, plot, wonWidth])
  /** A row name as the spine holds it; the details give it whole. */
  const spineName = (row: string) => fitText(rowName(row), layout.spine.width - 16, small ? 12 : 14) || `${[...rowName(row)].slice(0, 3).join("")}…`
  const totals = sides.map((id) => versus.things.find((x) => x.id === id)?.total ?? 0)
  const lead = totals[0] >= totals[1] === (good === "up") ? 0 : 1

  const shapes = React.useRef<Shapes>({ half: null, moving: null, bars: [[], []], dots: [] })
  const rowTexts = React.useRef<SVGGElement>(null)
  const drawn = React.useRef<FaceoffFrame | null>(null)
  const last = React.useRef<{ sides: string; breakdown: string } | null>(null)
  const [hovered, setHovered] = React.useState<{ kind: "row" | "dot"; index: number } | null>(null)
  const swipe = useSwipe(onStep, onTouch)

  React.useLayoutEffect(() => {
    const { center, dotSize } = layout
    const draw = (f: FaceoffFrame) => {
      drawn.current = f
      const s = shapes.current
      s.half?.setAttribute("width", String(Math.max(0, center + f.shift)))
      s.moving?.setAttribute("transform", `translate(${f.shift} 0)`)
      for (const side of [0, 1])
        for (let i = 0; i < ROWS; i++) {
          const el = s.bars[side][i]
          const bar = f.bars[side][i]
          if (!el) continue
          el.setAttribute("x", String(bar?.x ?? center))
          el.setAttribute("y", String(bar?.y ?? 0))
          el.setAttribute("width", String(bar?.w ?? 0))
          el.setAttribute("height", String(bar?.h ?? 0))
        }
      s.dots.forEach((el, i) => {
        const d = f.dots[i]
        if (!el || !d) return
        el.setAttribute("cx", String(d.x))
        el.setAttribute("cy", String(d.y))
        el.setAttribute("r", String(dotSize / 2))
        el.setAttribute("opacity", String(d.o))
        // A dot takes the color of the half it is over, so it changes as it crosses the line.
        el.setAttribute("class", d.x < center ? "fill-bar-a" : "fill-bar-b")
      })
    }
    const now = { sides: sides.join("\n"), breakdown: breakdown.id }
    const move: FaceoffMove = !last.current ? "enter" : last.current.breakdown !== now.breakdown ? "rows" : last.current.sides !== now.sides ? "swap" : "fit"
    last.current = now
    const from = drawn.current ?? layout
    if (reduced) {
      rowTexts.current?.setAttribute("opacity", "1")
      draw(layout)
      return
    }
    const total = moveMs(move, motion)
    let handle = 0
    let start: number | null = null
    const tick = (time: number) => {
      start ??= time
      const elapsed = time - start
      draw(faceoffFrame(from, layout, move, elapsed, motion, lead))
      // New row names come in with the new bars; an opponent's change keeps them.
      const p = elapsed / total
      rowTexts.current?.setAttribute("opacity", String(move === "rows" ? Math.min(1, Math.max(0, p * 2.5 - 0.8)) : move === "enter" ? Math.min(1, p * 2) : 1))
      if (elapsed < total) handle = requestAnimationFrame(tick)
    }
    tick(performance.now())
    return () => cancelAnimationFrame(handle)
    // `sides` is compared through `now`; `lead` belongs to the layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, breakdown, a, b, motion, reduced])

  // Details belong to what was shown when they opened.
  const shownKey = `${a}\n${b}\n${breakdown.id}`
  const [detailKey, setDetailKey] = React.useState(shownKey)
  if (detailKey !== shownKey) {
    setDetailKey(shownKey)
    setHovered(null)
  }

  const names = sides.map(displayValue)
  const cells = (id: string) => breakdown.values.get(id) ?? []

  let detail: { mark: { x: number; y: number; w: number; h: number }; title: string; values: [number, number]; shares: boolean } | null = null
  if (hovered?.kind === "row" && breakdown.rows[hovered.index] !== undefined) {
    const i = hovered.index
    const [l, r] = [layout.bars[0][i], layout.bars[1][i]]
    const row = breakdown.rows[i]
    detail = { mark: { x: l.x, y: l.y, w: r.x + r.w - l.x, h: l.h }, title: breakdown.kind === "weekday" ? weekdayLong(Number(row)) : rowName(row), values: [cells(a)[i] ?? 0, cells(b)[i] ?? 0], shares: true }
  } else if (hovered?.kind === "dot") {
    const d = layout.dots[hovered.index]
    const win = wins.find((w) => w.step === versus.steps[hovered.index])
    if (d && win) detail = { mark: { x: d.x - layout.gap / 2, y: d.y - layout.gap / 2, w: layout.gap, h: layout.gap }, title: t.showcaseKit.stepOf.replace("{step}", stepLabel(win.step)).replace("{n}", String(hovered.index + 1)).replace("{count}", String(versus.steps.length)), values: win.values, shares: false }
  }

  const stripReach = Math.max(13, (layout.lines * layout.gap) / 2 + 4)
  const nearestStep = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.closest("svg")!.getBoundingClientRect()
    const index = nearestDot(layout.dots, e.clientX - box.left, e.clientY - box.top)
    return index === null ? null : { kind: "dot" as const, index }
  }
  const point = (kind: "row" | "dot", index: number) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setHovered({ kind, index })
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setHovered(null)
    },
    onClick: () => setHovered({ kind, index }),
  })

  return (
    <>
      <svg
        className="size-full touch-pan-y"
        role="img"
        aria-label={`${names[0]} ${t.showcaseKit.versus} ${names[1]}`}
        data-faceoff={breakdown.id}
        {...swipe}
        onClick={(e) => {
          if (e.target === e.currentTarget) setHovered(null)
        }}
      >
        <rect ref={(el) => void (shapes.current.half = el)} x={0} y={0} height="100%" className="pointer-events-none fill-side-a" />
        <g ref={(el) => void (shapes.current.moving = el)} className="pointer-events-none">
          {[0, 1].map((side) =>
            Array.from({ length: ROWS }, (_, i) => (
              <rect
                key={`${side}:${i}`}
                ref={(el) => void (shapes.current.bars[side][i] = el)}
                rx={small ? 3 : 5}
                className={`${side === 0 ? "fill-bar-a" : "fill-bar-b"} transition-opacity duration-150`}
                opacity={hovered?.kind === "row" && hovered.index !== i ? 0.45 : 1}
              />
            ))
          )}
          {versus.steps.map((s, i) => (
            <circle key={s} ref={(el) => void (shapes.current.dots[i] = el)} />
          ))}
          <rect x={layout.spine.x} y={layout.spine.y} width={layout.spine.width} height={layout.spine.height} rx={Math.min(28, layout.spine.width / 3)} className="fill-stage stroke-panel-border" />
          <rect x={layout.center - wonWidth / 2} y={layout.strip.y - 11} width={wonWidth} height={22} rx={11} className="fill-stage stroke-panel-border" />
          <text x={layout.center} y={layout.strip.y + 4} textAnchor="middle" className="fill-ink-muted text-caption">
            {wonLabel}
          </text>
          <g ref={rowTexts}>
            {breakdown.rows.map((row, i) => (
              <text key={row} x={layout.center} y={layout.rows[i].y + layout.rows[i].height / 2 + 5} textAnchor="middle" className={`fill-ink font-medium ${small ? "text-caption" : "text-body"}`}>
                {spineName(row)}
              </text>
            ))}
            {layout.ticks.map((tick) => (
              <text key={`${tick.side}:${tick.value}`} x={tick.x} y={tick.y} textAnchor="middle" className={`${tick.side === 0 ? "fill-on-side-a/75" : "fill-ink-muted"} text-caption tabular-nums`}>
                {measure.axis(tick.value, layout.ticks[layout.ticks.length - 1].value)}
              </text>
            ))}
          </g>
        </g>
        {([0, 1] as const).map((side) => (
          <text
            key={side}
            x={side === 0 ? layout.strip.left : layout.strip.right}
            y={layout.strip.y + (small ? 7 : 12)}
            textAnchor={side === 0 ? "start" : "end"}
            className={`pointer-events-none look-figure tabular-nums ${small ? "text-heading" : "text-figure"} ${side === 0 ? "fill-on-side-a" : "fill-ink"}`}
          >
            {won[side]}
          </text>
        ))}
        <g opacity={0} className="cursor-pointer">
          {layout.rows.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.width} height={r.height} data-row={i} {...point("row", i)} />
          ))}
          {/* The dot nearest to the finger: dots may be 8 px apart. */}
          <rect
            x={plot.x}
            y={layout.strip.y - stripReach}
            width={plot.width}
            height={2 * stripReach}
            data-strip=""
            onPointerMove={(e) => {
              if (e.pointerType === "mouse") setHovered(nearestStep(e))
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setHovered(null)
            }}
            onClick={(e) => setHovered(nearestStep(e))}
          />
        </g>
        {detail && <Details {...detail} names={names} totals={totals} plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }} />}
      </svg>
      {/* The same comparison for a screen reader. */}
      <ul className="sr-only">
        {breakdown.rows.map((row, i) => (
          <li key={row}>
            {rowName(row)}: {names[0]} {measure.short(cells(a)[i] ?? 0)}, {names[1]} {measure.short(cells(b)[i] ?? 0)}
          </li>
        ))}
        <li>
          {wonLabel}: {names[0]} {won[0]}, {names[1]} {won[1]}
        </li>
      </ul>
    </>
  )
}

const PAD = 12
const LINE = 20

/** The hover details of a row or a day: both sides, each with its share of its own total, and the difference. */
function Details({ mark, title, values, shares, names, totals, plot }: { mark: { x: number; y: number; w: number; h: number }; title: string; values: [number, number]; shares: boolean; names: string[]; totals: number[]; plot: Rect }) {
  const share = (side: 0 | 1) => (shares && sum(totals) > 0 ? ` · ${formatPercent(totals[side] ? values[side] / totals[side] : 0, { maximumFractionDigits: 1 })}` : "")
  const lines = ([0, 1] as const).map((side) => ({ name: names[side], text: `${measure.full(values[side])}${share(side)}` }))
  const difference = t.showcaseKit.difference.replace("{value}", measure.full(Math.abs(values[0] - values[1])))
  const nameWidth = Math.max(...lines.map((l) => textWidth(l.name, 14)))
  const width = Math.ceil(Math.max(textWidth(title, 12), 16 + nameWidth + 16 + Math.max(...lines.map((l) => textWidth(l.text, 14))), textWidth(difference, 12)) + 2 * PAD + 8)
  const height = 2 * PAD + 4 * LINE - 4
  const { x, y } = placeTooltip(mark, { width, height }, plot)
  return (
    <g pointerEvents="none" role="presentation">
      <rect x={x} y={y} width={width} height={height} rx={8} className="fill-panel stroke-panel-border" />
      <text x={x + PAD} y={y + PAD + 12} className="fill-ink-muted text-caption">
        {title}
      </text>
      {lines.map((l, i) => (
        <g key={i}>
          <rect x={x + PAD} y={y + PAD + LINE * (i + 1) + 5} width={10} height={10} rx={2} className={i === 0 ? "fill-side-a stroke-bar-a" : "fill-bar-b stroke-bar-b"} strokeWidth={i === 0 ? 2 : 1} />
          <text x={x + PAD + 18} y={y + PAD + LINE * (i + 1) + 15} className="fill-ink text-body">
            {l.name}
          </text>
          <text x={x + width - PAD} y={y + PAD + LINE * (i + 1) + 15} textAnchor="end" className="fill-ink text-body font-medium tabular-nums">
            {l.text}
          </text>
        </g>
      ))}
      <text x={x + PAD} y={y + PAD + LINE * 3 + 14} className="fill-ink-muted text-caption tabular-nums">
        {difference}
      </text>
    </g>
  )
}
