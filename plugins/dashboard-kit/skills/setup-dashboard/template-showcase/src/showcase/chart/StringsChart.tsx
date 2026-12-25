import * as React from "react"

import { formatDelta, formatNumber, t } from "@/i18n"

import { bestLag, matchOf, type StringScene, type Strings } from "../data/strings"
import { displayValue, measure, stepLabel } from "../format"
import { STRINGS_MOTION } from "../looks"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp } from "./spring"
import { drawn, farOut, POINTS, StringsEngine, stringsFrame, type Wire } from "./stringsEngine"
import { useCanvas, type Point } from "./useCanvas"
import { usePress } from "./usePress"

// The strings layout's chart. Every line over time is a string. Pluck one, and those that move alike
// ring with it. Lay one over another and slide it along the days: where both move alike the line
// glows, and the better they match, the louder both ring.

type Now = { kind: "rang"; wire: number } | { kind: "pair"; a: number; b: number; lag: number } | null

/** A point of a string under the mouse or tapped, and where it is drawn. */
type Hot = { wire: number; step: number; spot: Rect }

/** Two shapes go together at a step when both are off the usual by much and differ by little (in spreads). */
const together = (p: number, q: number) => Math.min(Math.abs(p), Math.abs(q)) > 0.35 && p * q > 0 && Math.abs(p - q) < 0.8

