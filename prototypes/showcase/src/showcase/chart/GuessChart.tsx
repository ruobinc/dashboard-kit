import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { samePace, scoreOf, type Guess, type GuessScene } from "../data/guess"
import { sum } from "../data/model"
import { dayLabel, measure, monthLabel, stepLabel } from "../format"
import { GUESS_MOTION, type LookMotion } from "../looks"
import { recipe } from "../recipe"
import type { GuessAnswer } from "../state"
import { niceStep, textWidth, type Rect } from "./layout"
import { EASES } from "./morph"
import { RowsTooltip } from "./RowsTooltip"
import { drawOn, emptyStroke, filled, FINE, reachesEnd, stepValues, strokeOf, type Stroke } from "./stroke"

// The guess layout's chart: the first part of the period as a line, an empty frame for the rest. The viewer
// draws the rest in one go; then the real line runs over the drawing and a bar at every step shows the gap,
// in the color of good or bad news. While playing, the kit draws "the same pace as before" instead.
// Reduced motion shows every end state at once.

/** A press that moves further than this, in px, draws; less is a tap. */
const TAP = 5
/** Room above the highest known value: the guess may rise, and the frame says nothing about the answer. */
const HEADROOM = 1.35

type Point = { x: number; y: number }

/** Numbers that glide to `target`; the values rise from the floor at first, `top` (the last one) stands. */
function useGlide(target: number[], motion: LookMotion, reduced: boolean) {
  const [now, setNow] = React.useState(() => target.map((v, i) => (i === target.length - 1 || reduced ? v : 0)))
  const latest = React.useRef(now)
  React.useEffect(() => {
    const from = latest.current
    const start = performance.now()
    let id = requestAnimationFrame(function tick(at) {
      const k = reduced ? 1 : Math.max(0, Math.min(1, (at - start) / motion.ms))
      const e = k === 1 ? 1 : EASES[motion.ease](k)
      latest.current = target.map((v, i) => from[i] + (v - from[i]) * e)
      setNow(latest.current)
      if (k < 1) id = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(id)
  }, [target, motion, reduced])
  return now
}

const path = (points: Point[]) => points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("")

export function GuessChart({
  guess,
  scene,
  answer,
  playing,
  plot,
  motion,
  onAnswer,
  onOpen,
  onRun,
  onTouch,
}: {
  guess: Guess
  scene: GuessScene
  /** The finished guess of this scene; null while there is none. */
  answer: GuessAnswer | null
  playing: boolean
  plot: Rect
  motion: LookMotion
  onAnswer: (answer: GuessAnswer | null) => void
  /** The real line has run to the end, in the scene of this id. */
  onOpen: (id: string) => void
  /** The real line starts to run, also over a guess that was answered before. */
  onRun: (id: string) => void
  onTouch: () => void
}) {
  const { unit, steps, known } = guess
  const reduced = useReducedMotion()
  const hidden = steps.length - known
  const actual = scene.values.slice(known)
  const start = scene.values[known - 1]
  const pace = React.useMemo(() => samePace(scene.values, known, unit), [scene, known, unit])

  // What is drawn so far, the place of the keyboard and the details belong to one scene.
  const [draft, setDraft] = React.useState<{ id: string; stroke: Stroke } | null>(null)
  const [hot, setHot] = React.useState<{ id: string; step: number } | null>(null)
  const [cursor, setCursor] = React.useState(0)
  const stroke = draft?.id === scene.id ? draft.stroke : null
  /** How far the kit's own line is drawn while playing. */
  const [kit, setKit] = React.useState<{ id: string; share: number } | null>(null)
  /** How far the real line has run. An answered scene stands complete when it comes back; playing runs it again. */
  const [run, setRun] = React.useState({ id: scene.id, answer, share: answer && !playing ? 1 : 0 })
  if (run.id !== scene.id || run.answer !== answer) setRun({ id: scene.id, answer, share: answer && run.id !== scene.id && !playing ? 1 : 0 })
  const share = answer && run.answer === answer ? run.share : 0
  const open = share === 1

  const done = React.useRef({ onAnswer, onOpen, onRun })
  React.useLayoutEffect(() => {
    done.current = { onAnswer, onOpen, onRun }
  })
  const answered = answer !== null
  React.useEffect(() => {
    if (!playing || answered) return
    const from = performance.now()
    let id = requestAnimationFrame(function tick(at) {
      const k = (at - from - GUESS_MOTION.wait) / GUESS_MOTION.draw
      if (k >= 1 || reduced) return done.current.onAnswer({ line: filled(strokeOf(start, pace)), by: "kit" })
      setKit({ id: scene.id, share: Math.max(0, k) })
      id = requestAnimationFrame(tick)
    })
    return () => {
      cancelAnimationFrame(id)
      setKit(null)
    }
  }, [playing, answered, scene.id, start, pace, reduced])
  // Before the first frame, so the headline never shows the total ahead of the line.
  React.useLayoutEffect(() => {
    if (!run.answer) return
    if (run.share === 1) return done.current.onOpen(run.id)
    done.current.onRun(run.id)
    const from = performance.now()
    let id = requestAnimationFrame(function tick(at) {
      const k = reduced ? 1 : Math.max(0, Math.min(1, (at - from) / GUESS_MOTION.reveal))
      setRun((r) => ({ ...r, share: k }))
      if (k < 1) id = requestAnimationFrame(tick)
      else done.current.onOpen(run.id)
    })
    return () => cancelAnimationFrame(id)
    // Only a new answer or scene starts the line; its own progress must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.answer, run.id, reduced])

  // Scale: from the known part alone; it makes room when the real line or the guess goes higher.
  const target = React.useMemo(() => {
    const seen = Math.max(...scene.values.slice(0, known)) * HEADROOM
    const all = answer ? Math.max(seen, Math.max(...scene.values, ...answer.line) * 1.05) : seen
    return [...scene.values.slice(0, known), all]
  }, [scene, known, answer])
  const now = useGlide(target, motion, reduced)
  const top = now[known]

  // Geometry ----------------------------------------------------------------------
  const wide = plot.width >= 700
  const low = plot.height < 300
  const lines = wide ? 1 : 3
  // On a phone held sideways the words stand in one row: the frame needs the height.
  const inRow = low && wide
  const band = inRow ? 32 : 30 + lines * 20 + (low ? 0 : 14)
  const tick = niceStep(target[known], low ? 2 : 4)
  const ticks = Array.from({ length: Math.floor(target[known] / tick) + 1 }, (_, i) => i * tick)
  const axis = Math.ceil(Math.max(...ticks.map((v) => textWidth(measure.axis(v, ticks.at(-1)), 12)))) + 14
  const side = wide ? 24 : 12
  // An upright phone: no taller than wide, else every wave looks like a cliff.
  const height = Math.min(plot.height - band - 28, plot.width * 1.15)
  const area = { x: plot.x + side + axis, y: plot.y + band + (plot.height - band - 28 - height) / 2, width: plot.width - 2 * side - axis, height }
  const bottom = area.y + area.height
  const gap = area.width / steps.length
  const x = (i: number) => area.x + (i + 0.5) * gap
  const y = (v: number) => bottom - (Math.max(0, v) / top) * area.height
  const frame = { x: x(known - 1), y: area.y, width: area.x + area.width - x(known - 1), height: area.height }
  const valueAt = (p: Point) => Math.max(0, Math.min(top, ((bottom - p.y) / area.height) * top))
  const pen = (p: Point) => ({ step: (p.x - frame.x) / gap, value: valueAt(p) })

  // The lines ------------------------------------------------------------------------
  const seen = now.slice(0, known).map((v, i) => ({ x: x(i), y: y(v) }))
  const at = known - 1 + share * hidden
  const whole = Math.floor(at)
  const valueOf = (i: number) => scene.values[i]
  const tip = { x: x(at), y: y(whole < steps.length - 1 ? valueOf(whole) + (valueOf(whole + 1) - valueOf(whole)) * (at - whole) : valueOf(whole)) }
  const real = share > 0 ? [...seen, ...Array.from({ length: whole - known + 1 }, (_, i) => ({ x: x(known + i), y: y(scene.values[known + i]) })), tip] : seen
  const drawn: Stroke | null = answer ? answer.line : (stroke ?? (kit?.id === scene.id ? strokeOf(start, pace, kit.share) : null))
  const until = drawn ? drawn.reduce<number>((last, v, i) => (v === null ? last : i), 0) : 0
  const line = drawn && until > 0 ? filled(drawn.slice(0, until + 1)).map((v, i) => ({ x: frame.x + (i / FINE) * gap, y: y(v) })) : null
  const guessed = answer ? stepValues(answer.line) : null

  // The words ------------------------------------------------------------------------
  const label = (i: number) => (unit === "month" ? monthLabel(steps[i], true) : dayLabel(steps[i]))
  const percent = (v: number) => formatPercent(v, { maximumFractionDigits: 0 })
  const score = guessed && open ? scoreOf(guessed, actual) : null
  const verdict = !score
    ? null
    : answer?.by === "kit"
      ? t.showcaseKit.guessChange.replace("{change}", formatDelta(score.actual / Math.max(score.guessed, 1e-9) - 1, { minimumFractionDigits: 1 }).text)
      : t.showcaseKit[score.error < 0.1 ? "guessGreat" : score.error < 0.2 ? "guessGood" : "guessFar"]
  const total = (v: number) => measure.figure(v, Math.max(score?.guessed ?? 0, score?.actual ?? 0))
  const details = score
    ? [
        ...(answer?.by === "kit" ? [] : [t.showcaseKit.guessError.replace("{value}", percent(score.error)).replace("{pace}", percent(scoreOf(pace, actual).error))]),
        t.showcaseKit.guessTotals.replace("{guess}", total(score.guessed)).replace("{actual}", total(score.actual)),
        t.showcaseKit.guessWorst.replace("{step}", label(known + score.worst)),
      ]
    : []
  // One row takes as many of them as fit, the most telling first.
  const room = plot.width - 2 * side - (inRow && verdict ? textWidth(verdict, 20) * 1.1 + 24 : 0)
  const oneRow = details.map((_, i) => details.slice(0, details.length - i).join(" · ")).find((s) => textWidth(s, 14) * 1.06 <= room)
  const rows = wide ? (oneRow ? [oneRow] : []) : details
  const unfinished = stroke && until > 0 && !answer

  // The hand --------------------------------------------------------------------------
  const press = React.useRef<(Point & { draws: boolean; moved: boolean; last: Point; stroke: Stroke }) | null>(null)
  const point = (ev: React.PointerEvent): Point => {
    const box = ev.currentTarget.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }
  /** Details of the step under the pointer: any known one, a hidden one once the line has run. */
  const show = (p: Point | null) => {
    const step = p ? Math.floor((p.x - area.x) / gap) : -1
    const inside = p && step >= 0 && step < (open ? steps.length : known) && p.y >= area.y - 10 && p.y <= bottom + 10
    setHot((h) => (!inside ? null : h?.id === scene.id && h.step === step ? h : { id: scene.id, step }))
  }
  const handlers = {
    onPointerDown: (ev: React.PointerEvent) => {
      onTouch()
      const p = point(ev)
      press.current = { ...p, draws: p.x >= frame.x - 14, moved: false, last: p, stroke: stroke ?? emptyStroke(hidden, start) }
      ev.currentTarget.setPointerCapture(ev.pointerId)
      setHot(null)
    },
    onPointerMove: (ev: React.PointerEvent) => {
      const p = point(ev)
      const d = press.current
      if (!d) {
        if (ev.pointerType === "mouse") show(p)
        return
      }
      if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) <= TAP) return
      d.moved = true
      if (!d.draws) return
      if (answer) onAnswer(null)
      d.stroke = drawOn(d.stroke, pen(d.last), pen(p))
      d.last = p
      setDraft({ id: scene.id, stroke: d.stroke })
    },
    onPointerUp: (ev: React.PointerEvent) => {
      const p = point(ev)
      const d = press.current
      press.current = null
      if (!d) return
      if (!d.moved) show(p)
      else if (d.draws) {
        if (!reachesEnd(d.stroke)) return
        setDraft(null)
        onAnswer({ line: filled(d.stroke), by: "viewer" })
      }
    },
    onPointerCancel: () => {
      press.current = null
    },
    onPointerLeave: (ev: React.PointerEvent) => {
      if (ev.pointerType === "mouse" && !press.current) setHot(null)
    },
  }
  const byKeys = guessed ?? (stroke ? stepValues(filled(stroke)) : pace)
  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      const next = Math.max(0, Math.min(hidden - 1, cursor + (ev.key === "ArrowRight" ? 1 : -1)))
      setCursor(next)
      if (open) setHot({ id: scene.id, step: known + next })
    } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
      const by = target[known] * (ev.key === "ArrowUp" ? 0.04 : -0.04)
      if (answer) onAnswer(null)
      setHot(null)
      setDraft({ id: scene.id, stroke: strokeOf(start, byKeys.map((v, i) => (i === cursor ? Math.max(0, Math.min(target[known], v + by)) : v))) })
    } else if (ev.key === "Enter" && !answer) {
      setDraft(null)
      onAnswer({ line: filled(strokeOf(start, byKeys)), by: "viewer" })
    } else return
    onTouch()
    ev.preventDefault()
    ev.stopPropagation()
  }

  const details0 = hot?.id === scene.id && hot.step < (open ? steps.length : known) ? hot.step : null
  const theirs = details0 !== null && guessed && details0 >= known ? guessed[details0 - known] : null
  const value = details0 === null ? 0 : scene.values[details0]
  const figure = (v: number) => measure.figure(v, Math.max(value, theirs ?? 0))
  const good = recipe.data.measure.good ?? "up"
  const every = unit === "day" ? 7 * Math.ceil(52 / (7 * gap)) : Math.ceil(48 / gap)
  const weekend = (i: number) => unit === "day" && [0, 6].includes(new Date(`${steps[i]}T00:00:00Z`).getUTCDay())

  /** The first whole weekend of the shown part: its shade is named once. */
  const week = steps.findIndex((_, i) => i + 1 < known && weekend(i) && weekend(i + 1))

  return (
    <>
      <svg className="size-full touch-none select-none" data-guess={open ? "open" : answer ? "running" : "waiting"} {...handlers}>
        {steps.map((s, i) => weekend(i) && <rect key={s} x={x(i) - gap / 2} y={area.y} width={gap} height={area.height} className="fill-ink opacity-5" />)}
        {week >= 0 && (
          <text x={x(week) + gap / 2} y={area.y + 16} textAnchor="middle" className="fill-ink-muted text-caption">
            {t.showcaseKit.guessWeekend}
          </text>
        )}
        {ticks.map((v) => (
          <text key={v} x={area.x - 10} y={y(v) + 4} textAnchor="end" className="fill-ink-muted text-caption tabular-nums">
            {measure.axis(v, ticks.at(-1))}
          </text>
        ))}
        {steps.map(
          (s, i) =>
            i % every === 0 && (
              <text key={s} x={x(i)} y={bottom + 20} textAnchor="middle" className="fill-ink-muted text-caption">
                {unit === "month" ? monthLabel(s) : dayLabel(s)}
              </text>
            )
        )}
        <g
          role="slider"
          tabIndex={0}
          aria-label={t.showcaseKit.guessKeys}
          aria-valuemin={0}
          aria-valuemax={Math.round(target[known])}
          aria-valuenow={Math.round(byKeys[cursor])}
          aria-valuetext={`${stepLabel(steps[known + cursor])}: ${measure.figure(byKeys[cursor])}`}
          onKeyDown={onKeyDown}
          className="group cursor-crosshair outline-none"
          data-guess-frame
        >
          <rect {...frame} rx={12} className="fill-accent opacity-10" />
          <rect {...frame} rx={12} className={`fill-none group-focus-visible:stroke-accent ${answer ? "stroke-transparent" : "stroke-ink-muted"}`} strokeWidth={1.5} strokeDasharray="6 6" />
        </g>
        <path d={`${path(real)}L${real.at(-1)!.x.toFixed(1)} ${bottom}L${real[0].x.toFixed(1)} ${bottom}Z`} className="pointer-events-none fill-accent opacity-15" />
        {guessed?.map((g, i) => {
          // The gap grows out of the guess as the real line passes.
          const passed = Math.max(0, Math.min(1, (at - (known + i)) * 1.5 + (open ? 1 : 0)))
          if (!passed) return null
          const from = y(g)
          const to = from + (y(actual[i]) - from) * passed
          const width = Math.max(3, Math.min(18, gap * 0.45))
          const better = actual[i] > g === (good === "up")
          return (
            <rect
              key={steps[known + i]}
              x={x(known + i) - width / 2}
              y={Math.min(from, to)}
              width={width}
              height={Math.abs(to - from)}
              rx={Math.min(3, width / 2)}
              className={`pointer-events-none opacity-50 ${better ? "fill-positive" : "fill-negative"}`}
            />
          )
        })}
        <g className="pointer-events-none fill-none" strokeLinecap="round" strokeLinejoin="round">
          {line && <path d={path(line)} className="stroke-ink" strokeWidth={4} strokeDasharray="1 8" />}
          <path d={path(real)} data-guess-line className="stroke-accent" strokeWidth={wide ? 4 : 3} />
        </g>
        {/* The end to take up: the line goes on from here. */}
        <g className="pointer-events-none">
          {!answer && !line && <circle cx={frame.x} cy={y(now[known - 1])} r={14} className="fill-accent opacity-25" />}
          <circle cx={tip.x} cy={share > 0 ? tip.y : y(now[known - 1])} r={6} className="fill-accent stroke-stage" strokeWidth={2} />
          {!answer && line && <circle cx={line.at(-1)!.x} cy={line.at(-1)!.y} r={6} className="fill-ink stroke-stage" strokeWidth={2} />}
          {!answer && stroke && until > 0 && <circle cx={x(known + cursor)} cy={y(byKeys[cursor])} r={9} className="hidden fill-none stroke-accent group-focus-visible:block" />}
        </g>
        {!answer && !line && (
          <text x={frame.x + frame.width / 2} y={frame.y + Math.min(40, frame.height * 0.2)} textAnchor="middle" className="pointer-events-none fill-ink text-body font-medium select-none">
            {wrap(t.showcaseKit.guessDraw, frame.width - 24).map((s, i) => (
              <tspan key={s} x={frame.x + frame.width / 2} dy={i ? 20 : 0}>
                {s}
              </tspan>
            ))}
          </text>
        )}
        <g className="pointer-events-none select-none" textAnchor="end">
          <text x={plot.x + plot.width - side - (inRow && rows[0] ? textWidth(rows[0], 14) * 1.06 + 16 : 0)} y={plot.y + (inRow ? 20 : 24)} className="fill-ink text-heading font-semibold">
            {verdict ?? (unfinished ? t.showcaseKit.guessReach : "")}
          </text>
          {rows.map((s, i) => (
            <text key={s} x={plot.x + plot.width - side} y={plot.y + (inRow ? 20 : 46) + i * 20} className="fill-ink-muted text-body tabular-nums">
              {s}
            </text>
          ))}
        </g>
        {details0 !== null && (
          <>
            <g className="pointer-events-none">
              <circle cx={x(details0)} cy={y(value)} r={7} className="fill-accent stroke-ink" strokeWidth={2} />
              {theirs !== null && <circle cx={x(details0)} cy={y(theirs)} r={5} className="fill-ink" />}
            </g>
            <RowsTooltip
              title={label(details0)}
              rows={[
                { label: t.showcaseKit.guessActual, value: figure(value) },
                ...(theirs === null
                  ? []
                  : [
                      { label: answer?.by === "kit" ? t.showcaseKit.guessPace : t.showcaseKit.guessYours, value: figure(theirs) },
                      { label: t.showcaseKit.guessDifference, value: theirs > 0 ? formatDelta(value / theirs - 1, { minimumFractionDigits: 1 }).text : "—" },
                    ]),
              ]}
              box={{ x: x(details0) - 8, y: Math.min(y(value), y(theirs ?? value)) - 8, width: 16, height: Math.abs(y(value) - y(theirs ?? value)) + 16 }}
              plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
            />
          </>
        )}
      </svg>
      <p className="sr-only" aria-live="polite">
        {verdict ? [verdict, ...details].join(". ") : `${label(0)} – ${label(known - 1)}: ${measure.figure(sum(scene.values.slice(0, known)))}`}
      </p>
    </>
  )
}

/** A sentence in lines of at most `width`, broken at its commas or spaces. */
function wrap(text: string, width: number): string[] {
  const out: string[] = []
  for (const piece of text.split(/(?<=[、\s])/)) {
    const last = out.at(-1)
    if (last !== undefined && textWidth(last + piece, 14) * 1.06 <= width) out[out.length - 1] = last + piece
    else out.push(piece)
  }
  return out
}
