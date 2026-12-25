import * as React from "react"

import { formatDelta, t } from "@/i18n"

import { closest, closestUnder, outcome, type Balloons, type BalloonScene } from "../data/balloons"
import { displayValue, measure, withPeriod } from "../format"
import { BALLOONS_MOTION } from "../looks"
import { recipe } from "../recipe"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { BalloonsEngine, balloonsFrame } from "./balloonsEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas, type Point } from "./useCanvas"
import { usePress } from "./usePress"

// The balloons layout's chart. Every thing is a balloon on a string as long as its value. Pull one up,
// let it down or hold it, and the headline says what place that would be and what it would take. All the
// others stay as they are, and what is tried is drawn apart from what is: the real string stays, dashed.

/** Just past the next one, so that the place changes. */
const PAST = 1.004
/** Where less is better (costs, returns), the way to go is down: below the next smaller one. */
const LESS = recipe.data.measure.good === "down"
const first = LESS ? closestUnder : closest

const percent = (v: number) => formatDelta(v, { maximumFractionDigits: Math.abs(v) < 0.1 ? 1 : 0 }).text.replace(/^\S\s/, "")
/** A change that is needed, rounded away from zero: what stands there is enough. */
const needed = (v: number) => {
  const parts = Math.abs(v) < 0.1 ? 1000 : 100
  return percent((Math.sign(v) * Math.ceil(Math.abs(v) * parts - 1e-9)) / parts)
}

