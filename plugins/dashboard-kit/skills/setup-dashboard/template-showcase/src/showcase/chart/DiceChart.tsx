import * as React from "react"

import { formatPercent, t } from "@/i18n"

import { partner, sameWhole, STRONG, type Dice, type Side } from "../data/dice"
import { displayValue } from "../format"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { disc, stroke, write, type CausesInk } from "./causesPaint"
import { axisScale } from "./axisScale"
import { DiceEngine, INSET, type Face } from "./diceEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { propertyValue, sideName } from "./properties"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The dice layout's chart: every thing a dot in a box. One face shows two of its properties; roll the box and
// another one comes to the front, with every dot on its way there. The scene bar names the property across.

/** The middle slope between all pairs of points: a far-out one does not turn the line. */
function trend(x: readonly number[], y: readonly number[]): (v: number) => number {
  const middle = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)]
  const slopes = x.flatMap((a, i) => x.slice(i + 1).flatMap((b, j) => (a === b ? [] : [(y[i + 1 + j] - y[i]) / (b - a)])))
  const slope = slopes.length ? middle(slopes) : 0
  const base = middle(y.map((v, i) => v - slope * x[i]))
  return (v) => base + slope * v
}

/** The name on an axis; when its ends lie close it says how close, as the dots fill the face all the same. */
function axisName(s: Side, room: number, size: number) {
  const name = sideName(s)
  const apart = s.kind === "growth" || s.low <= 0 ? 1 : s.high / s.low - 1
  const full = t.showcaseKit.diceNear.replace("{name}", name).replace("{share}", formatPercent(apart, { maximumFractionDigits: 0 }))
  return fitText(`${apart < 0.1 && textWidth(full, size) * 1.1 < room ? full : name} →`, room, size)
}

