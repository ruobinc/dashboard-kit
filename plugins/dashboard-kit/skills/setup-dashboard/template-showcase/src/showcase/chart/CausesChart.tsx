import * as React from "react"

import { t } from "@/i18n"

import { mainParts, openingThing, without, type Causes, type CausesScene } from "../data/causes"
import { displayValue, measure, signed } from "../format"
import { CAUSES_MOTION } from "../looks"
import { recipe } from "../recipe"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChips } from "./canvasText"
import { causesFrame, type CausesFrame, type Hit, type Item } from "./causesEngine"
import { drawField, type CausesInk } from "./causesPaint"
import { HopsEngine } from "./hopsEngine"
import { drawHops } from "./hopsPaint"
import { JackboxEngine } from "./jackboxEngine"
import { drawJackbox } from "./jackboxPaint"
import type { Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The chart of the two layouts that say what one thing's change is made of. Every thing stands by its change;
// a press opens one, and its parts jump out of a box (jackbox) or are the hops from where it was to where it
// is (hops). A part can be taken out: "if it had stayed the same". What is real always stands beside it.

type Engine = JackboxEngine | HopsEngine
const make = (kind: "jackbox" | "hops", frame: CausesFrame, items: readonly Item[]): Engine => (kind === "jackbox" ? new JackboxEngine(frame, items) : new HopsEngine(frame, items))
const change = (v: number) => signed(v, measure.full(Math.abs(v)))

/** What the hand does while it holds a head or the ball, for the headline. */
type Hand = { part: number; value: number } | { hops: number }

export function CausesChart({
  kind,
  data,
  scene,
  opens,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  kind: "jackbox" | "hops"
  data: Causes
  scene: CausesScene
  /** Whether it opens a thing by itself: when the screen opens and while it plays, never because a tab was chosen. */
  opens: boolean
  /** Counts the presses of the scene bar's own button: the next thing opens. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const { things } = scene
  const small = plot.width < 600 || plot.height < 330
  const frame = React.useMemo(() => causesFrame(plot, small, things.length), [plot, small, things])
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const [open, setOpen] = React.useState<{ thing: number; out: readonly number[] } | null>(null)
  const [hand, setHand] = React.useState<Hand | null>(null)
  const [hot, setHot] = React.useState<(Hit & { spot: Rect }) | null>(null)
  const chips = React.useMemo(() => {
    if (!open) return []
    const back = open.out.map((i) => ({ text: `+ ${displayValue(things[open.thing].parts[i].id)}`, color: things[open.thing].parts[i].color as number | null }))
    return chipRow([...back, { text: t.showcaseKit.causesBack, color: null }], frame.chips, small ? 11 : 14)
  }, [open, things, frame, small])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: Engine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const good = recipe.data.measure.good !== "down"
      const ink: CausesInk = { css, color, up: color(good ? "--positive" : "--negative"), down: color(good ? "--negative" : "--positive"), change, small }
      const parts = e.thing === null ? [] : things[e.thing].parts
      const part = hot?.kind === "part" ? hot.index : null
      if (e.thing !== null && e instanceof JackboxEngine) drawJackbox(g, e, parts, part, ink)
      if (e.thing !== null && e instanceof HopsEngine) drawHops(g, e, parts, things[e.thing].written, part, ink)
      drawField(g, e, things, names, hot?.kind === "thing" ? hot.index : null, ink)
      drawChips(g, css, chips, small ? 11 : 14)
    },
    [things, names, small, hot, chips]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<Engine>({ paint })

  React.useLayoutEffect(() => {
    set((e) => {
      if (e) {
        e.resize(frame)
        return e
      }
      return make(kind, frame, things)
    })
  }, [set, kind, frame, things])

  const tell = React.useCallback(() => {
    const e = engine.current
    if (e) setOpen(e.thing === null ? null : { thing: e.thing, out: [...e.out] })
    setHand(null)
    setHot(null)
    go()
  }, [engine, go])
  const show = React.useCallback(
    (thing: number | null) => {
      const e = engine.current
      if (thing === null) e?.close()
      else e?.open(thing)
      tell()
    },
    [engine, tell]
  )
  const toggle = React.useCallback(
    (part: number) => {
      engine.current?.toggle(part)
      tell()
    },
    [engine, tell]
  )

  const touched = React.useRef(false)
  const [asked] = React.useState(opens)
  React.useEffect(() => {
    if (!asked) return
    const id = window.setTimeout(() => {
      if (!touched.current) show(openingThing(things, data.change))
    }, CAUSES_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [asked, things, data, show])
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    touched.current = true
    // The next one by its change; from the field, the one the screen would open on.
    const at = engine.current?.thing ?? null
    show(at === null ? openingThing(things, data.change) : (at + 1) % things.length)
  }, [acts, engine, things, data, show])

  React.useEffect(() => {
    const k = t.showcaseKit
    const title = t.showcase.measureTitle
    if (!open) {
      const down = data.change < 0
      const count = down ? scene.of - scene.rose : scene.rose
      return onSay({ lead: k.causesAll.replace("{measure}", title), value: change(data.change), note: `${(down ? k.causesFell : k.causesRose).replace("{count}", String(count)).replace("{all}", String(scene.of))} · ${k.causesKey}` })
    }
    const thing = things[open.thing]
    const name = names[open.thing]
    const part = (i: number) => displayValue(thing.parts[i].id)
    const real = k.causesReal.replace("{value}", change(thing.written))
    if (hand && "part" in hand) {
      const rest = without(thing, new Set([...open.out, hand.part]))
      return onSay({ lead: k.causesIf.replace("{part}", part(hand.part)).replace("{value}", change(hand.value)).replace("{name}", name), value: change(rest + hand.value), note: real })
    }
    if (hand && "hops" in hand) {
      const way = thing.parts.map((_, i) => i).filter((i) => !open.out.includes(i)).slice(0, hand.hops)
      return onSay({ lead: hand.hops === 0 ? k.causesStart.replace("{name}", name) : k.causesUpTo.replace("{name}", name).replace("{part}", part(way.at(-1)!)), value: change(way.reduce((s, i) => s + thing.parts[i].written, 0)), note: real })
    }
    if (open.out.length > 0)
      return onSay({ lead: k.causesSame.replace("{parts}", open.out.map(part).join(k.knockoutAnd)).replace("{name}", name), value: change(without(thing, new Set(open.out))), note: `${real} · ${kind === "hops" ? k.hopsPutBack : k.jackboxPutBack}` })
    const lead = k.causesLead.replace("{measure}", title).replace("{name}", name)
    if (thing.parts.length === 0) return onSay({ lead, value: change(0), note: k.causesNone })
    const { most, against } = mainParts(thing)
    const say = (text: string, i: number) => text.replace("{part}", part(i)).replace("{value}", change(thing.parts[i].written))
    onSay({ lead, value: change(thing.written), note: [say(k.causesMost, most), ...(against === null ? [] : [say(k.causesAgainst, against)]), kind === "hops" ? k.hopsKey : k.jackboxKey].join(" · ") })
  }, [kind, open, hand, things, names, scene, data, onSay])

  const spotOf = (e: Engine, hit: Hit): Rect => {
    if (hit.kind === "thing") {
      const b = e.bodies[hit.index]
      return { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r }
    }
    if (e instanceof JackboxEngine) {
      const h = e.head(hit.index)
      return { x: h.x - e.radius, y: h.y - e.radius, width: 2 * e.radius, height: 2 * e.radius }
    }
    const { from, to, top } = e.arch(hit.index)
    return { x: Math.min(from, to), y: e.line - Math.max(0, top), width: Math.abs(to - from), height: Math.abs(top) }
  }
  const over = (p: { x: number; y: number }, e: Engine) => (e instanceof HopsEngine && e.onBall(p) ? null : e.at(p))
  /** What was taken: a head, with where it stood, or the ball. */
  const taken = React.useRef<{ part: number; at: number } | "ball" | null>(null)
  const handlers = usePress({
    take: (p) => {
      touched.current = true
      const e = engine.current
      taken.current = null
      if (!e || chipAt(chips, p)) return true
      if (e instanceof HopsEngine) {
        if (e.onBall(p)) taken.current = "ball"
        return taken.current !== null
      }
      const hit = e.at(p)
      if (hit?.kind === "part") taken.current = { part: hit.index, at: e.heads[hit.index].at }
      return hit !== null
    },
    onDrag: (p) => {
      const e = engine.current
      if (!e || taken.current === null) return
      if (taken.current === "ball" && e instanceof HopsEngine) {
        e.follow(p)
        setHand({ hops: Math.round(e.done) })
      } else if (taken.current !== "ball" && e instanceof JackboxEngine) {
        const { part, at } = taken.current
        e.push(part, at, p.y - p.from.y)
        setHand({ part, value: Math.round(e.heads[part].at) })
      }
      go()
    },
    onDrop: (p, cancelled) => {
      const e = engine.current
      if (!e || taken.current === null || !p.moved) return
      e.release(cancelled)
      tell()
    },
    onTap: (p) => {
      const e = engine.current
      if (!e) return
      const chip = chipAt(chips, p)
      if (chip && open) {
        const part = open.out[chips.indexOf(chip)]
        return part === undefined ? show(null) : toggle(part)
      }
      if (taken.current === "ball" && e instanceof HopsEngine) {
        e.again()
        return tell()
      }
      const hit = e.at(p)
      if (hit) return hit.kind === "thing" ? show(hit.index) : toggle(hit.index)
      setHot(null)
    },
    onHover: (p) => {
      const e = engine.current
      const hit = p && e ? over(p, e) : null
      setHot((h) => (hit === null || !e ? null : h?.kind === hit.kind && h.index === hit.index ? h : { ...hit, spot: spotOf(e, hit) }))
    },
    onStep,
    onTouch,
  })

  const card = hot && (hot.kind === "thing" ? { name: names[hot.index], ...things[hot.index] } : open && things[open.thing].parts[hot.index] ? { name: displayValue(things[open.thing].parts[hot.index].id), ...things[open.thing].parts[hot.index] } : null)
  const press = (act: () => void) => () => {
    onTouch()
    touched.current = true
    act()
  }
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && card && (
              <RowsTooltip
                title={card.name}
                rows={[
                  { label: t.showcaseKit.causesChange, value: change(card.written) },
                  { label: t.showcaseKit.causesWas, value: measure.full(card.was) },
                  { label: t.showcaseKit.causesNow, value: measure.full(card.now) },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-pointer touch-none" aria-hidden="true" data-jackbox={kind === "jackbox" ? scene.id : undefined} data-hops={kind === "hops" ? scene.id : undefined} {...handlers} />
      </Overlay>
      {/* The things, and the open one's parts, for the keyboard and a screen reader. */}
      {open && (
        <ul className="sr-only">
          {things[open.thing].parts.map((o, i) => (
            <li key={o.id}>
              <button type="button" aria-pressed={!open.out.includes(i)} onClick={press(() => toggle(i))}>
                {displayValue(o.id)}: {change(o.written)}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={press(() => show(null))}>
              {t.showcaseKit.causesBack}
            </button>
          </li>
        </ul>
      )}
      <ul className="sr-only">
        {things.map((o, i) => (
          <li key={o.id}>
            <button type="button" aria-pressed={open?.thing === i} onClick={press(() => show(i))}>
              {names[i]}: {change(o.written)}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
