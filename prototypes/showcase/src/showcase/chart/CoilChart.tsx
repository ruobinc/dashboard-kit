import * as React from "react"

import { formatPercent, t } from "@/i18n"

import { LINED, placeOf, topPlaces, type Coil, type CoilTurn } from "../data/coil"
import { dayLabel, measure, monthLabel, signed, stepLabel, weekdayLabel, weekdayLong } from "../format"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { disc, stroke } from "./causesPaint"
import { CoilEngine } from "./coilEngine"
import type { Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The coil layout's chart: the days as one tape of bars, rolled up. With the right number of days to a turn the
// peaks fall into line. Pull it sideways and it rolls out; press a bar and all of its place in the turn are lit.

/** Not "100%" while anything is out of line. */
const inLine = (v: number) => percent(v < 1 ? Math.min(v, 0.99) : v)
const percent = (v: number) => formatPercent(v, { maximumFractionDigits: 0 })
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay()

export function CoilChart({
  data,
  turn,
  opens,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  data: Coil
  turn: CoilTurn
  /** Whether the tape rolls up once by itself, when the screen opens. */
  opens: boolean
  /** Counts the presses of the scene bar's own button: the tape rolls out, or up again. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const { steps, unit } = data
  const { length } = turn
  const small = plot.width < 600 || plot.height < 330
  const frame = React.useMemo(() => ({ plot, small }), [plot, small])
  const values = React.useMemo(() => steps.map((s) => s.value), [steps])
  const most = React.useMemo(() => Math.max(...values), [values])
  const [out, setOut] = React.useState(false)
  /** A place in the turn, with the length it belongs to: another turn has other places. */
  const [lit, setLit] = React.useState<{ place: number; length: number } | null>(null)
  const chosen = lit?.length === length ? lit.place : null
  const [hot, setHot] = React.useState<{ step: number; spot: Rect } | null>(null)
  /** What a place is called when the calendar has a name for it. */
  const nameOf = React.useCallback(
    (step: number, long: boolean) => {
      const { id } = steps[step]
      if (unit === "day" && length === 7) return long ? weekdayLong(weekday(id)) : weekdayLabel(String(weekday(id)))
      return unit === "month" && length === 12 ? monthLabel(id) : null
    },
    [steps, unit, length]
  )

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: CoilEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      g.globalAlpha = 0.35
      stroke(g, e.tape(), color("--ink-muted"), small ? 1 : 1.6)
      const low = Math.min(...values)
      e.bars(most).forEach((b, i) => {
        const on = chosen === null || placeOf(i, steps.length, length) === chosen
        g.save()
        g.translate(b.x, b.y)
        g.rotate(b.turn)
        g.globalAlpha = (on ? 1 : 0.16) * (hot && hot.step !== i && chosen === null ? 0.55 : 1)
        // The higher, the stronger: a peak can be seen where the bars are short.
        const strength = most > low ? (values[i] - low) / (most - low) : 1
        g.fillStyle = color("--stage")
        g.beginPath()
        g.roundRect(-b.width / 2, -b.height, b.width, b.height, Math.min(4, b.width / 3))
        g.fill()
        g.globalAlpha *= 0.28 + 0.72 * strength
        g.fillStyle = color("--series-1")
        g.fill()
        g.restore()
      })
      g.globalAlpha = 1
      const size = small ? 11 : 15
      if (e.wound) {
        // The names of the places around the rim.
        for (let i = 0; i < length; i++) {
          const name = nameOf(i, false)
          const place = placeOf(i, steps.length, length)
          const p = e.rim(i)
          g.fillStyle = color(place === chosen ? "--ink" : "--ink-muted")
          if (name) {
            g.font = `${place === chosen ? 700 : 500} ${size}px ${css.fontFamily}`
            // A long name grows away from the bar.
            const wide = g.measureText(name).width
            g.fillText(name, p.x + Math.sin(p.turn) * Math.max(0, wide / 2 - size * 0.5), p.y)
          } else if (place === chosen) disc(g, p.x, p.y, 4, color("--ink"))
        }
        // Which end is the newest: its date in the middle, the oldest one's beside the start of the tape.
        g.font = `500 ${small ? 9 : 12}px ${css.fontFamily}`
        g.fillStyle = color("--ink-muted")
        const newest = stepLabel(steps.at(-1)!.id)
        if (g.measureText(newest).width < 1.7 * e.center.radius) g.fillText(newest, e.center.x, e.center.y)
        const start = e.at(0)
        g.textAlign = "right"
        g.fillText(`${stepLabel(steps[0].id)} →`, start.x - e.bars(most)[0].width / 2 - (small ? 5 : 8), start.y - (small ? 5 : 8))
        g.textAlign = "center"
      }
      if (e.open > 0.98) {
        g.font = `500 ${small ? 10 : 13}px ${css.fontFamily}`
        g.fillStyle = color("--ink-muted")
        const marks = small ? 3 : 5
        for (let k = 0; k < marks; k++) {
          const i = Math.round((k * e.last) / (marks - 1))
          g.textAlign = k === 0 ? "left" : k === marks - 1 ? "right" : "center"
          const b = e.at(i)
          g.fillText(unit === "month" ? monthLabel(steps[i].id, true) : dayLabel(steps[i].id), b.x, b.y + (small ? 11 : 17))
        }
        g.textAlign = "center"
      }
    },
    [values, most, steps, unit, length, chosen, hot, nameOf, small]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<CoilEngine>({ paint })

  const [starts] = React.useState(opens)
  React.useLayoutEffect(() => {
    set((e) => {
      if (!e) return new CoilEngine(values, length, frame, starts)
      e.resize(frame)
      return e
    })
  }, [set, values, length, frame, starts])

  const roll = React.useCallback(
    (next: boolean) => {
      engine.current?.roll(next)
      setOut(next)
      setHot(null)
      go()
    },
    [engine, go]
  )
  // Another turn: the tape is wound again, and rolled up when it was not.
  const wound = React.useRef(length)
  React.useEffect(() => {
    if (wound.current === length) return
    wound.current = length
    engine.current?.wind(length)
    roll(false)
  }, [length, engine, roll])

  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    roll(!engine.current?.out)
  }, [acts, engine, roll])

  React.useEffect(() => {
    const k = t.showcaseKit
    const count = String(length)
    const [from, to] = [steps[0].id, steps.at(-1)!.id].map((s) => stepLabel(s))
    const all = k.coilSpan.replace("{from}", from).replace("{to}", to)
    const off = (v: number) => signed(v - data.mean, percent(Math.abs(v / data.mean - 1)))
    if (chosen !== null) {
      const own = steps.map((_, i) => i).filter((i) => placeOf(i, steps.length, length) === chosen)
      const name = nameOf(own.at(-1)!, true)
      const every = (unit === "month" ? k.coilEveryMonths : k.coilEveryDays).replace("{count}", count).replace("{to}", stepLabel(steps[own.at(-1)!].id))
      const mean = turn.means[chosen]
      return onSay({
        lead: k.coilMean.replace("{name}", name ?? every).replace("{count}", String(own.length)),
        value: measure.full(mean),
        note: [k.coilOff.replace("{change}", off(mean)), k.coilRange.replace("{low}", measure.full(Math.min(...own.map((i) => values[i])))).replace("{high}", measure.full(Math.max(...own.map((i) => values[i]))))].join(" · "),
      })
    }
    if (out) return onSay({ lead: `${t.showcase.measureTitle} · ${all}`, value: measure.full(data.total), note: k.coilOut })
    const lined = turn.aligned >= LINED
    const tops = topPlaces(turn.means)
    const names = tops.map((place) => nameOf(steps.length - 1 - place, tops.length === 1)).filter((name) => name !== null)
    const high = tops.reduce((s, place) => s + turn.means[place], 0) / tops.length
    const text = [
      ...(lined ? [] : [unit === "month" ? k.coilLooseMonths : k.coilLooseDays]),
      ...(lined && names.length ? [k.coilTop.replace("{name}", names.join(k.coilAnd)).replace("{change}", off(high))] : []),
      k.coilAligned.replace("{share}", inLine(turn.aligned)),
      k.coilKey,
    ]
    onSay({
      lead: `${(unit === "month" ? k.coilTurnMonths : k.coilTurnDays).replace("{count}", count)} · ${all}`,
      value: (!lined ? k.coilNothing : unit === "month" ? k.coilBackMonths : k.coilBackDays).replace("{count}", count),
      note: text.join(" · ").replace("{count}", count),
    })
  }, [data, steps, values, unit, length, turn, chosen, out, nameOf, onSay])

  const spot = (step: number) => {
    const b = engine.current!.bars(most)[step]
    return { x: b.x + Math.sin(b.turn) * b.height - 4, y: b.y - Math.cos(b.turn) * b.height - 4, width: 8, height: 8 }
  }
  const find = (p: { x: number; y: number }) => (engine.current ? engine.current.hit(p, engine.current.bars(most)) : null)
  const before = React.useRef<number | null>(null)
  const handlers = usePress({
    upright: false,
    take: (p) => {
      before.current = p.x
      return true
    },
    onDrag: (p) => {
      if (before.current === null || !engine.current) return
      if (p.moved) engine.current.grab()
      engine.current.drag(p.x - before.current)
      before.current = p.x
      go()
    },
    onDrop: (p) => {
      before.current = null
      if (!p.moved || !engine.current) return
      setOut(engine.current.drop())
      go()
    },
    onTap: (p) => {
      const step = find(p)
      if (step === null) return setLit(null)
      const place = placeOf(step, steps.length, length)
      setLit(chosen === place ? null : { place, length })
      if (!p.mouse) setHot({ step, spot: spot(step) })
    },
    onHover: (p) => {
      const step = p ? find(p) : null
      setHot((h) => (step === null ? null : h?.step === step ? h : { step, spot: spot(step) }))
    },
    onStep,
    onTouch,
  })

  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && (
              <RowsTooltip
                title={unit === "day" ? `${dayLabel(steps[hot.step].id)} · ${weekdayLabel(String(weekday(steps[hot.step].id)))}` : monthLabel(steps[hot.step].id, true)}
                rows={[{ label: t.showcase.measureTitle, value: measure.full(steps[hot.step].value) }]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-coil={turn.id} {...handlers} />
      </Overlay>
      {/* The places in the turn, for the keyboard and a screen reader. */}
      <ul className="sr-only">
        {turn.means.map((mean, place) => {
          const step = steps.length - 1 - place
          return (
            <li key={place}>
              <button
                type="button"
                aria-pressed={chosen === place}
                onClick={() => {
                  onTouch()
                  setLit(chosen === place ? null : { place, length })
                }}
              >
                {nameOf(step, true) ?? stepLabel(steps[step].id)}: {measure.full(mean)}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
