import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"

import { growth, turnOf, wanderer, type Trail, type TrailScene, type Turn } from "../data/trail"
import { dayLabel, displayValue, measure, monthLabel, signed } from "../format"
import { earlier } from "../plays"
import { recipe } from "../recipe"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { nameSize } from "./balanceEngine"
import { disc, stroke, write, type CausesInk } from "./causesPaint"
import { textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp } from "./spring"
import { CLOSEST, TrailEngine, type TrailScale } from "./trailEngine"
import { useCanvas } from "./useCanvas"
import { CONTROLS, usePress } from "./usePress"

// The trails layout's chart: every thing a circle, to the right by its amount and up by its growth. All of them
// wander from the start of the period to now; pull one along its way and time follows the hand.

/** Shares worth a mark on the growth axis. */
const MARKS = [-0.9, -0.75, -0.5, -0.3, -0.2, -0.1, -0.05, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 2, 4, 9]
/** Less than this is no change: the color stays quiet. */
const STILL = 0.005
/** Parts of a way drawn between two moments. */
const FINE = 5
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

/** The first hand on this device is a finger. */
const COARSE = window.matchMedia("(pointer: coarse)").matches

export function TrailChart({
  data,
  scene,
  opens,
  acts,
  plot,
  onSay,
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
      if (zero > area.y && zero < area.y + area.height) stroke(g, [{ x: area.x, y: zero }, { x: area.x + area.width, y: zero }], muted, 1.2, [3, 6])
      const used = [zero]
      const mark = (v: number, y: number) => write(g, ink, v === 0 ? "0%" : signed(v, formatPercent(Math.abs(v), { maximumFractionDigits: 0 })), area.x - 6, y, size, muted, { weight: 500, align: "right" })
      const level = zero > area.y && zero < area.y + area.height
      if (level) mark(0, zero)
      const words = [area.y + size, area.y + area.height - size]
      for (const v of (e.zoom > 1.05 ? steps(scale, size * 3.4) : [...MARKS]).sort((a, b) => Math.abs(a) - Math.abs(b))) {
        const y = scale.y(v)
        if (y < area.y + size * 2.4 || y > area.y + area.height - size * 2.4 || used.some((u) => Math.abs(u - y) < size * 3.4)) continue
        used.push(y)
        mark(v, y)
      }
      const k = t.showcaseKit
      const ago = earlier(data)
      const more = k.trailMore.replace("{measure}", t.showcase.measureTitle)
      if (level) {
        // At the end and on the side of the line where the circles, and the names beside them, pass least. Their whole ways count, so the words stay put while time runs.
        const text = k.trailZero.replace("{earlier}", ago)
        const wide = textWidth(text, size)
        const passes = (p: { left: number; y: number }) =>
          e.ways.reduce((n, w, i) => {
            const near = e.body(i).r + size * 2
            return n + w.filter((o) => Math.hypot(o.x - Math.min(p.left + wide, Math.max(p.left, o.x)), o.y - p.y) < near).length
          }, 0)
        const [first, ...others] = [area.x + 4, area.x + area.width - 4 - wide].flatMap((left) => [zero + size, zero - size].map((y) => ({ left, y })))
        const { left, y } = others.reduce((best, p) => (passes(p) < passes(best) ? p : best), first)
        write(g, ink, text, left, y, size, muted, { align: "left", weight: 500, halo: true })
      }
      if (zero - words[0] > size * 1.6) write(g, ink, k.trailUp.replace("{earlier}", ago), plot.x + 6, words[0], size, ink.up, { align: "left" })
      if (words[1] - zero > size * 1.6) write(g, ink, k.trailDown.replace("{earlier}", ago), plot.x + 6, words[1], size, ink.down, { align: "left" })
      if (e.zoom > 1.15) write(g, ink, COARSE ? k.trailNearTouch : k.trailNear, area.x + area.width, area.y + size, size, muted, { align: "right", weight: 500, halo: true })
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
      g.save()
      g.beginPath()
      g.rect(area.x, area.y + e.head, area.width, area.height - e.head)
      g.clip()
      // Where each came from lately; the chosen one's whole way, the part behind it stronger.
      things.forEach((_, i) => {
        if (i === chosen) return
        if (focus !== i && now === e.last) return
        g.globalAlpha = e.inSight(bodies[i]) * (focus === i ? 0.8 : 0.3)
        stroke(g, [...e.ways[i].slice(focus === i ? 0 : Math.max(0, now - 7), now + 1), bodies[i]], tone(i), small ? 1.5 : 2.5)
      })
      g.restore()
      const way = e.ways[chosen]
      const own = tone(chosen)

      const order = things.map((_, i) => i).sort((a, b) => Number(a === chosen) - Number(b === chosen) || bodies[b].r - bodies[a].r)
      const beside: number[] = []
      for (const i of order) {
        const b = bodies[i]
        const seen = e.inSight(b)
        if (i === chosen || seen === 0) continue
        if (seen === 1) disc(g, b.x, b.y, b.r + 1.5, color("--stage"))
        g.globalAlpha = seen * (focus === i ? 1 : 0.34)
        disc(g, b.x, b.y, b.r, tone(i))
        if (seen < 0.6) {
          g.globalAlpha = 1
          continue
        }
        g.globalAlpha = seen
        const fit = Math.min(small ? 12 : 16, nameSize(b.r, textWidth(names[i], 1)))
        const covered = order.slice(order.indexOf(i) + 1).some((j) => Math.hypot(bodies[j].x - b.x, bodies[j].y - b.y) < bodies[j].r + b.r * 0.45)
        if (fit >= 9 && !covered) write(g, ink, names[i], b.x, b.y, fit, focus === i ? on(i) : color("--ink"))
        else beside.push(i)
        g.globalAlpha = 1
      }
      // The chosen circle lets its way show through; the way lies on top of everything, from thin and pale to thick and full.
      const c = bodies[chosen]
      const stage = color("--stage")
      // A view that was moved by hand may cut the way: it ends at the edge of the area.
      const sees = (p: { x: number; y: number }) => p.x >= area.x && p.x <= area.x + area.width && p.y >= area.y && p.y <= area.y + area.height
      g.save()
      g.beginPath()
      g.rect(area.x, area.y, area.width + 8, area.height + 4)
      if (e.moved) g.clip()
      g.globalAlpha = 0.28
      disc(g, c.x, c.y, c.r, own)
      g.globalAlpha = 1
      g.beginPath()
      g.arc(c.x, c.y, c.r, 0, 2 * Math.PI)
      g.strokeStyle = own
      g.lineWidth = small ? 2 : 2.5
      g.stroke()
      const line = Array.from({ length: e.last * FINE + 1 }, (_, i) => e.place(chosen, i / FINE))
      const done = [...line.slice(0, Math.floor(e.t * FINE) + 1), { x: c.x, y: c.y }]
      const thick = (f: number) => (small ? 1.5 + 4.5 * f : 2 + 7 * f)
      // What is still to come, while time is pulled back.
      if (e.t < e.last && !e.playing) {
        g.globalAlpha = 0.5
        stroke(g, line.slice(done.length - 1), own, small ? 1.5 : 2, [1, 6])
        g.globalAlpha = 1
      }
      stroke(g, done, stage, thick(1) + 3)
      done.slice(1).forEach((p, i) => {
        const f = (i + 1) / (e.last * FINE)
        stroke(g, [done[i], p], `color-mix(in oklab, ${own} ${Math.round(42 + 58 * f)}%, ${stage})`, thick(f))
      })
      // A point for each week or quarter: far apart where it moved fast.
      const stops = Array.from({ length: Math.floor((e.last - 1) / data.span) + 1 }, (_, i) => i * data.span).filter((i) => i <= e.t)
      for (const i of stops) {
        disc(g, way[i].x, way[i].y, small ? 3.5 : 5, color("--ink"))
        disc(g, way[i].x, way[i].y, small ? 2 : 3, stage)
      }
      disc(g, c.x, c.y, small ? 5.5 : 8, color("--ink"))
      disc(g, c.x, c.y, small ? 3.5 : 5.5, own)
      g.restore()

      // Names that do not fit in their circle stand beside it where there is room, the chosen one's first.
      const taken: { x: number; right: number; y: number; bottom: number }[] = []
      // The words of the chosen way stand off the line and off the circle: its name, where it started, then the days between.
      const spots = done.filter((_, i) => i % 2 === 0)
      const room = (text: string, at: { x: number; y: number }, away: number, letters: number, weight: number, tint: string, must: boolean) => {
        if (!sees(at)) return
        const [half, high] = [(textWidth(text, letters) * 1.1) / 2, letters * 0.7]
        const fits: { x: number; y: number; bad: number }[] = []
        for (const far of [away, away + letters * 1.4, away + letters * 3])
          for (let q = 0; q < 12; q++) {
            const [dx, dy] = [Math.cos((q * Math.PI) / 6), Math.sin((q * Math.PI) / 6)]
            const x = at.x + dx * (far + half)
            const y = at.y + dy * (far + high)
            const box = { x: x - half, right: x + half, y: y - high, bottom: y + high }
            if (box.x < area.x || box.right > area.x + area.width || box.y < area.y || box.bottom > area.y + area.height) continue
            if (taken.some((u) => box.x < u.right + 4 && u.x < box.right + 4 && box.y < u.bottom && u.y < box.bottom)) continue
            const near = (p: { x: number; y: number }, r: number) => Math.hypot(Math.max(box.x - p.x, 0, p.x - box.right), Math.max(box.y - p.y, 0, p.y - box.bottom)) < r
            const over = spots.filter((p) => near(p, small ? 6 : 9)).length
            const round = near(c, c.r + 2) ? 4 : 0
            const elsewhere = stops.filter((i) => way[i] !== at && near(way[i], small ? 9 : 14)).length
            const others = bodies.filter((o, j) => j !== chosen && e.inSight(o) > 0.5 && near(o, o.r)).length
            fits.push({ x, y, bad: over * 6 + round * 4 + elsewhere * 3 + others * 1.5 + (far - away) / letters })
          }
        const best = fits.sort((a, b) => a.bad - b.bad)[0]
        if (!best || (!must && best.bad > 4)) return
        taken.push({ x: best.x - half, right: best.x + half, y: best.y - high, bottom: best.y + high })
        // A thin line where the words stand at some distance.
        const edge = { x: Math.max(best.x - half, Math.min(best.x + half, at.x)), y: Math.max(best.y - high, Math.min(best.y + high, at.y)) }
        if (at !== c && Math.hypot(edge.x - at.x, edge.y - at.y) > away * 1.5) stroke(g, [at, edge], muted, 1)
        write(g, ink, text, best.x, best.y, letters, tint, { halo: true, weight })
      }
      const letters = small ? 11 : 14
      room(names[chosen], c, c.r + 5, letters + (small ? 1 : 3), 700, color("--ink"), true)
      if (e.t > 0.5) {
        const say = (i: number) => dated(data.moments[i].to)
        room(`${say(0)} ${delta(growth(things[chosen], 0))}`, way[0], small ? 7 : 10, letters, 600, color("--ink"), true)
        for (const i of stops.slice(1)) room(say(i), way[i], small ? 6 : 9, small ? 10 : 12, 500, muted, false)
      }
      for (const i of beside.sort((a, b) => bodies[b].r - bodies[a].r)) {
        const b = bodies[i]
        const letters = small ? 11 : 13
        const half = (textWidth(names[i], letters) * 1.08) / 2
        const off = b.r + letters * 0.8
        for (const [x, y] of [[b.x, b.y - off], [b.x, b.y + off], [b.x + b.r + half + 8, b.y], [b.x - b.r - half - 8, b.y]]) {
          const box = { x: x - half, right: x + half, y: y - letters * 0.6, bottom: y + letters * 0.6 }
          if (box.x < area.x || box.right > plot.x + plot.width || box.y < plot.y || box.bottom > area.y + area.height) continue
          if (taken.some((u) => box.x < u.right + 3 && u.x < box.right + 3 && box.y < u.bottom && u.y < box.bottom)) continue
          if (bodies.some((o, j) => j !== i && Math.hypot(Math.max(box.x - o.x, 0, o.x - box.right), Math.max(box.y - o.y, 0, o.y - box.bottom)) < o.r)) continue
          taken.push(box)
          write(g, ink, names[i], x, y, letters, color("--ink"), { halo: true, weight: 500 })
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
      return new TrailEngine(things, frame, starts ? "run" : "end", wanderer(things))
    })
  }, [set, things, frame, starts])

  const done = React.useRef(acts)
  const chosenRef = React.useRef(chosen)
  React.useEffect(() => {
    chosenRef.current = chosen
  }, [chosen])
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    engine.current?.play(chosenRef.current)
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
        note: k.trailFromTo.replace("{earlier}", ago).replace("{from}", delta(growth(thing, 0))).replace("{to}", delta(growth(thing, last))),
        more: [`${t.showcase.measureTitle} ${measure.full(thing.now[last])}`, k.trailKey],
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
  /** Whether the circle in the hand was not the chosen one before. */
  const fresh = React.useRef(false)
  const before = React.useRef(chosen)
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      const hit = e?.at(p, chosen) ?? null
      taken.current = hit !== null
      if (!e || hit === null) return false
      fresh.current = hit !== chosen
      before.current = chosen
      choose(hit)
      e.grab(hit, p)
      go()
      return true
    },
    onDrag: (p) => {
      engine.current?.drag(p)
      go()
    },
    onDrop: (_, cancelled) => {
      engine.current?.drop(cancelled)
      if (cancelled) {
        // A second finger, or the system: as if it had not been taken.
        choose(before.current)
        return go()
      }
      // The view goes there once the hand has let go, never under the finger; a view moved by hand stays for the same
      // circle, one a hand has brought nearer for any.
      if (!engine.current?.moved || (fresh.current && !engine.current.zoomed)) engine.current?.focus(chosenRef.current)
      go()
    },
    onTap: () => {
      if (taken.current) return
      // Beside the circles: all of them again.
      setHot(null)
      engine.current?.focus(null)
      go()
    },
    onHover: (p) => {
      const e = engine.current
      const hit = p && e ? e.at(p, chosen) : null
      if (hit === null || !e) return setHot(null)
      const b = e.body(hit)
      setHot((h) => (h?.thing === hit ? h : { thing: hit, spot: { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r } }))
    },
    // Beside the circles the hand moves the view; only the tabs change what the circles are.
    onPan: (by) => {
      if (by) engine.current?.pan(by.dx, by.dy)
      else engine.current?.endPan()
      go()
    },
    onPinch: (by, to, from) => {
      setHot(null)
      engine.current?.zoomTo(by, to, from)
      go()
    },
    onTouch,
  })
  // The wheel, or two fingers up and down on a trackpad, bring the view nearer to the pointer or back; sideways they move
  // it (and never take the browser a page back). At the end of the zoom the scroll goes on to the page around, but
  // not within the same gesture.
  const gesture = React.useRef(0)
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (ev: WheelEvent) => {
      const e = engine.current
      if (!e) return
      const line = ev.deltaMode === 1 ? 16 : 1
      const sideways = ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)
      const going = ev.timeStamp - gesture.current < 250
      if (!sideways && !going && !ev.ctrlKey && (ev.deltaY > 0 ? e.zoom <= 1.001 : e.zoom >= CLOSEST * 0.999)) return
      ev.preventDefault()
      gesture.current = ev.timeStamp
      setHot(null)
      onTouch()
      if (sideways) {
        e.pan(-(ev.deltaX || ev.deltaY) * line, 0)
        e.endPan()
      } else {
        const box = canvas.getBoundingClientRect()
        // A pinch on a trackpad comes as a wheel with small steps and the control key.
        e.zoomBy(Math.exp(-clamp(ev.deltaY * line, -120, 120) * (ev.ctrlKey ? 0.012 : 0.0022)), { x: ev.clientX - box.left, y: ev.clientY - box.top })
      }
      go()
    }
    canvas.addEventListener("wheel", onWheel, { passive: false })
    return () => canvas.removeEventListener("wheel", onWheel)
  }, [canvasRef, engine, go, onTouch])

  const move = (by: number) => {
    onTouch()
    engine.current?.goto(moment + by)
    go()
  }
  // The arrow keys go through time; on a control they keep their usual meaning.
  const moveRef = React.useRef(move)
  React.useEffect(() => {
    moveRef.current = move
  })
  React.useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]
      if (!by || (ev.target as Element).closest?.(CONTROLS)) return
      ev.preventDefault()
      moveRef.current(by)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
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
      <KeyList>
        {things.map((o, i) => (
          <li key={o.id}>
            <button type="button" aria-pressed={i === chosen} onClick={() => {
                choose(i)
                engine.current?.focus(i)
                go()
              }}>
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
      </KeyList>
    </>
  )
}

/** Even marks of growth in sight, so far apart that their words have room. */
function steps(scale: TrailScale, room: number): number[] {
  const [low, high] = scale.growth
  const middle = (low + high) / 2
  const by = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((s) => scale.y(middle) - scale.y(middle + s) >= room) ?? 10
  return Array.from({ length: Math.max(0, Math.floor(high / by) - Math.ceil(low / by) + 1) }, (_, i) => (Math.ceil(low / by) + i) * by).filter((v) => Math.abs(v) > 1e-9)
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
