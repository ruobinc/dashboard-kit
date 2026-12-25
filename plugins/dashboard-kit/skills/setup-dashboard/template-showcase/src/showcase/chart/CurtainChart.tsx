import * as React from "react"

import { t } from "@/i18n"

import { leading, type GridScene } from "../data/grid"
import { displayValue, measure } from "../format"
import { GRID_MOTION } from "../looks"
import { levelName } from "../plays"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChips } from "./canvasText"
import { disc, stroke, write } from "./causesPaint"
import { CurtainEngine, type Hanging } from "./curtainEngine"
import { cellRows, change, inkOf, leadText, verdictText } from "./gridWords"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The bead curtain's chart: every thing a string with a bead for each part's change since the period before.
// Where the beads of a part lie on one side, the change is common to all. Pull a string out and see what the
// others come to; press two and see where they differ.

/** So many strings out by the button, then all hang again. */
const TAKEN = 3

export function CurtainChart({
  scene,
  playing,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  scene: GridScene
  /** While the screen plays, the string that did most comes out. */
  playing: boolean
  /** Counts the presses of the scene bar's own button: one more comes out, after the third all hang again. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { things, parts } = scene
  const small = plot.width < 600 || plot.height < 330
  const upright = plot.width < 600
  const size = small ? 11 : 15
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const partNames = React.useMemo(() => parts.map((p) => displayValue(p.id)), [parts])
  const frame = React.useMemo(() => {
    const foot = small ? 26 : 38
    const top = small ? 18 : 30
    const left = upright ? 0 : Math.min(plot.width * 0.2, Math.max(...partNames.map((n) => textWidth(n, size))) * 1.1 + 28)
    const right = upright ? 0 : small ? 210 : 250
    const edge = upright ? 12 : 0
    return {
      plot,
      small,
      upright,
      strip: { x: plot.x + left + edge, y: plot.y + top, width: plot.width - left - right - 2 * edge, height: plot.height - top - foot },
      chips: { x: plot.x + 8, y: plot.y + plot.height - (small ? 24 : 30), width: plot.width - 16, height: small ? 24 : 30 },
    }
  }, [plot, small, upright, partNames, size])
  const [out, setOut] = React.useState<readonly number[]>([])
  const [picked, setPicked] = React.useState<readonly number[]>([])
  const [hot, setHot] = React.useState<{ thing: number; part: number; spot: Rect } | null>(null)
  const chips = React.useMemo(() => chipRow(out.map((i) => ({ text: `+ ${names[i]}`, color: things[i].root })), frame.chips, small ? 11 : 14), [out, names, things, frame, small])
  const left = React.useMemo(() => things.filter((_, i) => !out.includes(i)), [things, out])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: CurtainEngine, css: CSSStyleDeclaration) => {
      const ink = inkOf(css, small)
      const { color } = ink
      const k = t.showcaseKit
      const muted = color("--ink-muted")
      const { strip } = frame
      const bottom = strip.y + strip.height
      const edge = plot.x + plot.width - (small ? 12 : 24)
      const sums = parts.map((_, part) => left.reduce((s, o) => s + o.cells[part].change, 0))
      parts.forEach((_, part) => {
        const y = e.laneAt(part)
        stroke(g, [{ x: strip.x, y }, { x: strip.x + strip.width, y }], color("--panel-border"), 1.2)
        const sum = sums[part]
        const tone = sum >= 0 ? ink.up : ink.down
        const text = verdictText(left, part).split(" · ")[0]
        if (upright) {
          const top = y - e.lane * 0.42
          write(g, ink, partNames[part], strip.x, top, 12, color("--ink"), { align: "left" })
          write(g, ink, change(sum), edge, top, 12, tone, { align: "right", weight: 700, halo: true })
          write(g, ink, text, edge - textWidth(change(sum), 12) * 1.1 - 10, top, 11, muted, { align: "right", weight: 500, halo: true })
        } else {
          write(g, ink, fitText(partNames[part], strip.x - plot.x - 24, size) || partNames[part], plot.x + (small ? 12 : 24), y, size, color("--ink"), { align: "left" })
          // Low lanes have the two side by side.
          const low = e.lane < 36
          write(g, ink, change(sum), edge, low ? y : y - (small ? 7 : 10), size + (small ? 1 : 3), tone, { align: "right", weight: 700 })
          write(g, ink, text, low ? edge - Math.max(...sums.map((v) => textWidth(change(v), size + 3))) * 1.08 - 12 : edge, low ? y : y + (small ? 8 : 12), small ? 10.5 : 13, muted, { align: "right", weight: 500 })
        }
      })
      const head = plot.y + (small ? 6 : 10)
      stroke(g, [{ x: e.middle, y: head + (small ? 8 : 14) }, { x: e.middle, y: bottom }], muted, 1.4)
      write(g, ink, k.causesZero, e.middle, head, small ? 11 : 14, muted, { weight: 500 })
      write(g, ink, k.causesDown, strip.x, head, small ? 11 : 14, ink.down, { align: "left" })
      write(g, ink, k.causesUp, strip.x + strip.width, head, small ? 11 : 14, ink.up, { align: "right" })
      const tint = (s: Hanging) => color(`--series-${things[s.thing].root + 1}`)
      const held = e.held && Math.hypot(e.held.dx, e.held.dy) > 0 ? e.held.string : null
      const front = (s: Hanging) => !s.out && (picked.includes(s.thing) || hot?.thing === s.thing || held === s)
      const some = picked.length > 0 || held !== null
      const string = (s: Hanging, width: number, alpha: number) => {
        const way = [{ x: s.beads[0].x, y: Math.min(plot.y + (small ? 8 : 14), s.beads[0].y - 10) }, ...s.beads]
        g.globalAlpha = alpha
        g.beginPath()
        g.moveTo(way[0].x, way[0].y)
        for (let i = 1; i < way.length; i++) {
          const middle = (way[i - 1].y + way[i].y) / 2
          g.bezierCurveTo(way[i - 1].x, middle, way[i].x, middle, way[i].x, way[i].y)
        }
        g.strokeStyle = tint(s)
        g.lineWidth = width
        g.stroke()
        g.globalAlpha = 1
      }
      const seen = e.strings.filter((s) => !e.gone(s) && s.wait <= 0)
      const back = seen.filter((s) => !front(s))
      for (const s of back) string(s, 1.2, s.out ? 0.5 : some ? 0.05 : things.length > 14 ? 0.13 : 0.24)
      e.averages.forEach((a, part) => {
        const [x, y, half] = [e.middle + a.at, e.laneAt(part), Math.min(e.lane * 0.4, small ? 11 : 26)]
        stroke(g, [{ x, y: y - half }, { x, y: y + half }], color("--ink"), small ? 3 : 4)
      })
      for (const s of back) {
        g.globalAlpha = some && !s.out ? 0.22 : 1
        for (const b of s.beads) {
          disc(g, b.x, b.y, s.radius + 0.8, color("--stage"))
          disc(g, b.x, b.y, s.radius, tint(s))
        }
      }
      g.globalAlpha = 1
      const tags: Rect[] = []
      for (const s of seen.filter(front)) {
        string(s, small ? 2.5 : 4, 1)
        for (const b of s.beads) {
          disc(g, b.x, b.y, s.radius + 3, color("--stage"))
          disc(g, b.x, b.y, s.radius + 1.5, tint(s))
        }
        const letters = small ? 11 : 15
        const width = textWidth(names[s.thing], letters) * 1.08 + 16
        const [b] = s.beads
        let x = e.within(b.x, width / 2)
        const y = b.y - s.radius - (small ? 10 : 15)
        // Two names side by side, never one on the other.
        const other = tags.find((o) => Math.abs(o.x - x) < (o.width + width) / 2 && Math.abs(o.y - y) < letters * 1.6)
        if (other) x = e.within(other.x + ((b.x >= other.x ? 1 : -1) * (other.width + width)) / 2 + (b.x >= other.x ? 4 : -4), width / 2)
        tags.push({ x, y, width, height: letters * 1.6 })
        g.beginPath()
        g.roundRect(x - width / 2, y - letters * 0.8, width, letters * 1.6, letters * 0.8)
        g.fillStyle = tint(s)
        g.fill()
        write(g, ink, names[s.thing], x, y, letters, color(`--on-series-${things[s.thing].root + 1}`), { weight: 700 })
      }
      if (chips.length > 0) drawChips(g, css, chips, small ? 11 : 14)
      else write(g, ink, k.curtainAverage.replace("{thing}", levelName(scene)).replace("{measure}", t.showcase.measureTitle), strip.x + strip.width / 2, frame.chips.y + frame.chips.height / 2, small ? 11 : 13, muted, { weight: 500 })
    },
    [scene, things, parts, left, names, partNames, frame, plot, small, upright, size, picked, hot, chips]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<CurtainEngine>({ paint })
  React.useLayoutEffect(() => {
    set((e) => {
      if (!e) return new CurtainEngine(scene, frame)
      e.resize(frame)
      return e
    })
  }, [set, scene, frame])

  const tell = React.useCallback(() => {
    const now = engine.current?.strings.filter((s) => s.out).map((s) => s.thing) ?? []
    // In the order they came out.
    setOut((old) => [...old.filter((i) => now.includes(i)), ...now.filter((i) => !old.includes(i))])
    setPicked((old) => old.filter((i) => !now.includes(i)))
    setHot(null)
    go()
  }, [engine, go])
  const hang = React.useCallback(
    (list: readonly number[]) => {
      const e = engine.current
      if (!e) return
      list.forEach((i) => e.hang(i))
      tell()
    },
    [engine, tell]
  )
  /** The hanging one that did most to the part that moved most. */
  const takeOne = React.useCallback(() => {
    const e = engine.current
    if (!e || e.hanging.length <= 2) return
    const part = leading(parts)
    const way = Math.sign(parts[part].change) || 1
    const most = e.hanging.map((s) => s.thing).sort((a, b) => (things[b].cells[part].change - things[a].cells[part].change) * way)[0]
    e.take(most)
    tell()
  }, [engine, things, parts, tell])

  const next = React.useCallback(() => {
    const e = engine.current
    if (!e) return
    const gone = e.strings.filter((s) => s.out).map((s) => s.thing)
    if (gone.length < Math.min(TAKEN, things.length - 2)) return takeOne()
    gone.forEach((i) => e.hang(i))
    tell()
  }, [engine, things, takeOne, tell])
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    next()
  }, [acts, next])
  React.useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(takeOne, GRID_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [playing, takeOne])

  React.useEffect(() => {
    const k = t.showcaseKit
    const over = (list: readonly number[], part: number) => list.reduce((s, i) => s + things[i].cells[part].change, 0)
    if (out.length > 0) {
      // The part that they moved most.
      const part = leading(parts.map((p, i) => ({ id: p.id, change: over(out, i) })))
      const whom = out.length > 2 ? k.curtainMany.replace("{count}", String(out.length)) : out.map((i) => names[i]).join(k.knockoutAnd)
      return onSay({ lead: k.curtainOut.replace("{names}", whom).replace("{part}", partNames[part]), value: change(left.reduce((s, o) => s + o.cells[part].change, 0)), note: `${k.curtainWas.replace("{value}", change(parts[part].change)).replace("{names}", whom).replace("{own}", change(Math.round(parts[part].change) - Math.round(left.reduce((s, o) => s + o.cells[part].change, 0))))}`, more: [verdictText(left, part), k.curtainBack] })
    }
    if (picked.length === 2) {
      const [a, b] = picked
      const part = leading(parts.map((p, i) => ({ id: p.id, change: things[a].cells[i].change - things[b].cells[i].change })))
      const [first, second] = [a, b].map((i) => change(things[i].cells[part].change))
      return onSay({ lead: k.curtainDiffer.replace("{a}", names[a]).replace("{b}", names[b]).replace("{part}", partNames[part]), value: measure.full(Math.abs(things[a].cells[part].change - things[b].cells[part].change)), note: k.curtainPair.replace("{a}", names[a]).replace("{b}", names[b]).replace("{first}", first).replace("{second}", second) })
    }
    if (picked.length === 1) {
      const o = things[picked[0]]
      const part = leading(o.cells.map((c, i) => ({ id: parts[i].id, change: c.change })))
      return onSay({ lead: leadText(names[picked[0]]), value: change(o.change), note: k.gridMost.replace("{name}", partNames[part]).replace("{value}", change(o.cells[part].change)), more: [k.gridPart.replace("{part}", partNames[part]).replace("{text}", verdictText(things, part)), k.curtainKey] })
    }
    const most = leading(parts)
    onSay({ lead: k.curtainMost.replace("{name}", partNames[most]), value: change(parts[most].change), note: verdictText(things, most), more: [k.curtainKey] })
  }, [things, parts, left, names, partNames, out, picked, onSay])

  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      if (!e || chipAt(chips, p)) return true
      const hit = e.at(p)
      if (hit) e.grab(hit.string, hit.part)
      return hit !== null
    },
    onDrag: (p) => {
      engine.current?.drag(p.x - p.from.x, p.y - p.from.y)
      go()
    },
    onDrop: (p, cancelled) => {
      const e = engine.current
      if (!e?.held) return
      const { thing } = e.held.string
      if (e.drop(cancelled || !p.moved)) return tell()
      if (!p.moved && !cancelled) setPicked((old) => (old.includes(thing) ? old.filter((i) => i !== thing) : [...old, thing].slice(-2)))
      setHot(null)
      go()
    },
    onTap: (p) => {
      const chip = chipAt(chips, p)
      if (chip) return hang([out[chips.indexOf(chip)]])
      if (!engine.current?.at(p)) setPicked([])
    },
    onHover: (p) => {
      const hit = p && engine.current?.at(p)
      if (!hit) return setHot(null)
      const { string, part } = hit
      const b = string.beads[part]
      setHot((h) => (h?.thing === string.thing && h.part === part ? h : { thing: string.thing, part, spot: { x: b.x - string.radius, y: b.y - string.radius, width: 2 * string.radius, height: 2 * string.radius } }))
    },
    onTouch,
  })

  return (
    <>
      <Overlay
        over={<svg className="size-full">{hot && <RowsTooltip title={`${names[hot.thing]} · ${partNames[hot.part]}`} rows={cellRows(things[hot.thing].cells[hot.part])} box={hot.spot} plot={plot} />}</svg>}
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-curtain={scene.id} {...handlers} />
      </Overlay>
      {/* The strings, for the keyboard and a screen reader. */}
      <KeyList>
        {things.map((o, i) => (
          <li key={o.id}>
            <button
              type="button"
              aria-pressed={!out.includes(i)}
              onClick={() => {
                onTouch()
                if (out.includes(i)) return hang([i])
                if (left.length <= 2) return
                engine.current?.take(i)
                tell()
              }}
            >
              {names[i]}: {change(o.change)} ({parts.map((_, k) => `${partNames[k]} ${change(o.cells[k].change)}`).join(", ")})
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