export function StringsChart({
  data,
  scene,
  acts,
  playing,
  plot,
  onSay,
  onTouch,
}: {
  data: Strings
  scene: StringScene
  /** Counts the presses of the scene bar's own button: lays the best match over, at its best shift. */
  acts: number
  playing: boolean
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { lines } = scene
  const small = plot.height < 330 || plot.width < 600
  const size = small ? 12 : 14
  const names = React.useMemo(() => lines.map((l) => displayValue(l.id)), [lines])
  const room = Math.min(plot.width * 0.24, Math.max(...names.map((n) => textWidth(n, size) * 1.08)) + (small ? 24 : 48))
  const frame = React.useMemo(() => stringsFrame(plot, room), [plot, room])
  const [now, setNow] = React.useState<Now>(null)
  const [hot, setHot] = React.useState<Hot | null>(null)
  const count = data.steps.length

  const shapeAt = React.useCallback(
    (wire: number, j: number) => {
      const f = (j / (POINTS - 1)) * (count - 1)
      const k = Math.min(count - 2, Math.floor(f))
      const s = f - k
      const e = s * s * (3 - 2 * s)
      const { shape } = lines[wire]
      return shape[k] + (shape[k + 1] - shape[k]) * e
    },
    [lines, count]
  )

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: StringsEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const [accent, first, second, ink] = ["--accent", "--series-1", "--series-2", "--ink"].map(color)
      const points = (w: Wire, i: number) =>
        Array.from({ length: POINTS }, (_, j) => ({ x: e.frame.x + (j / (POINTS - 1)) * e.frame.width + w.shift.at, y: w.y.at - drawn(shapeAt(i, j)) * w.size + w.u[j] * Math.min(1, w.size / 18 + 0.25) }))
      const draw = (list: Point[]) => {
        g.beginPath()
        list.forEach((p, j) => (j ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
        g.stroke()
      }
      g.lineJoin = g.lineCap = "round"
      g.save()
      g.beginPath()
      g.rect(e.frame.x - 6, 0, e.frame.width + 14, plot.y + plot.height)
      g.clip()
      e.wires.forEach((w, i) => {
        const role = e.pair ? e.pair.indexOf(i) : -1
        const list = points(w, i)
        g.globalAlpha = w.light
        g.strokeStyle = role === 0 ? first : role === 1 ? second : now?.kind === "rang" && w.to.light > 0.3 ? accent : ink
        g.lineWidth = role >= 0 ? (small ? 2.6 : 3.6) : now?.kind === "rang" && now.wire === i ? (small ? 2.6 : 3.4) : small ? 1.5 : 2
        draw(list)
      })
      // The days on which the two go together glow.
      if (e.pair) {
        const [a, b] = e.pair
        const upper = points(e.wires[a], a)
        const off = Math.round((e.wires[a].shift.at / e.frame.width) * (POINTS - 1))
        g.strokeStyle = accent
        g.globalAlpha = 0.45
        g.lineWidth = small ? 9 : 15
        let run: Point[] = []
        const end = () => {
          if (run.length > 1) draw(run)
          run = []
        }
        upper.forEach((p, j) => {
          const k = j + off
          if (k >= 0 && k < POINTS && together(shapeAt(a, j), shapeAt(b, k))) run.push(p)
          else end()
        })
        end()
      }
      g.restore()
      // The names, beside their strings.
      e.wires.forEach((w, i) => {
        const role = e.pair ? e.pair.indexOf(i) : -1
        const slot = e.frame.height / e.wires.length
        const text = Math.min(size, Math.max(9, (role >= 0 ? size + 1 : Math.min(size, w.size * 3.2))))
        if (role < 0 && Math.min(slot, w.size * 3.6) < 8) return
        g.globalAlpha = role >= 0 ? 1 : 0.35 + 0.65 * w.light
        g.textAlign = "right"
        g.font = `${role >= 0 || (now?.kind === "rang" && now.wire === i) ? 700 : 500} ${text}px ${css.fontFamily}`
        const y = w.y.at + (role < 0 ? 0 : (role === 0 ? -1 : 1) * text * 0.8)
        const name = fitText(names[i], room - 24, text) || names[i]
        g.fillStyle = ink
        g.fillText(name, e.frame.x - 14, y)
        if (role >= 0) {
          g.fillStyle = role === 0 ? first : second
          g.beginPath()
          g.arc(e.frame.x - 7, y, 3.5, 0, 2 * Math.PI)
          g.fill()
        }
        g.textAlign = "center"
      })
      if (hot) {
        const w = e.wires[hot.wire]
        g.globalAlpha = 1
        g.fillStyle = ink
        g.beginPath()
        g.arc(e.frame.x + hot.step * e.stepWidth + w.shift.at, w.y.at - drawn(lines[hot.wire].shape[hot.step]) * w.size, 4.5, 0, 2 * Math.PI)
        g.fill()
      }
    },
    [lines, names, shapeAt, plot, room, size, small, now, hot]
  )
  const { canvasRef, engine, change, go } = useCanvas<StringsEngine>({ paint })

  /** How much every string answers to one that is plucked, and how many steps later: 0 when chance could have made the match. */
  const answers = React.useCallback(
    (wire: number) =>
      lines.map((l, i) => {
        if (i === wire) return { match: 1, lag: 0 }
        const best = bestLag(lines[wire].shape, l.shape, data.reach)
        return best.match >= data.least ? best : { match: 0, lag: 0 }
      }),
    [lines, data]
  )
  const pluck = React.useCallback(
    (e: StringsEngine, wire: number, at = 0.5) => {
      const shares = answers(wire)
      // One that moves some days later also rings later.
      shares.forEach(({ match, lag }, i) => {
        if (match > 0) e.pluckLater(Math.abs(lag) * STRINGS_MOTION.echo, i, i === wire ? at : 0.5, -1.15 * match ** 3, i === wire ? 8 : 14)
      })
      e.light(shares.map((s) => s.match))
      setNow({ kind: "rang", wire })
    },
    [answers]
  )
  const ring = React.useCallback(
    (e: StringsEngine) => {
      const [a, b] = e.pair!
      const match = Math.max(0, matchOf(lines[a].shape, lines[b].shape, e.lag))
      const k = 0.08 + (match >= data.least ? 1.1 : 0.3) * match ** 4
      e.pluck(a, 0.5, -k, 26)
      e.pluck(b, 0.5, k, 26)
      setNow({ kind: "pair", a, b, lag: e.lag })
    },
    [lines, data]
  )

  const shown = React.useRef<StringScene | null>(null)
  React.useLayoutEffect(() => {
    change((e) => {
      if (e && shown.current === scene) {
        e.frame = frame
        e.arrange()
        return e
      }
      shown.current = scene
      const next = new StringsEngine(frame, lines.length, count)
      setHot(null)
      // It opens by plucking the string with the best match, so it shows what it does.
      if (scene.best) pluck(next, scene.best.a)
      else {
        next.wires.forEach((_, i) => next.pluck(i, 0.5, -0.4, 40))
        setNow(null)
      }
      return next
    })
  }, [change, frame, scene, lines, count, pluck])

  /** Lays the best partner of the shown string over it (or the best pair of all), at the shift that fits best. */
  const layBest = () => {
    const e = engine.current
    if (!e) return
    let pair = scene.best && { ...scene.best }
    if (now) {
      const wire = now.kind === "rang" ? now.wire : now.a
      const found = lines.map((l, b) => ({ a: wire, b, ...bestLag(lines[wire].shape, l.shape, data.reach) })).filter((f) => f.b !== wire).sort((p, q) => q.match - p.match)[0]
      if (found.match >= data.least || !pair) pair = found
    }
    if (!pair) pair = { a: 0, b: 1, ...bestLag(lines[0].shape, lines[1].shape, data.reach) }
    e.light(null)
    e.lay(pair.a, pair.b)
    e.shiftTo(pair.lag)
    ring(e)
    setHot(null)
    go()
  }
  const layRef = React.useRef(layBest)
  React.useLayoutEffect(() => {
    layRef.current = layBest
  })
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    layRef.current()
  }, [acts])
  React.useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => layRef.current(), STRINGS_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [playing, scene])

  React.useEffect(() => {
    const k = t.showcaseKit
    const figure = (v: number) => formatNumber(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const span = (lag: number) => Math.abs(lag) === 1 ? (data.unit === "month" ? k.stringsOneMonth : k.stringsOneDay) : (data.unit === "month" ? k.stringsMonths : k.stringsDays).replace("{n}", String(Math.abs(lag)))
    const without = (data.unit === "day" ? k.stringsWithoutDays : k.stringsWithoutMonths) + (scene.shared ? k.stringsWithoutShared : "")
    const { best } = scene
    const lay = data.unit === "day" ? k.stringsLayDays : k.stringsLayMonths
    const far = lines.some((l) => l.shape.some(farOut)) ? [k.stringsFar] : []
    if (!now) return onSay({ lead: k.stringsLead, value: best ? names[best.a] + k.stringsAnd + names[best.b] : k.stringsNoneAtAll, note: k.stringsKey, more: [without, ...far] })
    if (now.kind === "rang") {
      const like = answers(now.wire)
        .map((s, i) => ({ ...s, i }))
        .filter(({ match, i }) => match > 0 && i !== now.wire)
        .sort((p, q) => q.match - p.match)
      const name = ({ i, lag }: { i: number; lag: number }) => names[i] + (lag === 0 ? "" : (lag > 0 ? k.stringsLate : k.stringsEarly).replace("{count}", span(lag)))
      const more = like.length > 1 ? k.stringsMore.replace("{count}", String(like.length - 1)) : ""
      return onSay({
        lead: k.stringsLike.replace("{name}", names[now.wire]),
        value: like.length ? name(like[0]) + more : k.stringsNone,
        note: like.length ? `${k.stringsMatch.replace("{value}", figure(like[0].match))}${k.stringsScale}` : lay,
        more: [without, ...far, ...(like.length ? [lay] : [])],
      })
    }
    const { a, b, lag } = now
    const match = matchOf(lines[a].shape, lines[b].shape, lag)
    const top = bestLag(lines[a].shape, lines[b].shape, data.reach)
    const both = (text: string) => text.replace("{a}", names[a]).replace("{b}", names[b])
    const near = `${k.stringsMatch.replace("{value}", figure(match))}${k.stringsScale}`
    if (match >= data.least)
      return onSay({
        lead: both(lag === 0 ? k.stringsPair : k.stringsThan),
        value: lag === 0 ? (data.unit === "day" ? k.stringsSameDay : k.stringsSameMonth) : (lag > 0 ? k.stringsBefore : k.stringsAfter).replace("{count}", span(lag)),
        note: near,
        more: [k.stringsGlow, k.stringsCause, without, ...far],
      })
    onSay({
      lead: both(lag === 0 ? k.stringsPair : k.stringsLaid).replace("{count}", span(lag)),
      value: k.stringsUnlike,
      note: near,
      more: [top.match >= data.least && top.lag !== lag ? (top.lag === 0 ? k.stringsBetterSame : k.stringsBetter).replace("{count}", span(top.lag)).replace("{value}", figure(top.match)) : k.stringsChance, without, ...far],
    })
  }, [now, names, lines, data, scene, answers, onSay])

  const spotOf = (e: StringsEngine, i: number, step: number): Rect => ({
    x: e.frame.x + step * e.stepWidth + e.wires[i].shift.at - 6,
    y: e.wires[i].y.at - drawn(lines[i].shape[step]) * e.wires[i].size - 6,
    width: 12,
    height: 12,
  })
  const find = (p: Point | null): Hot | null => {
    const e = engine.current
    if (!p || !e || p.y < e.frame.top - 10 || p.y > e.frame.top + e.frame.height + 10) return null
    const steps = (i: number) => clamp(Math.round((p.x - e.frame.x - e.wires[i].shift.at) / e.stepWidth), 0, count - 1)
    const far = (w: Wire, i: number) => (p.x < e.frame.x - 6 ? Math.abs(w.y.at - p.y) : Math.min(Math.abs(w.y.at - drawn(lines[i].shape[steps(i)]) * w.size - p.y), Math.abs(w.y.at - p.y) + 3))
    const wire = e.wires.map((w, i) => ({ i, d: far(w, i) })).sort((x, y) => x.d - y.d)[0]
    return wire.d < Math.max(24, e.frame.height / e.wires.length / 2) ? { wire: wire.i, step: steps(wire.i), spot: spotOf(e, wire.i, steps(wire.i)) } : null
  }

  /** Laid over by hand: once let go of, it slides to the days on which the two go together best. */
  const toBest = (e: StringsEngine) => {
    const [a, b] = e.pair!
    const best = bestLag(lines[a].shape, lines[b].shape, data.reach)
    if (best.match >= data.least && best.lag !== e.lag) e.shiftTo(best.lag)
    ring(e)
  }
  const taken = React.useRef<{ slid: boolean; wire: number; /** The shift, in px, when the finger was at `x`. */ base: number; x: number; y: number; /** Where the finger is now. */ at: number }>({ slid: true, wire: -1, base: 0, x: 0, y: 0, at: 0 })
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      const hit = find(p)
      if (!e) return false
      const on = e.pair ? Math.abs(p.y - e.wires[e.pair[0]].y.at) < Math.max(40, e.frame.height * 0.3) : hit !== null
      taken.current = { slid: true, wire: e.pair ? e.pair[0] : (hit?.wire ?? -1), base: e.lag * e.stepWidth, x: p.x, y: p.y, at: p.y }
      return on
    },
    onDrag: (p) => {
      const e = engine.current!
      const own = taken.current
      own.at = p.y
      if (e.pair) {
        const [dx, dy] = [p.x - own.x, p.y - own.y]
        // Pulled off upwards or downwards, the string is in the hand again.
        if (Math.abs(dy) > e.frame.height * 0.3 && Math.abs(dy) > Math.abs(dx) * 1.6) {
          e.part()
          e.hold(own.wire, p.y)
          setNow(null)
        } else {
          const px = clamp(own.base + dx, -(data.reach + 0.4) * e.stepWidth, (data.reach + 0.4) * e.stepWidth)
          e.slideTo(px)
          const lag = Math.round(px / e.stepWidth)
          if (lag !== e.lag) {
            e.shiftTo(lag)
            taken.current.slid = true
            ring(e)
          }
        }
        return go()
      }
      e.hold(own.wire, p.y)
      const slot = e.frame.height / e.wires.length
      const near = e.wires.map((w, i) => ({ i, d: Math.abs(w.to.y - p.y) })).filter((w) => w.i !== own.wire).sort((x, y) => x.d - y.d)[0]
      if (near.d < Math.min(18, slot * 0.35) && Math.abs(p.y - own.y) > slot * 0.6) {
        e.drop()
        e.light(null)
        e.lay(own.wire, near.i)
        taken.current = { ...own, slid: false, base: 0, x: p.x, y: p.y, at: p.y }
        ring(e)
      }
      go()
    },
    onDrop: () => {
      const e = engine.current
      if (!e) return
      const own = taken.current
      // Let go of between two strings, it goes to the nearer one.
      if (!e.pair && own.wire >= 0 && Math.abs(own.at - own.y) > (e.frame.height / e.wires.length) * 0.6) {
        const near = e.wires.map((w, i) => ({ i, d: Math.abs(w.to.y - own.at) })).filter((w) => w.i !== own.wire).sort((x, y) => x.d - y.d)[0]
        e.drop()
        e.light(null)
        e.lay(own.wire, near.i)
        own.slid = false
      } else e.drop()
      if (e.pair && !own.slid) toBest(e)
      go()
    },
    onTap: (p) => {
      const e = engine.current
      const hit = find(p)
      if (!e) return
      if (e.pair) {
        e.part()
        setNow(null)
      }
      if (hit) pluck(e, hit.wire, clamp((p.x - e.frame.x) / e.frame.width, 0.08, 0.92))
      else {
        e.light(null)
        setNow(null)
      }
      setHot(p.mouse || !hit ? null : hit)
      go()
    },
    onHover: (p) => {
      const hit = p && p.x >= frame.x - 6 ? find(p) : null
      setHot((h) => (h?.wire === hit?.wire && h?.step === hit?.step ? h : hit))
    },
    onTouch,
  })

  const every = Math.max(1, data.unit === "day" ? 7 * Math.ceil(count / (small ? 28 : 56)) : Math.ceil(count / (small ? 4 : 8)))
  const line = hot && lines[hot.wire]
  const spot = hot?.spot
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {data.steps.map((s, i) =>
              i % every === 0 && i < count - every * 0.5 ? (
                <text key={s} x={frame.x + (i / (count - 1)) * frame.width} y={plot.y + plot.height - 8} textAnchor="middle" className="fill-ink-muted text-caption select-none">
                  {stepLabel(s)}
                </text>
              ) : null
            )}
            {hot && line && spot && (
              <RowsTooltip
                title={`${names[hot.wire]} · ${stepLabel(data.steps[hot.step])}`}
                rows={[
                  { label: t.showcase.measureTitle, value: measure.full(line.values[hot.step]) },
                  ...(line.usual[hot.step] > 0 ? [{ label: t.showcaseKit.stringsUsual, value: formatDelta(line.values[hot.step] / line.usual[hot.step] - 1, { maximumFractionDigits: 0 }).text }] : []),
                ]}
                box={spot}
                plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-strings={scene.id} {...handlers} />
      </Overlay>
      {/* The strings for the keyboard and a screen reader. */}
      <KeyList>
        {lines.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              aria-pressed={now?.kind === "rang" && now.wire === i}
              onClick={() => {
                const e = engine.current
                if (!e) return
                onTouch()
                if (e.pair) e.part()
                pluck(e, i)
                go()
              }}
            >
              {t.showcaseKit.stringsLike.replace("{name}", names[i])}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