export function BalloonsChart({
  data,
  scene,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Balloons
  scene: BalloonScene
  /** Counts the presses of the scene bar's own button: the tried one passes the next; at the end all go back. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { things } = scene
  const small = plot.width < 600 || plot.height < 330
  const shown = Math.min(things.length, Math.max(3, Math.floor(plot.width / (small ? 50 : 84))), 12)
  const frame = React.useMemo(() => balloonsFrame(plot, shown), [plot, shown])
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const [tried, setTried] = React.useState<{ thing: number; growth: number } | null>(null)
  const [hot, setHot] = React.useState<{ thing: number; spot: Rect } | null>(null)

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: BalloonsEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const [ink, muted, accent] = ["--ink", "--ink-muted", "--accent"].map(color)
      const { floor, slot } = e.frame
      const line = (from: Point, to: Point) => {
        g.beginPath()
        g.moveTo(from.x, from.y)
        g.lineTo(to.x, to.y)
        g.stroke()
      }
      const own = e.tried === null ? null : e.balloons[e.tried]
      if (own && own.growth !== 0) {
        // The others whose place it takes, or that take its place: a line at their height.
        g.setLineDash([3, 6])
        g.lineWidth = 1.6
        e.balloons.forEach((o, i) => {
          if (o === own || o.now <= Math.min(own.now, own.value) || o.now >= Math.max(own.now, own.value)) return
          g.strokeStyle = accent
          line({ x: e.x(i), y: floor - e.long(o.now) }, { x: e.x(e.tried!), y: floor - e.long(o.now) })
        })
        g.setLineDash([])
      }
      e.balloons.forEach((b, i) => {
        if (b.wait > 0) return
        const fill = color(`--series-${things[i].color + 1}`)
        const k = e.knot(i)
        const r = e.radius(i)
        const at = e.x(i)
        const x = k.x + (i === e.tried ? e.shake() : 0)
        const dim = own && i !== e.tried ? 0.75 : 1
        g.globalAlpha = dim
        g.strokeStyle = fill
        g.lineWidth = small ? 2 : 2.6
        g.beginPath()
        g.moveTo(at, floor)
        g.quadraticCurveTo(at, (floor + k.y) / 2, x, k.y)
        g.stroke()
        if (b.growth !== 0) {
          // What it really is.
          const y = floor - e.long(b.now)
          g.setLineDash([4, 5])
          g.strokeStyle = ink
          g.lineWidth = 1.5
          g.beginPath()
          g.arc(at, y - e.frame.radius * 1.14, e.frame.radius, 0, 2 * Math.PI)
          g.stroke()
          g.setLineDash([])
          line({ x: at - 9, y }, { x: at + 9, y })
        }
        g.save()
        g.translate(x, k.y)
        g.rotate(b.lean.at * 0.5)
        g.scale(1 + b.squash.at, 1 - b.squash.at)
        g.fillStyle = fill
        g.beginPath()
        g.moveTo(0, 0)
        g.bezierCurveTo(-r * 0.75, -r * 0.42, -r, -r * 0.9, -r, -r * 1.24)
        g.bezierCurveTo(-r, -r * 1.86, -r * 0.5, -r * 2.2, 0, -r * 2.2)
        g.bezierCurveTo(r * 0.5, -r * 2.2, r, -r * 1.86, r, -r * 1.24)
        g.bezierCurveTo(r, -r * 0.9, r * 0.75, -r * 0.42, 0, 0)
        g.closePath()
        g.fill()
        g.beginPath()
        g.moveTo(0, -r * 0.06)
        g.lineTo(-r * 0.13, r * 0.14)
        g.lineTo(r * 0.13, r * 0.14)
        g.fill()
        g.globalAlpha = 0.35 * dim
        g.fillStyle = "white"
        g.beginPath()
        g.ellipse(-r * 0.4, -r * 1.56, r * 0.14, r * 0.27, 0.6, 0, 2 * Math.PI)
        g.fill()
        g.globalAlpha = 1
        if (b.growth !== 0) {
          const text = percent(b.growth)
          const size = Math.min(22, 10 + r * 0.2, (r * 1.75) / Math.max(1, textWidth(text, 1) * 1.15))
          g.font = `700 ${size}px ${css.fontFamily}`
          g.fillStyle = color(`--on-series-${things[i].color + 1}`)
          g.fillText(text, 0, -r * 1.14)
        }
        g.restore()
      })
      g.strokeStyle = muted
      g.globalAlpha = 0.6
      g.lineWidth = 1.5
      line({ x: e.frame.x - slot * 0.5, y: floor }, { x: e.frame.x + (e.balloons.length - 0.5) * slot, y: floor })
      g.globalAlpha = 1
      // The names below the floor, each no wider than its place.
      const size = small ? 11 : 14
      e.balloons.forEach((_, i) => {
        const fit = Math.max(9, Math.min(size, ((slot - 6) * size) / Math.max(1, textWidth(names[i], size) * 1.08)))
        g.font = `${i === e.tried ? 700 : 500} ${fit}px ${css.fontFamily}`
        g.fillStyle = ink
        g.fillText(fitText(names[i], slot - 4, fit) || `${[...names[i]].slice(0, 3).join("")}…`, e.x(i), floor + (small ? 12 : 18))
      })
    },
    [things, names, small]
  )
  const { canvasRef, engine, change, go } = useCanvas<BalloonsEngine>({ paint })

  const seen = scene.seen ?? Infinity
  const tell = React.useCallback(() => {
    const e = engine.current
    const own = e?.tried ?? null
    const growth = own === null ? 0 : e!.balloons[own].growth
    // Whole tenths of a percent, so that the text does not change on every frame.
    const round = Math.round(growth * 1000) / 1000
    setTried((s) => (own === null || round === 0 ? null : s?.thing === own && s.growth === round ? s : { thing: own, growth: round }))
  }, [engine])

  /** The change that takes a thing just past the next one from its tried value; null at the end. */
  const pastNext = React.useCallback(
    (thing: number, growth: number) => {
      const o = outcome(things, thing, growth, data.total)
      if (LESS) return o.under && things[o.under.thing].now / PAST / things[thing].now - 1
      return o.next && (things[o.next.thing].now * PAST) / things[thing].now - 1
    },
    [things, data]
  )

  const touched = React.useRef(false)
  React.useLayoutEffect(() => {
    change((e) => {
      if (e && e.balloons.length === shown) {
        e.frame = frame
        return e
      }
      const next = new BalloonsEngine(frame, things.slice(0, shown).map((o) => o.now), seen)
      next.onChange = tell
      return next
    })
  }, [change, frame, things, shown, seen, tell])
  // It opens with the closest race: the one that needs the least change to pass does it, and goes back, so that
  // what stands there is what is.
  React.useEffect(() => {
    let id = window.setTimeout(() => {
      const e = engine.current
      const thing = first(things, shown)
      if (!e || touched.current || thing === null) return
      e.goTo(thing, pastNext(thing, 0) ?? 0)
      go()
      id = window.setTimeout(() => {
        if (touched.current) return
        e.back()
        go()
      }, BALLOONS_MOTION.show)
    }, BALLOONS_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [engine, things, shown, pastNext, go])

  const passNext = (thing: number) => {
    const e = engine.current
    if (!e) return
    touched.current = true
    const b = e.balloons[thing]
    const growth = pastNext(thing, e.tried === thing ? (b.goal ?? b.growth) : 0)
    if (growth === null) e.try(null)
    else e.goTo(thing, growth)
    setHot(null)
    tell()
    go()
  }
  const passRef = React.useRef(passNext)
  React.useLayoutEffect(() => {
    passRef.current = passNext
  })
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    passRef.current(engine.current?.tried ?? first(things, shown) ?? 0)
  }, [acts, engine, things, shown])

  React.useEffect(() => {
    const k = t.showcaseKit
    if (!tried) {
      const few = shown < things.length ? ` · ${k.balloonsTop.replace("{count}", String(shown))}` : ""
      return onSay({ lead: t.showcase.measureTitle, value: measure.full(data.total), note: k.balloonsKey + few })
    }
    const { thing, growth } = tried
    const o = outcome(things, thing, growth, data.total)
    const place = k.balloonsPlace.replace("{place}", String(o.after))
    const notes = [`${measure.short(things[thing].now)} → ${measure.short(o.value)}`]
    if (LESS) {
      if (o.under) notes.push(k.balloonsNeedUnder.replace("{name}", names[o.under.thing]).replace("{growth}", needed(o.under.growth)))
    } else if (growth > seen) notes.unshift(k.balloonsUnseen.replace("{growth}", percent(seen)))
    else if (o.next) notes.push(k.balloonsNeed.replace("{name}", names[o.next.thing]).replace("{growth}", needed(o.next.growth)))
    notes.push(k.balloonsAll.replace("{growth}", percent(o.all)))
    onSay({
      lead: k.balloonsIf.replace("{name}", names[thing]).replace("{growth}", percent(growth)),
      value: k.balloonsWould.replace("{place}", o.passed === null ? k.balloonsSame.replace("{place}", place) : (o.after < o.before ? k.balloonsPast : LESS ? k.balloonsUnder : k.balloonsBehind).replace("{name}", names[o.passed]).replace("{place}", place)),
      // That the guess goes further than anything has grown comes first.
      note: notes[0],
      more: notes.slice(1),
    })
  }, [tried, things, names, data, seen, shown, onSay])

  const spotOf = (e: BalloonsEngine, i: number): Rect => {
    const [m, r] = [e.middle(i), e.radius(i)]
    return { x: m.x - r, y: m.y - r, width: 2 * r, height: 2 * r }
  }
  const taken = React.useRef({ thing: 0, growth: 0 })
  const hold = React.useRef(0)
  const letGo = () => {
    window.clearTimeout(hold.current)
    engine.current?.letGo()
  }
  React.useEffect(() => () => window.clearTimeout(hold.current), [])
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      const thing = e?.at(p) ?? null
      if (!e || thing === null) return false
      touched.current = true
      taken.current = { thing, growth: e.balloons[thing].growth }
      e.poke(thing)
      hold.current = window.setTimeout(() => {
        e.fill(thing)
        go()
      }, BALLOONS_MOTION.hold)
      go()
      return true
    },
    onDrag: (p) => {
      const e = engine.current!
      window.clearTimeout(hold.current)
      const { thing, growth } = taken.current
      // The string follows the finger; one unit of height is one unit of the measure.
      e.pullTo(thing, growth + (p.from.y - p.y) / Math.max(1e-9, e.long(e.balloons[thing].now)), p.x)
      tell()
      go()
    },
    onDrop: () => {
      letGo()
      go()
    },
    onTap: (p) => {
      const e = engine.current
      if (!e) return
      const thing = e.at(p)
      if (thing === null) e.try(null)
      setHot(thing === null || p.mouse ? null : { thing, spot: spotOf(e, thing) })
      tell()
      go()
    },
    onHover: (p) => {
      const e = engine.current
      const thing = p && e ? e.at(p) : null
      setHot((h) => (thing === null ? null : h?.thing === thing ? h : { thing, spot: spotOf(e!, thing) }))
    },
    onTouch,
  })

  const over = hot && things[hot.thing]
  const need = hot && pastNext(hot.thing, 0)
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && over && (
              <RowsTooltip
                title={names[hot.thing]}
                rows={[
                  { label: t.showcase.measureTitle, value: measure.full(over.now) },
                  ...(over.was > 0 ? [{ label: withPeriod(t.showcase.deltaNote), value: formatDelta(over.now / over.was - 1).text }] : []),
                  ...(need !== null ? [{ label: (LESS ? t.showcaseKit.balloonsToUnder : t.showcaseKit.balloonsToPass).replace("{name}", names[hot.thing + (LESS ? 1 : -1)]), value: needed(need) }] : []),
                ]}
                box={hot.spot}
                plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-balloons={scene.id} {...handlers} />
      </Overlay>
      {/* The balloons for the keyboard and a screen reader: a press passes the next one. */}
      <KeyList>
        {things.slice(0, shown).map((o, i) => (
          <li key={o.id}>
            <button
              type="button"
              aria-pressed={tried?.thing === i}
              onClick={() => {
                onTouch()
                passNext(i)
              }}
            >
              {i + 1}. {names[i]}: {measure.full(o.now)}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
