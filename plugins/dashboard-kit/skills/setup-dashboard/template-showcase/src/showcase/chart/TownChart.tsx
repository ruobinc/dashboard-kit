import * as React from "react"

import { t } from "@/i18n"

import { leading, verdict, type GridScene } from "../data/grid"
import { OTHER } from "../data/model"
import { displayValue } from "../format"
import { GRID_MOTION } from "../looks"
import { levelName } from "../plays"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChoice } from "./canvasText"
import { stroke, write } from "./causesPaint"
import { cellRows, cellText, change, inkOf, leadText, verdictText, wholeText } from "./gridWords"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp, lerp, smooth } from "./spring"
import { STOPS, TownEngine, type Camera, type TownStop } from "./townEngine"
import { useCanvas, type Point } from "./useCanvas"
import { usePress } from "./usePress"

// The town layout's chart: things by parts as a floor of pillars, each a change since the period before. Turn
// the floor and the pillars gather into towers, by part or by thing; from above it is a map of who grew.

/** A thing, a part, or the pillar where they cross. */
type Spot = { thing: number | null; part: number | null }
type Name = Spot & { text: string; x: number; y: number; size: number; seen: number; align: CanvasTextAlign; /** A figure under a name has the color of its news. */ tone: "up" | "down" | "muted" | null }

const same = (a: Spot | null, b: Spot | null) => a?.thing === b?.thing && a?.part === b?.part
/** What is lit by a choice: its row; of a pillar both rows. */
const lit = (s: Spot | null, p: { thing: number; part: number }) => !s || s.thing === p.thing || s.part === p.part
/** The text as large as fits, at least 9 px. */
const sized = (text: string, room: number, most: number) => Math.max(9, Math.min(most, (room * most) / Math.max(1, textWidth(text, most) * 1.08)))

