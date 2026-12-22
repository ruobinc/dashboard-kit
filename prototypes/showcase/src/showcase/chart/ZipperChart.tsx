import * as React from "react"

import { t } from "@/i18n"

import { sum } from "../data/model"
import { leadChanges, type ZipperPair } from "../data/zipper"
import { displayValue, measure, stepLabel } from "../format"
import { ZIPPER_MOTION } from "../looks"
import type { Saying } from "../state"
import { Overlay } from "../stage/Overlay"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp } from "./spring"
import { useCanvas, type Point } from "./useCanvas"
import { usePress } from "./usePress"
import { roundUnder, ZipperEngine, zipperFrame } from "./zipperEngine"

// The zipper layout's chart. Pull the slider along the period: the zipper opens as wide as the two
// running totals have drifted apart, in the color of the one that has more so far. It closes where
// the lead changes hands. The width is told by a ruler of a round amount.

export function ZipperChart({
  pair,
  unit,
  steps,
  acts,
  playing,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  pair: ZipperPair
  unit: "day" | "month"
  steps: string[]
  /** Counts the presses of the scene bar's own button: opens all, or closes. */
  acts: number
  playing: boolean
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const small = plot.height < 330 || plot.width < 600
  const names = React.useMemo(() => pair.names.map(displayValue), [pair])
  const size = small ? 12 : 14
  const side = Math.min(plot.width * (small ? 0.2 : 0.16), Math.max(...names.map((n) => textWidth(n, size) * 1.08)))
  const frame = React.useMemo(() => zipperFrame(plot, small, side + (small ? 22 : 40), small ? 72 : 120), [plot, small, side])
  const x = (place: number, end: number) => frame.x0 + (place / end) * (frame.x1 - frame.x0)

  const [open, setOpen] = React.useState(0)
  const [touched, setTouched] = React.useState(false)
  const [hot, setHot] = React.useState<number | null>(null)

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: ZipperEngine, css: CSSStyleDeclaration) => {
      const { center: c, half, tape, slider: q } = frame
      const X = (place: number) => frame.x0 + (place / e.end) * (frame.x1 - frame.x0)
      const colors = [css.getPropertyValue("--series-1"), css.getPropertyValue("--series-2")]
      const muted = css.getPropertyValue("--ink-muted")
      const parts = Math.max(120, Math.round((frame.x1 - frame.x0) / 4))
      const places = Array.from({ length: parts + 1 }, (_, i) => (i / parts) * e.end)
      const at = places.map((p) => ({ x: X(p), y: e.opening(p) * half, lead: e.gapAt(p) >= 0 ? 0 : 1, p }))
      // The opening, one shape per stretch with the same leader.
      let from = 0
      for (let i = 1; i <= at.length; i++) {
        if (i < at.length && at[i].lead === at[from].lead) continue
        const run = at.slice(from, Math.min(at.length, i + 1))
        g.fillStyle = colors[at[from].lead]
        g.beginPath()
        run.forEach((o, k) => (k ? g.lineTo(o.x, c - o.y) : g.moveTo(o.x, c - o.y)))
        ;[...run].reverse().forEach((o) => g.lineTo(o.x, c + o.y))
        g.fill()
        from = i
      }
      if (hot !== null && hot <= e.slider.at) {
        const y = e.opening(hot) * half
        g.strokeStyle = css.getPropertyValue("--stage")
        g.lineWidth = 2
        g.beginPath()
        g.moveTo(X(hot), c - y)
        g.lineTo(X(hot), c + y)
        g.stroke()
      }
      // The two tapes, each with the edge of its own color, and their teeth.
      ;[-1, 1].forEach((way, k) => {
        g.beginPath()
        at.forEach((o, i) => (i ? g.lineTo(o.x, c + way * (o.y + 1)) : g.moveTo(o.x, c + way * (o.y + 1))))
        ;[...at].reverse().forEach((o) => g.lineTo(o.x, c + way * (o.y + 1 + tape)))
        g.closePath()
        g.fillStyle = css.getPropertyValue("--stage")
        g.fill()
        g.globalAlpha = 0.3
        g.fillStyle = colors[k]
        g.fill()
        g.globalAlpha = 1
        g.strokeStyle = colors[k]
        g.lineWidth = small ? 3 : 5
        g.beginPath()
        at.forEach((o, i) => (i ? g.lineTo(o.x, c + way * (o.y + 1 + tape)) : g.moveTo(o.x, c + way * (o.y + 1 + tape))))
        g.stroke()
        const teeth = Math.round((frame.x1 - frame.x0) / (small ? 7 : 11))
        const r = small ? 2.4 : 3.8
        g.fillStyle = muted
        for (let i = 0; i < teeth; i++) {
          const p = ((i + (k ? 0.5 : 0)) / teeth) * e.end
          const y = c + way * e.opening(p) * half
          g.beginPath()
          g.roundRect(X(p) - r, y + (way < 0 ? -r * 1.7 : -r * 0.3), 2 * r, 2 * r, r * 0.35)
          g.fill()
        }
      })
      // The slider and its tab: the one thing to grab.
      const sx = X(e.slider.at)
      g.fillStyle = css.getPropertyValue("--ink")
      g.beginPath()
      g.roundRect(sx - q * 0.9, c - q, q * 1.8, q * 2, q * 0.45)
      g.fill()
      g.save()
      g.translate(sx + q * 0.4, c)
      g.rotate(clamp(e.tab.at, -1.2, 1.2))
      g.fillStyle = css.getPropertyValue("--accent")
      g.strokeStyle = css.getPropertyValue("--stage")
      g.lineWidth = 2
      g.beginPath()
      g.roundRect(0, -q * 0.45, q * 2.6, q * 0.9, q * 0.45)
      g.fill()
      g.stroke()
      g.fillStyle = css.getPropertyValue("--on-accent")
      g.beginPath()
      g.arc(q * 2.1, 0, q * 0.2, 0, 2 * Math.PI)
      g.fill()
      g.restore()
      if (!touched) {
        g.font = `600 ${small ? 13 : 15}px ${css.fontFamily}`
        g.fillStyle = css.getPropertyValue("--ink")
        // Beside the slider, on the side to pull to, clear of the tapes.
        const shut = e.slider.at < e.end * 0.6
        const text = shut ? `${t.showcaseKit.zipperPull} →` : `← ${t.showcaseKit.zipperPullBack}`
        const ends = shut ? [sx + q * 1.2, sx + q * 1.2 + g.measureText(text).width] : [sx - q * 1.2 - g.measureText(text).width, sx - q * 1.2]
        const under = at.filter((o) => o.x >= ends[0] - 8 && o.x <= ends[1] + 8).map((o) => o.y)
        g.textAlign = "left"
        g.fillText(text, ends[0], c - Math.max(0, ...under) - tape - (small ? 14 : 24))
        g.textAlign = "center"
      }
    },
    [frame, small, hot, touched]
  )
  const { canvasRef, engine, change, go } = useCanvas<ZipperEngine>({ paint })

  // A new pair starts closed and opens by itself to the end, so what then stands there is the whole period.
  const played = React.useRef(playing)
  React.useLayoutEffect(() => {
    played.current = playing
  })
  React.useLayoutEffect(() => {
    change((e) => {
      if (e?.gap === pair.gap) return e
      const next = new ZipperEngine(pair.gap)
      next.onOpen = setOpen
      next.send(next.end, (played.current ? ZIPPER_MOTION.play : ZIPPER_MOTION.open) / 1000)
      setOpen(next.open)
      setHot(null)
      return next
    })
  }, [change, pair, frame])

  const sent = React.useRef(acts)
  React.useEffect(() => {
    if (sent.current === acts || !engine.current) return
    sent.current = acts
    engine.current.send(engine.current.open === engine.current.count ? 0 : engine.current.end)
    setOpen(engine.current.open)
    setTouched(true)
    go()
  }, [acts, engine, go])

  // What it says now.
  const count = steps.length
  React.useEffect(() => {
    const { gap } = pair
    const k = t.showcaseKit
    if (open === 0) return onSay({ lead: `${names[0]} × ${names[1]}`, value: k.zipperClosed, note: k.zipperKey.replace("{step}", stepLabel(steps[0])) })
    const turns = leadChanges(gap, open)
    const lead = names[gap[open] >= 0 ? 0 : 1]
    onSay({
      lead: (gap[open] === 0 ? k.zipperEven : k.zipperLead).replace("{step}", stepLabel(steps[open - 1])).replace("{name}", lead),
      value: measure.full(Math.abs(gap[open])),
      note: turns.length
        ? (turns.length === 1 ? k.zipperTurn : k.zipperTurns).replace("{count}", String(turns.length)).replace("{step}", stepLabel(steps[turns.at(-1)! - 1]))
        : open === count
          ? k.zipperNever
          : k.zipperKey.replace("{step}", stepLabel(steps[0])),
    })
  }, [open, pair, names, steps, count, onSay])

  const placeOf = (e: ZipperEngine, px: number) => ((px - frame.x0) / (frame.x1 - frame.x0)) * e.end
  const grabbed = React.useRef(0)
  const stepAt = (p: Point | null) => {
    const e = engine.current
    if (!p || !e || Math.abs(p.y - frame.center) > frame.half + frame.tape + 12) return null
    const step = Math.round(placeOf(e, p.x))
    return step >= 1 && step <= e.open ? step : null
  }
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      if (!e) return false
      const sx = x(e.slider.at, e.end)
      grabbed.current = sx - p.x
      return p.x > sx - 40 && p.x < sx + frame.slider * 4 && Math.abs(p.y - frame.center) < Math.max(44, frame.slider * 3)
    },
    onDrag: (p) => {
      const e = engine.current!
      e.hold(placeOf(e, p.x + grabbed.current))
      setTouched(true)
      setHot(null)
      setOpen(e.open)
      go()
    },
    onDrop: () => {
      engine.current?.release()
      go()
    },
    onTap: (p) => {
      const step = stepAt(p)
      if (step !== null || !engine.current) return setHot(step)
      // A press on the closed part sends the slider there.
      const to = Math.round(placeOf(engine.current, p.x))
      if (Math.abs(p.y - frame.center) > frame.half || to < 1 || to > count + 1 || Math.abs(to - engine.current.slider.at) < 1.5) return
      engine.current.sendOpen(Math.min(to, count))
      setOpen(engine.current.open)
      setTouched(true)
      go()
    },
    onHover: (p) => setHot(stepAt(p)),
    onStep,
    onTouch,
  })

  const end = count * 1.057
  const most = Math.max(...pair.gap.map(Math.abs))
  const ruler = roundUnder(most)
  const rulerHalf = (ruler / Math.max(1e-9, most)) * frame.half
  const rulerX = frame.x1 + (small ? 46 : 78)
  const every = Math.max(1, unit === "day" ? 7 * Math.ceil(count / (small ? 28 : 42)) : Math.ceil(count / (small ? 4 : 6)))
  const before = (k: number, upTo: number) => sum(pair.values[k].slice(0, upTo))
  const detail =
    hot !== null
      ? {
          title: stepLabel(steps[hot - 1]),
          rows: [
            ...names.map((n, k) => ({ label: t.showcaseKit.zipperRunning.replace("{name}", n), value: measure.full(before(k, hot)) })),
            { label: t.showcaseKit.zipperGap, value: measure.full(Math.abs(pair.gap[hot])) },
            ...names.map((n, k) => ({ label: (unit === "month" ? t.showcaseKit.zipperMonth : t.showcaseKit.zipperDay).replace("{name}", n), value: measure.full(pair.values[k][hot - 1]) })),
          ],
          box: { x: x(hot, end) - 6, y: frame.center - (Math.abs(pair.gap[hot]) / Math.max(1e-9, most)) * frame.half - frame.tape, width: 12, height: 2 * ((Math.abs(pair.gap[hot]) / Math.max(1e-9, most)) * frame.half + frame.tape) },
        }
      : null

  const svg = (
    <svg className="size-full">
      {names.map((n, k) => (
        <text key={k} x={frame.x0 - (small ? 8 : 14)} y={frame.center + (k ? 1 : -1) * (frame.tape * 0.6 + size * 0.4) + size * 0.35} textAnchor="end" className={`fill-ink font-semibold select-none ${small ? "text-caption" : "text-body"}`}>
          {fitText(n, side, size) || `${[...n].slice(0, 4).join("")}…`}
        </text>
      ))}
      {steps.map((s, i) =>
        i % every === 0 || i === count - 1 ? (
          (i === count - 1 || count - 1 - i >= every * 0.6) && (
            <text key={s} x={x(i + 1, end)} y={Math.min(plot.y + plot.height - 8, frame.center + frame.half + frame.tape + 30)} textAnchor="middle" className="fill-ink-muted text-caption select-none">
              {stepLabel(s)}
            </text>
          )
        ) : null
      )}
      {/* The ruler: how much an opening of this width is. */}
      {ruler > 0 && (
        <g className="stroke-ink-muted" strokeWidth={1.5}>
          <line x1={rulerX} x2={rulerX} y1={frame.center - rulerHalf} y2={frame.center + rulerHalf} />
          <line x1={rulerX - 5} x2={rulerX + 5} y1={frame.center - rulerHalf} y2={frame.center - rulerHalf} />
          <line x1={rulerX - 5} x2={rulerX + 5} y1={frame.center + rulerHalf} y2={frame.center + rulerHalf} />
          <text x={small ? plot.x + plot.width - 4 : rulerX} y={frame.center - rulerHalf - 22} textAnchor={small ? "end" : "middle"} stroke="none" className="fill-ink-muted text-caption select-none">
            {t.showcaseKit.zipperGap}
          </text>
          <text x={small ? plot.x + plot.width - 4 : rulerX} y={frame.center - rulerHalf - 8} textAnchor={small ? "end" : "middle"} stroke="none" className="fill-ink-muted text-caption tabular-nums select-none">
            {measure.short(ruler)}
          </text>
        </g>
      )}
      {detail && <RowsTooltip {...detail} plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }} />}
    </svg>
  )

  return (
    <Overlay over={svg}>
      <canvas
        ref={canvasRef}
        className="block size-full cursor-grab touch-none outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
        data-zipper={pair.id}
        role="slider"
        tabIndex={0}
        aria-label={`${names[0]} × ${names[1]}: ${t.showcaseKit.zipperPull}`}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={open}
        aria-valuetext={open === 0 ? t.showcaseKit.zipperClosed : `${stepLabel(steps[open - 1])}: ${names[pair.gap[open] >= 0 ? 0 : 1]} +${measure.full(Math.abs(pair.gap[open]))}`}
        onKeyDown={(ev) => {
          const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -count, End: count }[ev.key]
          if (by === undefined || !engine.current) return
          ev.preventDefault()
          ev.stopPropagation()
          onTouch()
          setTouched(true)
          engine.current.sendOpen(clamp(open + by, 0, count))
          setOpen(engine.current.open)
          go()
        }}
        {...handlers}
      />
    </Overlay>
  )
}