export function DiceChart({
  data,
  scene,
  opens,
  onScene,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Dice
  /** The side that is across. */
  scene: number
  /** Whether the box rolls onto its first face, when the screen opens. */
  opens: boolean
  /** The hand rolled another one across. */
  onScene: (scene: number) => void
  /** Counts the presses of the scene bar's own button: the box rolls upwards. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { things, sides, pairs } = data
  const small = plot.width < 600 || plot.height < 330
  const size = small ? 12 : 16
  const frame = React.useMemo(() => {
    const [left, foot, edge] = small ? [30, 26, 8] : [48, 44, 14]
    const deep = small ? 6 : 12
    const [width, height] = [plot.width - left - edge - deep, plot.height - foot - 6 - deep]
    // Not wider than a box may look.
    const wide = Math.min(width, height * 2.8)
    return { small, face: { x: plot.x + left + (width - wide) / 2, y: plot.y + 4 + deep, width: wide, height }, deep }
  }, [plot, small])
  const scales = React.useMemo(() => sides.map((s) => axisScale(s.values)), [sides])
  const places = React.useMemo(() => sides.map((s, i) => s.values.map((v) => scales[i].place(v) * 2 - 1)), [sides, scales])
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const radii = React.useMemo(() => {
    const most = Math.max(...things.map((o) => o.now))
    const [low, more] = small ? [2.5, 6.5] : [5, Math.min(22, 105 / Math.sqrt(things.length))]
    return things.map((o) => low + Math.sqrt(o.now / most) * more)
  }, [things, small])
  const [face, setFace] = React.useState<Face>(() => ({ x: scene, y: partner(data, scene) }))
  const [chosen, setChosen] = React.useState<number | null>(null)
  const [over, setHot] = React.useState<{ thing: number; spot: Rect; on: string } | null>(null)
  /** A card belongs to the face it was opened on. */
  const on = `${scene} ${acts} ${face.x} ${face.y}`
  const hot = over?.on === on ? over : null

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: DiceEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const ink: CausesInk = { css, color, up: "", down: "", change: () => "", small }
      const { turn, seen } = e
      const muted = color("--ink-muted")
      for (const [a, b] of e.edges()) {
        g.globalAlpha = turn ? 0.35 + 0.25 * ((a.depth + b.depth) / 2 + 1) : 0.45
        stroke(g, [a, b], muted, a.depth + b.depth > 0 ? 1.8 : 1.1)
      }
      // At rest the box still shows a little of its top and side: something that can be rolled.
      const { x: left, y: top, width: across0, height: down } = e.frame.face
      const { deep } = e.frame
      g.globalAlpha = 0.4 * Math.max(0, 1 - 5 * seen)
      const right = left + across0
      stroke(g, [{ x: left, y: top }, { x: left + deep, y: top - deep }, { x: right + deep, y: top - deep }, { x: right + deep, y: top + down - deep }, { x: right, y: top + down }], muted, 1.1)
      stroke(g, [{ x: right, y: top }, { x: right + deep, y: top - deep }], muted, 1.1)
      g.globalAlpha = 1
      const pair = pairs[e.face.x][e.face.y]
      if (!turn && pair.clear) {
        const line = trend(places[e.face.x], places[e.face.y])
        // Only as far as it stays on the face.
        const points = Array.from({ length: 41 }, (_, i) => -1 + i / 20).filter((v) => Math.abs(line(v)) <= 1)
        g.globalAlpha = 0.7
        if (points.length > 1) stroke(g, [points[0], points.at(-1)!].map((v) => e.project(v * 0.9, line(v) * 0.9, 0)), color("--ink"), small ? 1.5 : 2.2, [2, 8])
        g.globalAlpha = 1
      }
      const spots = things.map((_, i) => e.thing(i))
      const order = things.map((_, i) => i).sort((a, b) => Number(a === chosen) - Number(b === chosen) || spots[a].depth - spots[b].depth || radii[b] - radii[a])
      const focus = hot?.thing ?? chosen
      for (const i of order) {
        const p = spots[i]
        const r = radii[i] * p.scale
        disc(g, p.x, p.y, r + 1.2, color("--stage"))
        g.globalAlpha = focus !== null && focus !== i ? 0.4 : 0.92 - (turn ? 0.3 * Math.max(0, -p.depth) : 0)
        disc(g, p.x, p.y, r, color(`--series-${(data.roots.length ? things[i].root : 0) + 1}`))
        g.globalAlpha = 1
      }
      if (chosen !== null) {
        g.beginPath()
        g.arc(spots[chosen].x, spots[chosen].y, radii[chosen] * spots[chosen].scale + 4, 0, 2 * Math.PI)
        g.strokeStyle = color("--ink")
        g.lineWidth = 2
        g.stroke()
      }
      // The names of the ends, and of the chosen one all the way.
      const outer = turn ? [] : [e.face.x, e.face.y].flatMap((s) => [places[s].indexOf(1), places[s].indexOf(-1)])
      const letters = small ? 10 : 13
      const { face: box } = e.frame
      const taken: Rect[] = []
      for (const i of [...new Set([...(chosen === null ? [] : [chosen]), ...outer])]) {
        const p = spots[i]
        const wide = textWidth(names[i], letters) * 1.08
        const off = radii[i] + 6
        for (const [x, y] of [[p.x + off, p.y], [p.x - off - wide, p.y], [p.x - wide / 2, p.y - off - letters / 2], [p.x - wide / 2, p.y + off + letters / 2]]) {
          const at = { x, y: y - letters * 0.65, width: wide, height: letters * 1.3 }
          const free = (o: Rect) => at.x > o.x + o.width || o.x > at.x + at.width || at.y > o.y + o.height || o.y > at.y + at.height
          if (at.x < box.x + 2 || at.x + wide > box.x + box.width - 2 || at.y < box.y || at.y + at.height > box.y + box.height) continue
          if (!taken.every(free) || (i !== chosen && !spots.every((o, j) => j === i || free({ x: o.x - radii[j], y: o.y - radii[j], width: 2 * radii[j], height: 2 * radii[j] })))) continue
          taken.push(at)
          write(g, ink, names[i], x, y, letters, color("--ink"), { align: "left", halo: true, weight: i === chosen ? 700 : 500 })
          break
        }
      }
      // What lies across and up; a new one fades in as it comes to the front.
      /** Marks at even steps of the value, closer where the scale is drawn together, and round values between the ends. `at`: along the axis, in px. */
      const marks = (side: number, long: number, taken: { from: number; to: number }[], letters: number, mark: (at: number) => void, word: (text: string, at: number) => void) => {
        const scale = scales[side]
        if (!scale.uneven) return
        // The dots stand a little inside the ends of the face, and so do the marks.
        const along = (place: number) => ((place * 2 - 1) * INSET + 1) * 0.5 * long
        for (const place of scale.steps) mark(along(place))
        // One for each half, where it finds room.
        for (const half of scale.round)
          for (const { value, place } of half) {
            const text = propertyValue(sides[side], value)
            const reach = (textWidth(text, letters) * 1.08) / 2 + 4
            const at = along(place)
            if (taken.some((o) => at + reach > o.from && at - reach < o.to)) continue
            taken.push({ from: at - reach, to: at + reach })
            word(text, at)
            break
          }
      }
      const foot = box.y + box.height + size * (small ? 0.95 : 1.2)
      /** What the name and the two ends of an axis take of it. */
      const ends = (long: number, name: string, low: string, high: string, letters: number) => {
        const [n, l, h] = [textWidth(name, size) * 0.56, textWidth(low, letters) * 1.08, textWidth(high, letters) * 1.08]
        return [{ from: long / 2 - n, to: long / 2 + n }, { from: 0, to: l }, { from: long - h, to: long }]
      }
      const across = (side: number, alpha: number) => {
        if (alpha <= 0) return
        const s = sides[side]
        g.globalAlpha = alpha
        const [low, high] = [s.low, s.high].map((v) => propertyValue(s, v))
        const letters = small ? 10 : 13
        const name = axisName(s, box.width - 2 * Math.max(textWidth(low, letters), textWidth(high, letters)) - 24, size)
        write(g, ink, name, box.x + box.width / 2, foot, size, color("--ink"))
        marks(side, box.width, ends(box.width, name, low, high, letters), small ? 9 : 12, (at) => stroke(g, [{ x: box.x + at, y: box.y + box.height }, { x: box.x + at, y: box.y + box.height - (small ? 4 : 6) }], muted, 1.2), (text, at) => write(g, ink, text, box.x + at, foot, small ? 9 : 12, muted, { weight: 500 }))
        write(g, ink, low, box.x, foot, small ? 10 : 13, muted, { align: "left", weight: 500 })
        write(g, ink, high, box.x + box.width, foot, small ? 10 : 13, muted, { align: "right", weight: 500 })
      }
      const upward = (side: number, alpha: number) => {
        if (alpha <= 0) return
        const s = sides[side]
        g.globalAlpha = alpha
        g.save()
        g.translate(box.x - size * (small ? 0.95 : 1.2), box.y + box.height / 2)
        g.rotate(-Math.PI / 2)
        const [low, high] = [s.low, s.high].map((v) => propertyValue(s, v))
        const letters = small ? 10 : 13
        const room = box.height - 2 * Math.max(textWidth(low, letters), textWidth(high, letters)) - 24
        const name = axisName(s, room, size)
        write(g, ink, name, 0, 0, size, color("--ink"))
        const edge = size * (small ? 0.95 : 1.2)
        marks(side, box.height, ends(box.height, name, low, high, letters), small ? 9 : 12, (at) => stroke(g, [{ x: at - box.height / 2, y: edge }, { x: at - box.height / 2, y: edge + (small ? 4 : 6) }], muted, 1.2), (text, at) => write(g, ink, text, at - box.height / 2, 0, small ? 9 : 12, muted, { weight: 500 }))
        write(g, ink, low, -box.height / 2, 0, letters, muted, { align: "left", weight: 500 })
        write(g, ink, high, box.height / 2, 0, letters, muted, { align: "right", weight: 500 })
        g.restore()
      }
      const [old, fresh] = [1 - 1.6 * seen, 1.6 * seen - 0.6]
      across(e.face.x, turn?.axis === "x" ? old : 1)
      upward(e.face.y, turn?.axis === "y" ? old : 1)
      if (turn) (turn.axis === "x" ? across : upward)(turn.to, fresh)
      g.globalAlpha = 1
    },
    [things, sides, pairs, places, scales, names, radii, data, chosen, hot, size, small]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<DiceEngine>({ paint })

  // The engine lives longer than a render: it calls the newest one.
  const stands = React.useRef<(face: Face) => void>(() => {})
  React.useLayoutEffect(() => {
    stands.current = (next) => {
      setFace(next)
      if (next.x !== scene) onScene(next.x)
    }
  })
  // It opens a face away from the one it comes to rest on.
  const [first] = React.useState(() => ({ rest: face, from: opens ? { ...face, x: partner(data, face.y, face.x) } : face }))
  React.useLayoutEffect(() => {
    set((e) => {
      if (!e) {
        const made = new DiceEngine(places, first.from, frame, (next) => stands.current(next))
        made.show(first.rest)
        return made
      }
      e.resize(frame)
      return e
    })
  }, [set, places, first, frame])

  const seen = React.useRef(scene)
  React.useEffect(() => {
    if (seen.current === scene) return
    seen.current = scene
    if (!engine.current || engine.current.face.x === scene) return
    // The height stays as it is; when it is what comes across, the two change places.
    const { x, y } = engine.current.face
    engine.current.show({ x: scene, y: y === scene ? x : y })
    go()
  }, [scene, data, engine, go])

  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    engine.current?.roll("y")
    go()
  }, [acts, engine, go])

  React.useEffect(() => {
    const k = t.showcaseKit
    const [a, b] = [sides[face.x], sides[face.y]]
    const { match, clear, within, upper, both } = pairs[face.x][face.y]
    const [x, y] = [sideName(a), sideName(b)]
    const fill = (text: string) => text.replaceAll("{x}", x).replaceAll("{y}", y)
    const half = fill(k.diceHalf).replace("{count}", String(upper)).replace("{both}", String(both))
    // What would make the headline misread comes first; the count then waits with the rest.
    const care = !clear ? null : sameWhole(a, b) ? k.diceWhole : within ? null : k.diceColors
    onSay({
      lead: fill(k.diceLead),
      value: !clear ? k.diceNone : Math.abs(match) < STRONG ? (match > 0 ? k.diceWithLoose : k.diceAgainstLoose) : match > 0 ? k.diceWith : k.diceAgainst,
      note: care ?? half,
      more: [...(care ? [half] : []), k.diceUpper, ...(clear ? [k.diceCause] : []), ...(scales[face.x].uneven || scales[face.y].uneven ? [k.diceUneven] : []), k.diceKey],
    })
  }, [sides, scales, pairs, face, onSay])

  const at = (p: { x: number; y: number }) => {
    const e = engine.current
    if (!e || e.turn) return null
    let best: { i: number; off: number } | null = null
    things.forEach((_, i) => {
      const o = e.thing(i)
      const off = Math.hypot(p.x - o.x, p.y - o.y) - radii[i]
      if (off < 9 && (!best || off < best.off)) best = { i, off }
    })
    return best === null ? null : (best as { i: number }).i
  }
  const spot = (i: number) => {
    const o = engine.current!.thing(i)
    return { x: o.x - radii[i], y: o.y - radii[i], width: 2 * radii[i], height: 2 * radii[i] }
  }
  const handlers = usePress({
    take: () => true,
    onDrag: (p) => {
      const e = engine.current
      if (!e) return
      if (!e.held) {
        e.grab()
        setHot(null)
      }
      e.drag(p.x - p.from.x, p.y - p.from.y)
      go()
    },
    onDrop: (p, cancelled) => {
      if (!p.moved) return
      engine.current?.drop(cancelled)
      go()
    },
    onTap: (p) => {
      const i = at(p)
      setChosen(i === chosen ? null : i)
      setHot(i === null ? null : { thing: i, spot: spot(i), on })
    },
    onHover: (p) => {
      const i = p ? at(p) : null
      setHot((h) => (i === null ? null : h?.thing === i && h.on === on ? h : { thing: i, spot: spot(i), on }))
    },
    onTouch,
  })

  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && <RowsTooltip title={names[hot.thing]} rows={sides.map((s) => ({ label: sideName(s), value: propertyValue(s, s.values[hot.thing]) }))} box={hot.spot} plot={plot} />}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-dice={`${sides[face.x].id} ${sides[face.y].id}`} {...handlers} />
      </Overlay>
      {/* The things on this face, for the keyboard and a screen reader. */}
      <KeyList>
        {things.map((o, i) => (
          <li key={o.id}>
            <button
              type="button"
              aria-pressed={chosen === i}
              onClick={() => {
                onTouch()
                setChosen(chosen === i ? null : i)
              }}
            >
              {names[i]}: {[sides[face.x], sides[face.y]].map((s) => `${sideName(s)} ${propertyValue(s, s.values[i])}`).join(", ")}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
