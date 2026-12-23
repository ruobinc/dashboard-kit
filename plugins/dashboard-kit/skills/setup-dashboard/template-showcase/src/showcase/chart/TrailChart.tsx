import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"

import { growth, turnOf, wanderer, type Trail, type TrailScene, type Turn } from "../data/trail"
import { dayLabel, displayValue, measure, monthLabel, signed } from "../format"
import { earlier } from "../plays"
import { recipe } from "../recipe"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { nameSize } from "./balanceEngine"
import { disc, stroke, write, type CausesInk } from "./causesPaint"
import { textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { TrailEngine } from "./trailEngine"
import { clamp } from "./spring"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The trails layout's chart: every thing a circle, to the right by its amount and up by its growth. All of them
// wander from the start of the period to now; pull one along its way and time follows the hand.

/** Shares worth a mark on the growth axis. */
const MARKS = [-0.9, -0.75, -0.5, -0.3, -0.2, -0.1, -0.05, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2, 4, 9]
/** Less than this is no change: the color stays quiet. */
const STILL = 0.005
const TURNS: Record<Turn, () => string> = {
  faster: () => t.showcaseKit.trailFaster,
  slower: () => t.showcaseKit.trailSlower,
  toGrowth: () => t.showcaseKit.trailToGrowth,
  toLoss: () => t.showcaseKit.trailToLoss,
  worse: () => t.showcaseKit.trailWorse,
  better: () => t.showcaseKit.trailBetter,
  same: () => t.showcaseKit.trailSame,
}
const delta = (v: number) => formatDelta(v, { maximumFractionDigits: 1 }).text

export function TrailChart({
  data,
  scene,
  opens,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  data: Trail
  scene: TrailScene
  /** Whether time runs once by itself: when the screen opens and while it plays; a chosen tab stands at the end at once. */
  opens: boolean
  /** Counts the presses of the scene bar's own button: time runs again. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const { things } = scene
  const small = plot.width < 600 || plot.height < 330
  const frame = React.useMemo(() => {
    const [left, foot, top] = small ? [40, 20, 6] : [64, 30, 10]
    return { small, area: { x: plot.x + left, y: plot.y + top, width: plot.width - left - (small ? 8 : 20), height: plot.height - top - foot } }
  }, [plot, small])
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const last = data.moments.length - 1
  const [chosen, setChosen] = React.useState(() => wanderer(things))
  const [moment, setMoment] = React.useState(opens ? 0 : last)
  const [hot, setHot] = React.useState<{ thing: number; spot: Rect } | null>(null)
  /** A month always with its year: the ways may cross one. */
  const dated = React.useCallback((step: string) => (data.unit === "month" ? monthLabel(step, true) : dayLabel(step)), [data])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: TrailEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const good = recipe.data.measure.good !== "down"
      const ink: CausesInk = { css, color, up: color(good ? "--positive" : "--negative"), down: color(good ? "--negative" : "--positive"), change: () => "", small }
      const { area } = frame
      const { scale } = e
      const muted = color("--ink-muted")
      const size = small ? 10 : 13
      // The moment, large and quiet behind everything.
      const stamp = dated(data.moments[Math.round(e.t)].to)
      g.globalAlpha = 0.08
      write(g, ink, stamp, area.x + area.width / 2, area.y + area.height / 2, Math.min(area.height * 0.55, (area.width * 0.8) / textWidth(stamp, 1)), color("--ink"), { weight: 700 })
      g.globalAlpha = 1
      // The line of no change, and a few marks without lines.
      const zero = scale.y(0)
      stroke(g, [{ x: area.x, y: zero }, { x: area.x + area.width, y: zero }], muted, 1.2, [3, 6])
      const used = [zero]
      const mark = (v: number, y: number) => write(g, ink, v === 0 ? "0%" : signed(v, formatPercent(Math.abs(v), { maximumFractionDigits: 0 })), area.x - 6, y, size, muted, { weight: 500, align: "right" })
      mark(0, zero)
      const words = [area.y + size, area.y + area.height - size]
      for (const v of [...MARKS].sort((a, b) => Math.abs(a) - Math.abs(b))) {
        const y = scale.y(v)
        if (y < area.y + size * 2.4 || y > area.y + area.height - size * 2.4 || used.some((u) => Math.abs(u - y) < size * 3.4)) continue
        used.push(y)
        mark(v, y)
      }
      const k = t.showcaseKit
      const ago = earlier(data)
      const more = k.trailMore.replace("{measure}", t.showcase.measureTitle)
      write(g, ink, k.trailZero.replace("{earlier}", ago), area.x + 4, zero + size, size, muted, { align: "left", weight: 500, halo: true })
      if (zero - words[0] > size * 1.6) write(g, ink, k.trailUp.replace("{earlier}", ago), plot.x + 6, words[0], size, ink.up, { align: "left" })
      if (words[1] - zero > size * 1.6) write(g, ink, k.trailDown.replace("{earlier}", ago), plot.x + 6, words[1], size, ink.down, { align: "left" })
      const foot = plot.y + plot.height - size * 0.8
      write(g, ink, more, area.x + area.width, foot, size, muted, { align: "right" })
      const [low, high] = scale.amounts
      let from = area.x - size
      const until = area.x + area.width - textWidth(more, size) - 24
      for (const v of amounts(low, high)) {
        const text = measure.short(v)
        const half = textWidth(text, size) / 2
        const x = scale.x(v)
        if (x - half < from || x + half > until) continue
        from = x + half + (small ? 26 : 60)
        write(g, ink, text, x, foot, size, muted, { weight: 500 })
      }

      const bodies = things.map((_, i) => e.body(i))
      const tone = (i: number) => {
        const own = things[i].color
        if (own !== null) return color(`--series-${own + 1}`)
        return Math.abs(bodies[i].growth) < STILL ? muted : bodies[i].growth > 0 ? ink.up : ink.down
      }
      const on = (i: number) => (things[i].color === null ? color("--stage") : color(`--on-series-${things[i].color! + 1}`))
      const now = Math.floor(e.t)
      const focus = hot?.thing ?? null
      // Where each came from lately; the chosen one's whole way, the part behind it stronger.
      things.forEach((_, i) => {
        if (i === chosen) return
        if (focus !== i && now === e.last) return
        g.globalAlpha = focus === i ? 0.8 : 0.3
        stroke(g, [...e.ways[i].slice(focus === i ? 0 : Math.max(0, now - 7), now + 1), bodies[i]], tone(i), small ? 1.5 : 2.5)
      })
      const way = e.ways[chosen]
      const own = tone(chosen)
      g.globalAlpha = 0.4
      stroke(g, way, own, small ? 2 : 3)
      g.globalAlpha = 1
      stroke(g, [...way.slice(0, now + 1), bodies[chosen]], own, small ? 3 : 4.5)
      // Where it started: a ring with its date and its growth, so that the way reads from there to here.
      const start = way[0]
      const thing = things[chosen]
      const r0 = e.radius(thing.now[0])
      if (e.t > 0.5) {
        g.setLineDash([4, 4])
        g.beginPath()
        g.arc(start.x, start.y, r0, 0, 2 * Math.PI)
        g.strokeStyle = growth(thing, 0) < 0 ? ink.down : ink.up
        g.lineWidth = 2
        g.stroke()
        g.setLineDash([])
      }

      const order = things.map((_, i) => i).sort((a, b) => Number(a === chosen) - Number(b === chosen) || bodies[b].r - bodies[a].r)
      const beside: number[] = []
      for (const i of order) {
        const b = bodies[i]
        disc(g, b.x, b.y, b.r + 1.5, color("--stage"))
        g.globalAlpha = focus === i || i === chosen ? 1 : 0.38
        disc(g, b.x, b.y, b.r, tone(i))
        g.globalAlpha = 1
        const fit = Math.min(small ? 12 : 16, nameSize(b.r, textWidth(names[i], 1)))
        const covered = order.slice(order.indexOf(i) + 1).some((j) => Math.hypot(bodies[j].x - b.x, bodies[j].y - b.y) < bodies[j].r + b.r * 0.45)
        if (fit >= 9 && !covered) write(g, ink, names[i], b.x, b.y, fit, i === chosen || focus === i ? on(i) : color("--ink"))
        else beside.push(i)
      }
      const c = bodies[chosen]
      g.beginPath()
      g.arc(c.x, c.y, c.r + 4, 0, 2 * Math.PI)
      g.strokeStyle = color("--ink")
      g.lineWidth = 2
      g.stroke()
      if (e.t > 0.5) {
        const letters = small ? 11 : 13
        const text = `${dated(data.moments[0].to)} ${delta(growth(thing, 0))}`
        const half = (textWidth(text, letters) * 1.1) / 2
        // Away from where it went.
        const under = start.y >= c.y
        const y = clamp(start.y + (under ? 1 : -1) * (r0 + letters), area.y + letters, area.y + area.height - letters)
        if (Math.hypot(start.x - c.x, start.y - c.y) > c.r * 0.6) write(g, ink, text, clamp(start.x, area.x + half, area.x + area.width - half), y, letters, color("--ink"), { halo: true, weight: 600 })
      }
      // Names that do not fit in their circle stand beside it where there is room, the chosen one's first.
      const taken: { x: number; right: number; y: number; bottom: number }[] = []
      for (const i of beside.sort((a, b) => Number(b === chosen) - Number(a === chosen) || bodies[b].r - bodies[a].r)) {
        const b = bodies[i]
        const letters = small ? 11 : 13
        const half = (textWidth(names[i], letters) * 1.08) / 2
        const off = b.r + letters * 0.8 + (i === chosen ? 5 : 0)
        for (const [x, y] of [[b.x, b.y - off], [b.x, b.y + off], [b.x + b.r + half + 8, b.y], [b.x - b.r - half - 8, b.y]]) {
          const box = { x: x - half, right: x + half, y: y - letters * 0.6, bottom: y + letters * 0.6 }
          if (box.x < area.x || box.right > plot.x + plot.width || box.y < plot.y || box.bottom > area.y + area.height) continue
          if (taken.some((u) => box.x < u.right + 3 && u.x < box.right + 3 && box.y < u.bottom && u.y < box.bottom)) continue
          if (bodies.some((o, j) => j !== i && Math.hypot(Math.max(box.x - o.x, 0, o.x - box.right), Math.max(box.y - o.y, 0, o.y - box.bottom)) < o.r)) continue
          taken.push(box)
          write(g, ink, names[i], x, y, letters, color("--ink"), { halo: true })
          break
        }
      }
    },
    [things, names, data, dated, chosen, hot, frame, plot, small]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<TrailEngine>({ paint: React.useCallback((g: CanvasRenderingContext2D, e: TrailEngine, css: CSSStyleDeclaration) => {
    paint(g, e, css)
    // The headline follows the clock.
    setMoment(Math.round(e.t))
  }, [paint]) })

  const [starts] = React.useState(opens)
  React.useLayoutEffect(() => {
    set((e) => {
      if (e) {
        e.resize(frame)
        return e
      }
      return new TrailEngine(things, frame, starts ? "run" : "end")
    })
  }, [set, things, frame, starts])

  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    engine.current?.play()
    go()
  }, [acts, engine, go])

  React.useEffect(() => {
    const k = t.showcaseKit
    const thing = things[chosen]
    const { from, to } = data.moments[moment]
    const ago = earlier(data)
    if (moment === last)
      return onSay({
        lead: (chosen === wanderer(things) ? k.trailMost : k.trailOne).replace("{name}", names[chosen]),
        value: TURNS[turnOf(thing)](),
        note: [k.trailFromTo.replace("{earlier}", ago).replace("{from}", delta(growth(thing, 0))).replace("{to}", delta(growth(thing, last))), `${t.showcase.measureTitle} ${measure.full(thing.now[last])}`, k.trailKey].join(" · "),
      })
    onSay({
      lead: k.trailLead.replace("{name}", names[chosen]).replace("{from}", dated(from)).replace("{to}", dated(to)),
      value: delta(growth(thing, moment)),
      note: k.trailThan.replace("{earlier}", ago).replace("{measure}", t.showcase.measureTitle).replace("{value}", measure.full(thing.now[moment])),
    })
  }, [things, names, chosen, moment, last, data, dated, onSay])

  const choose = (i: number) => {
    setChosen(i)
    setHot(null)
  }
  const taken = React.useRef(false)
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      const hit = e?.at(p, chosen) ?? null
      taken.current = hit !== null
      if (!e || hit === null) return false
      choose(hit)
      e.grab(hit, p)
      go()
      return true
    },
    onDrag: (p) => {
      engine.current?.drag(p)
      go()
    },
    onDrop: () => {
      engine.current?.drop()
      go()
    },
    onTap: () => {
      if (!taken.current) setHot(null)
    },
    onHover: (p) => {
      const e = engine.current
      const hit = p && e ? e.at(p, chosen) : null
      if (hit === null || !e) return setHot(null)
      const b = e.body(hit)
      setHot((h) => (h?.thing === hit ? h : { thing: hit, spot: { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r } }))
    },
    onStep,
    onTouch,
  })

  const move = (by: number) => {
    onTouch()
    engine.current?.goto(moment + by)
    go()
  }
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && (
              <RowsTooltip
                title={names[hot.thing]}
                rows={[
                  { label: t.showcase.measureTitle, value: measure.full(things[hot.thing].now[moment]) },
                  { label: earlier(data), value: measure.full(things[hot.thing].was[moment]) },
                  { label: t.showcaseKit.trailChange, value: delta(growth(things[hot.thing], moment)) },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-trail={scene.id} {...handlers} />
      </Overlay>
      {/* The things and the clock, for the keyboard and a screen reader. */}
      <ul className="sr-only">
        {things.map((o, i) => (
          <li key={o.id}>
            <button type="button" aria-pressed={i === chosen} onClick={() => choose(i)}>
              {names[i]}: {measure.full(o.now[moment])}, {delta(growth(o, moment))}
            </button>
          </li>
        ))}
        <li>
          <button type="button" disabled={moment === 0} onClick={() => move(-1)}>
            {t.showcaseKit.trailEarlier}
          </button>
        </li>
        <li>
          <button type="button" disabled={moment === last} onClick={() => move(1)}>
            {t.showcaseKit.trailLater}
          </button>
        </li>
      </ul>
    </>
  )
}

/** Round amounts between two, about four of them. */
function amounts(low: number, high: number): number[] {
  const least = (high - low) / 4
  const ten = 10 ** Math.floor(Math.log10(Math.max(1e-9, least)))
  const step = [1, 2, 5, 10].map((k) => k * ten).find((v) => v >= least * 0.999) ?? 10 * ten
  const out: number[] = []
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) out.push(v)
  return out
}