export function TownChart({
  scene,
  opens,
  playing,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  scene: GridScene
  /** Whether it turns in when it opens. */
  opens: boolean
  /** While the screen plays it gathers by part, then by thing. */
  playing: boolean
  /** Counts the presses of the scene bar's own button: on to the next stop. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { things, parts } = scene
  const small = plot.width < 600 || plot.height < 330
  const upright = plot.width < 600
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const partNames = React.useMemo(() => parts.map((p) => displayValue(p.id)), [parts])
  const size = small ? 11 : 15
  const frame = React.useMemo(() => {
    const strip = small ? 24 : 30
    return {
      small,
      upright,
      foot: small ? (upright ? 46 : 32) : 52,
      names: Math.min(plot.width * 0.3, Math.max(...names.map((n) => textWidth(n, small ? 10 : 13.5))) * 1.1 + 20),
      area: { x: plot.x, y: plot.y, width: plot.width, height: plot.height - strip - (small ? 6 : 12) },
      strip: { x: plot.x + 8, y: plot.y + plot.height - strip, width: plot.width - 16, height: strip },
    }
  }, [plot, small, upright, names])
  const chips = React.useMemo(() => {
    const k = t.showcaseKit
    const texts: Record<TownStop, string> = { all: k.townAll, parts: k.townPile.replace("{by}", t.showcase.seriesTitle), things: k.townPile.replace("{by}", levelName(scene)), top: k.townTop }
    return chipRow(STOPS.map((s) => ({ text: texts[s], color: null })), frame.strip, small ? 11 : 14)
  }, [scene, frame, small])
  const [stop, setStop] = React.useState<TownStop>("all")
  const [chosen, setChosen] = React.useState<Spot | null>(null)
  const [hot, setHot] = React.useState<(Spot & { box: Rect }) | null>(null)

  /** All that is written into the picture, where the camera has it. */
  const written = React.useCallback(
    (e: TownEngine, c: Camera): Name[] => {
      const { weight: w } = c
      const out: Name[] = []
      const { area, foot } = frame
      const ground = area.y + area.height - foot
      const second = small ? 14 : 20
      const [n, m] = [things.length, parts.length]
      const [across, deep] = [(c.x * 12) / m, (c.x * 12) / n]
      const main = small ? 10 : n > 9 ? 11 : 13.5
      parts.forEach((p, part) => {
        const spot = { thing: null, part }
        const [front] = e.project(c, e.partAt(part), 0, 0)
        const [ex, ey] = e.partEdge(c, part)
        const y = ground + (small ? 9 : 16)
        out.push({ ...spot, text: partNames[part], x: lerp(front, ex + 6, w.all), y: lerp(y, ey + 6, w.all), size: lerp(sized(partNames[part], across * 0.95, size), main, w.all), seen: 1 - w.things, align: w.all > 0.5 ? "left" : "center", tone: null })
        const sum = change(p.change)
        if (w.parts > 0.6) out.push({ ...spot, text: sum, x: front, y: y + second, size: sized(sum, across * 0.95, size), seen: smooth((w.parts - 0.6) / 0.4), align: "center", tone: p.change >= 0 ? "up" : "down" })
        const { way, count } = verdict(things, part)
        const rose = `${count}/${n}`
        const long = (way < 0 ? t.showcaseKit.townOfDown : t.showcaseKit.townOf).replace("{count}", rose)
        const text = textWidth(long, small ? 10 : 13) * 1.08 < across * 0.95 ? long : rose
        if (w.top > 0.6) out.push({ ...spot, text, x: front, y: y + second, size: small ? 10 : 13, seen: smooth((w.top - 0.6) / 0.4), align: "center", tone: way < 0 ? "down" : "up" })
      })
      things.forEach((o, thing) => {
        const spot = { thing, part: null }
        const [ex, ey] = e.thingEdge(c, thing)
        const [front] = e.project(c, 0, 0, e.thingAt(thing))
        // Upright the names of the towers take turns on three lines.
        const rows = upright && n > 6 ? 3 : 1
        const y = ground + (small ? 9 : 16) + (thing % rows) * 12
        const all = w.all + w.top + w.things || 1
        const at = (town: number, top: number, side: number) => (w.all * town + w.top * top + w.things * side) / all
        const side = w.things > 0.5
        out.push({ ...spot, text: names[thing], x: at(ex - 4, ex, front), y: at(ey + 5, ey, y), size: side ? sized(names[thing], deep * rows * 0.96, size) : lerp(main, Math.max(8, Math.min(main, (c.z * 11.5) / n)), w.top), seen: 1 - w.parts, align: side ? "center" : "right", tone: null })
        const sum = change(o.change)
        if (w.things > 0.6 && rows === 1) out.push({ ...spot, text: sum, x: front, y: y + second, size: sized(sum, deep * 0.96, size), seen: smooth((w.things - 0.6) / 0.4), align: "center", tone: o.change >= 0 ? "up" : "down" })
      })
      const [left, right] = [plot.x + 4, plot.x + plot.width - 4]
      for (const o of out) {
        const wide = textWidth(o.text, o.size) * 1.08
        // Names cut only where they would leave the screen.
        const room = o.align === "left" ? right - o.x : o.align === "right" ? o.x - left : Infinity
        if (wide > room && room < plot.width * 0.12) o.x = o.align === "left" ? right - wide : left + wide
        else if (o.align === "center" && wide < right - left) o.x = clamp(o.x, left + wide / 2, right - wide / 2)
        else if (wide > room) o.text = fitText(o.text, room / 1.08, o.size) || o.text
      }
      if (w.all <= 0.5) return out
      // A pillar that hangs below the floor can reach the name beside it: the name steps aside, out from the floor,
      // or back a little when it only touches it with its far end.
      for (const o of out) {
        const wide = textWidth(o.text, o.size) * 1.08
        const way = o.align === "left" ? 1 : -1
        let moved = 0
        for (const [from, to] of e.hanging(c, o.y - o.size * 0.6, o.y + o.size * 0.6).sort((a, b) => way * (a[0] - b[0]))) {
          const near = o.x + way * moved
          const [start, end] = way > 0 ? [near, near + wide] : [near - wide, near]
          if (from > end + 4 || to < start - 4) continue
          const back = way > 0 ? end + 4 - from : to + 4 - start
          if (moved === 0 && back < o.size * 1.6) moved = -back
          else moved += way > 0 ? to + 6 - start : end - from + 6
        }
        o.x += way * moved * (2 * w.all - 1)
        o.x = o.align === "left" ? Math.min(o.x, right - wide) : Math.max(o.x, left + wide)
      }
      // In the town the names stand close: one that would cover another waits, the chosen ones come first.
      const focus = hot ?? chosen
      const taken: Rect[] = []
      const first = (o: Name) => Number(focus !== null && ((o.thing !== null && o.thing === focus.thing) || (o.part !== null && o.part === focus.part)))
      for (const o of [...out].sort((a, b) => first(b) - first(a) || Number(b.part !== null) - Number(a.part !== null))) {
        const width = textWidth(o.text, o.size) * 1.08
        const box = { x: o.align === "left" ? o.x : o.align === "right" ? o.x - width : o.x - width / 2, y: o.y - o.size * 0.5, width, height: o.size }
        if (taken.some((b) => box.x < b.x + b.width + 2 && b.x < box.x + box.width + 2 && box.y < b.y + b.height && b.y < box.y + box.height)) o.seen = 0
        else taken.push(box)
      }
      return out
    },
    [frame, small, upright, size, things, parts, names, partNames, plot, hot, chosen]
  )

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: TownEngine, css: CSSStyleDeclaration) => {
      const ink = inkOf(css, small)
      const { color } = ink
      const c = e.camera()
      const { weight: w } = c
      const towers = Math.max(w.parts, w.things)
      const focus = hot ?? chosen
      const shape = (corners: readonly [number, number][]) => {
        g.beginPath()
        for (const [x, y] of corners) g.lineTo(x, y)
        g.closePath()
      }
      const pillars = (below: boolean) => {
        for (const p of e.inOrder(c, below)) {
          const on = lit(focus, p) ? 1 : 0.13
          for (const f of e.faces(c, p)) {
            shape(f.corners)
            g.globalAlpha = on
            g.fillStyle = color("--stage")
            g.fill()
            // From above there is no height: a large change is a full color.
            g.globalAlpha = on * lerp(1, 0.18 + 0.82 * Math.sqrt(p.size), w.top)
            g.fillStyle = p.change >= 0 ? ink.up : ink.down
            g.fill()
            // The sides turned away from the light.
            const shade = f.side === "roof" ? 0 : f.side === "front" ? 0.12 + 0.1 * w.all : w.things > 0.5 ? 0.12 : 0.38
            g.globalAlpha = on * shade
            g.fillStyle = color("--stage")
            g.fill()
            if (towers > 0.3) {
              g.globalAlpha = on
              g.strokeStyle = color("--stage")
              g.lineWidth = 1.2 * towers
              g.stroke()
            }
          }
        }
      }
      pillars(true)
      shape(e.floor(c))
      // What fell hangs below it and has to show as clearly as what grew.
      g.globalAlpha = 0.25 * (1 - towers) * (1 - w.top * 0.6)
      g.fillStyle = color("--panel")
      g.fill()
      g.globalAlpha = 1 - towers
      g.strokeStyle = color("--panel-border")
      g.lineWidth = 1.5
      g.stroke()
      pillars(false)
      if (towers > 0.02) {
        g.globalAlpha = towers
        stroke(g, [{ x: plot.x, y: c.cy }, { x: plot.x + plot.width, y: c.cy }], color("--ink-muted"), 1.4)
        // Where a tower ends once what shrank is taken off what grew.
        const nets = w.parts > w.things ? parts.map((p, i) => ({ x: e.project(c, e.partAt(i), 0, 0)[0], v: p.change, half: (c.x * 4.3) / parts.length })) : things.map((o, i) => ({ x: e.project(c, 0, 0, e.thingAt(i))[0], v: o.change, half: (c.x * 5) / things.length }))
        for (const o of nets) {
          const y = c.cy - o.v * c.up
          stroke(g, [{ x: o.x - o.half, y }, { x: o.x + o.half, y }], color("--stage"), small ? 5 : 8)
          stroke(g, [{ x: o.x - o.half, y }, { x: o.x + o.half, y }], color("--ink"), small ? 2.5 : 4)
        }
        g.globalAlpha = smooth((towers - 0.7) / 0.3)
        write(g, ink, t.showcaseKit.townNet, plot.x + plot.width - (small ? 12 : 24), plot.y + (small ? 6 : 10), small ? 11 : 13, color("--ink-muted"), { align: "right", weight: 500 })
      }
      if (w.all > 0.5) {
        g.globalAlpha = 2 * w.all - 1
        const [right, line, letters] = [plot.x + plot.width - (small ? 12 : 24), plot.y + (small ? 6 : 10), small ? 11 : 14]
        write(g, ink, t.showcaseKit.causesUp, right, line, letters, ink.up, { align: "right" })
        write(g, ink, t.showcaseKit.causesDown, right - textWidth(t.showcaseKit.causesUp, letters) * 1.1 - 14, line, letters, ink.down, { align: "right" })
      }
      for (const o of written(e, c)) {
        if (o.seen < 0.02) continue
        const chosenName = focus !== null && ((o.thing !== null && o.thing === focus.thing) || (o.part !== null && o.part === focus.part))
        g.globalAlpha = o.seen * (focus && !chosenName && !o.tone ? 0.55 : 1)
        const tone = o.tone === "up" ? ink.up : o.tone === "down" ? ink.down : o.tone === "muted" ? color("--ink-muted") : color("--ink")
        write(g, ink, o.text, o.x, o.y, o.size, tone, { align: o.align, weight: chosenName ? 700 : 600, halo: true })
      }
      g.globalAlpha = 1
      drawChoice(g, css, chips, STOPS.indexOf(stop), small ? 11 : 14)
    },
    [things, parts, written, plot, small, hot, chosen, chips, stop]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<TownEngine>({ paint })

  const [first] = React.useState(opens)
  React.useLayoutEffect(() => {
    set((e) => {
      if (!e) return new TownEngine(scene, frame, first)
      e.resize(frame)
      return e
    })
  }, [set, scene, frame, first])

  const turn = React.useCallback(
    (next: TownStop) => {
      engine.current?.turn(next)
      setStop(next)
      setHot(null)
      go()
    },
    [engine, go]
  )
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    turn(STOPS[(STOPS.indexOf(engine.current?.stop ?? "all") + 1) % STOPS.length])
  }, [acts, engine, turn])
  React.useEffect(() => {
    if (!playing) return
    const ids = (["parts", "things"] as const).map((s, i) => window.setTimeout(() => turn(s), GRID_MOTION.wait * (i + 1)))
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [playing, turn])

  React.useEffect(() => {
    const k = t.showcaseKit
    if (chosen?.part != null && chosen.thing !== null) {
      const { part, thing } = chosen
      return onSay({ lead: cellText(names[thing], partNames[part]), value: change(things[thing].cells[part].change), note: k.gridPart.replace("{part}", partNames[part]).replace("{text}", verdictText(things, part)) })
    }
    if (chosen?.part != null) return onSay({ lead: leadText(partNames[chosen.part]), value: change(parts[chosen.part].change), note: verdictText(things, chosen.part) })
    if (chosen?.thing != null) {
      const o = things[chosen.thing]
      const most = leading(o.cells.map((c, i) => ({ id: parts[i].id, change: c.change })))
      return onSay({ lead: leadText(names[chosen.thing]), value: change(o.change), note: k.gridMost.replace("{name}", partNames[most]).replace("{value}", change(o.cells[most].change)) })
    }
    if (stop === "parts") {
      const most = leading(parts)
      return onSay({ lead: k.townPiled.replace("{by}", t.showcase.seriesTitle).replace("{name}", partNames[most]), value: change(parts[most].change), note: verdictText(things, most) })
    }
    if (stop === "things") {
      const order = things.map((_, i) => i).sort((a, b) => things[b].change - things[a].change)
      const [most, end] = Math.abs(things[order[0]].change) >= Math.abs(things[order.at(-1)!].change) ? [order[0], order.at(-1)!] : [order.at(-1)!, order[0]]
      return onSay({ lead: k.townPiled.replace("{by}", levelName(scene)).replace("{name}", names[most]), value: change(things[most].change), note: k.townEnd.replace("{name}", names[end]).replace("{value}", change(things[end].change)) })
    }
    if (stop === "top") {
      // The part most of them agree in, up or down.
      const all = parts.map((_, i) => verdict(things, i))
      const [most] = parts.map((_, i) => i).sort((a, b) => Number(parts[a].id === OTHER) - Number(parts[b].id === OTHER) || all[b].count - all[a].count || Math.abs(parts[b].change) - Math.abs(parts[a].change))
      return onSay({ lead: (all[most].way < 0 ? k.townFell : k.townRose).replace("{thing}", levelName(scene)).replace("{name}", partNames[most]), value: `${all[most].count} / ${things.length}`, note: k.townMap })
    }
    const most = leading(parts)
    onSay({ lead: wholeText(scene), value: change(things.reduce((s, o) => s + o.change, 0)), note: k.gridPart.replace("{part}", partNames[most]).replace("{text}", verdictText(things, most)), more: [k.townKey.replace("{thing}", levelName(scene)).replace("{part}", t.showcase.seriesTitle)] })
  }, [scene, things, parts, names, partNames, chosen, stop, onSay])

  /** The name or the pillar under a point. */
  const at = (p: Point): (Spot & { box: Rect | null }) | null => {
    const e = engine.current
    if (!e) return null
    for (const o of written(e, e.camera())) {
      if (o.seen < 0.5) continue
      const wide = textWidth(o.text, o.size) * 1.08
      const x = o.align === "left" ? o.x : o.align === "right" ? o.x - wide : o.x - wide / 2
      if (p.x > x - 6 && p.x < x + wide + 6 && Math.abs(p.y - o.y) < (small ? 9 : 13)) return { thing: o.thing, part: o.part, box: null }
    }
    const pillar = e.at(p)
    return pillar && { thing: pillar.thing, part: pillar.part, box: e.box(pillar) }
  }
  const last = React.useRef<Point>({ x: 0, y: 0 })
  const handlers = usePress({
    take: (p) => {
      last.current = p
      return true
    },
    onDrag: (p) => {
      engine.current?.drag(p.x - last.current.x, p.y - last.current.y)
      last.current = { x: p.x, y: p.y }
      setHot(null)
      go()
    },
    onDrop: (p, cancelled) => {
      const e = engine.current
      if (!p.moved || !e) return
      e.drop(cancelled)
      setStop(e.stop)
      go()
    },
    onTap: (p) => {
      const chip = chipAt(chips, p)
      if (chip) return turn(STOPS[chips.indexOf(chip)])
      const hit = at(p)
      const next = hit && { thing: hit.thing, part: hit.part }
      setChosen(next && !same(next, chosen) ? next : null)
      setHot(null)
    },
    onHover: (p) => {
      const hit = p && !chipAt(chips, p) ? at(p) : null
      setHot((h) => (!hit ? null : h && same(h, hit) ? h : { thing: hit.thing, part: hit.part, box: hit.box ?? { x: -1, y: -1, width: 0, height: 0 } }))
    },
    onTouch,
  })

  const cell = hot?.thing != null && hot.part !== null ? things[hot.thing].cells[hot.part] : null
  const press = (act: () => void) => () => {
    onTouch()
    act()
  }
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && cell && <RowsTooltip title={`${names[hot.thing!]} · ${partNames[hot.part!]}`} rows={cellRows(cell)} box={{ ...hot.box, height: clamp(hot.box.height, 0, plot.height / 2) }} plot={plot} />}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-town={scene.id} {...handlers} />
      </Overlay>
      {/* The things, with their parts, for the keyboard and a screen reader. */}
      <KeyList>
        {things.map((o, thing) => (
          <li key={o.id}>
            <button type="button" aria-pressed={same(chosen, { thing, part: null })} onClick={press(() => setChosen({ thing, part: null }))}>
              {names[thing]}: {change(o.change)} ({parts.map((_, i) => `${partNames[i]} ${change(o.cells[i].change)}`).join(", ")})
            </button>
          </li>
        ))}
        {parts.map((p, part) => (
          <li key={p.id}>
            <button type="button" aria-pressed={same(chosen, { thing: null, part })} onClick={press(() => setChosen({ thing: null, part }))}>
              {partNames[part]}: {change(p.change)}
            </button>
          </li>
        ))}
        {STOPS.map((s, i) => (
          <li key={s}>
            <button type="button" aria-pressed={stop === s} onClick={press(() => turn(s))}>
              {chips[i].text}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
