import * as React from "react"

import { t } from "@/i18n"

import { apart, leading, standouts, type Grid, type GridScene } from "../data/grid"
import { displayValue } from "../format"
import { GRID_MOTION } from "../looks"
import { levelName } from "../plays"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChoice } from "./canvasText"
import { disc, stroke, write } from "./causesPaint"
import { ClothEngine, type Bar, type ClothBy } from "./clothEngine"
import { cellText, change, inkOf, wholeText } from "./gridWords"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The tablecloth's chart: every part of every thing as a bar, its change since the period before, under a cloth
// as high as what is common to all. Pull the cloth away and see what each one did by itself.

const BY: readonly ClothBy[] = ["parts", "things"]
/** So many that stand out are named once the cloth is off. */
const NAMED = 3
/** The text as large as fits, at least 9 px. */
const sized = (text: string, room: number, most: number) => Math.max(9, Math.min(most, (room * most) / Math.max(1, textWidth(text, most) * 1.08)))

export function ClothChart({
  data,
  scene,
  playing,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Grid
  scene: GridScene
  /** While the screen plays, the cloth is pulled away once. */
  playing: boolean
  /** Counts the presses of the scene bar's own button: the cloth goes away, or comes back. */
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
  const [by, setBy] = React.useState<ClothBy>("parts")
  const [off, setOff] = React.useState(false)
  const [chosen, setChosen] = React.useState<Bar | null>(null)
  const [hot, setHot] = React.useState<{ bar: Bar; spot: Rect } | null>(null)
  const groups = by === "parts" ? partNames : names
  // Upright, names of many groups take turns on two lines.
  const lines = upright && groups.length > 6 ? 2 : 1
  const frame = React.useMemo(() => {
    const strip = small ? 24 : 30
    const edge = small ? 14 : 28
    return {
      small,
      head: small ? 34 : 56,
      foot: (small ? 34 : 50) + (lines - 1) * 14,
      area: { x: plot.x + edge, y: plot.y, width: plot.width - 2 * edge, height: plot.height - strip - (small ? 4 : 10) },
      strip: { x: plot.x + 8, y: plot.y + plot.height - strip, width: plot.width - 16, height: strip },
    }
  }, [plot, small, lines])
  const chips = React.useMemo(
    () => chipRow([t.showcase.seriesTitle, levelName(scene)].map((name) => ({ text: t.showcaseKit.clothBy.replace("{by}", name), color: null })), frame.strip, small ? 11 : 14),
    [scene, frame, small]
  )
  const most = React.useMemo(() => standouts(data, scene, NAMED), [data, scene])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: ClothEngine, css: CSSStyleDeclaration) => {
      const ink = inkOf(css, small)
      const { color } = ink
      const { area, foot } = frame
      const floor = area.y + area.height - foot + 13
      const muted = color("--ink-muted")
      groups.forEach((name, i) => {
        const x = e.left(i)
        stroke(g, [{ x, y: floor + 4 }, { x: x + e.group, y: floor + 4 }], color("--panel-border"), 2)
        const room = lines > 1 ? e.group * 2 : e.group + e.gap * 0.8
        const letters = sized(name, room, size)
        const text = fitText(name, room, letters) || name
        // The names at both ends stay on the screen.
        const half = (textWidth(text, letters) * 1.08) / 2
        const middle = Math.max(plot.x + 4 + half, Math.min(plot.x + plot.width - 4 - half, x + e.group / 2))
        write(g, ink, text, middle, floor + (small ? 14 : 22) + (i % lines) * 14, letters, color("--ink"))
      })
      const order = [...e.bars].sort((a, b) => a.x.at - b.x.at)
      for (const b of order) {
        const v = e.value(b)
        const height = Math.abs(v) * e.scale
        if (height < 0.3) continue
        const width = Math.max(2, e.width * 0.78)
        const row = !chosen || (by === "things" ? chosen.thing === b.thing : chosen.part === b.part)
        g.globalAlpha = chosen === b || row ? 1 : 0.2
        g.fillStyle = color(`--series-${parts[b.part].color + 1}`)
        g.beginPath()
        g.roundRect(b.x.at - width / 2, v >= 0 ? e.zero - height : e.zero, width, height, Math.min(4, width / 3, height / 2))
        g.fill()
        if (chosen === b || hot?.bar === b) {
          g.strokeStyle = color("--ink")
          g.lineWidth = 2
          g.stroke()
        }
      }
      g.globalAlpha = 1
      stroke(g, [{ x: area.x, y: e.zero }, { x: area.x + area.width, y: e.zero }], color("--ink"), 1.6)
      const under = order.filter((b) => e.covered(b))
      if (under.length > 0) {
        // A cloth in the hand is not quite still.
        const wave = (x: number) => (e.waving ? Math.sin(x * 0.05 + e.out.at * 20) * (small ? 2 : 4) : 0)
        groups.forEach((_, i) => {
          const own = under.filter((b) => b.group === i)
          if (own.length === 0) return
          const hem = own.flatMap((b) => [-1, 1].map((side) => ({ x: b.x.at + (side * e.width) / 2, y: e.zero - b.shared * e.scale * b.rise.at + wave(b.x.at) })))
          g.beginPath()
          for (const p of [{ x: hem[0].x, y: e.zero }, ...hem, { x: hem.at(-1)!.x, y: e.zero }]) g.lineTo(p.x, p.y)
          g.closePath()
          g.globalAlpha = 0.45
          g.fillStyle = muted
          g.fill()
          g.globalAlpha = 1
          stroke(g, hem, color("--ink"), small ? 1.6 : 2.4)
        })
        if (e.out.at > 0.004) {
          // What has been pulled bunches up at the edge.
          const [folds, deep, high] = [6, small ? 8 : 14, (small ? 26 : 54) * Math.min(1, e.out.at * 5)]
          const line = Array.from({ length: folds * 4 + 1 }, (_, i) => {
            const f = i / (folds * 4)
            return { x: e.edge + Math.sin(f * folds * Math.PI) * deep * 0.55 - deep * 0.4, y: e.zero - high + f * (high + 4) }
          })
          for (let i = 0; i < 4; i++) stroke(g, line.map((p) => ({ x: p.x + i * deep * 0.42, y: p.y })), i % 2 ? muted : color("--ink"), small ? 3 : 5)
        } else {
          // The end of the cloth to take hold of.
          const [r, x, y] = [small ? 10 : 15, area.x - (small ? 3 : 10), e.zero - (small ? 10 : 16)]
          disc(g, x, y, r + 2, color("--stage"))
          disc(g, x, y, r, color("--accent"))
          write(g, ink, "→", x, y, small ? 12 : 17, color("--on-accent"), { weight: 700 })
        }
      }
      write(g, ink, off ? t.showcaseKit.clothZero : t.showcaseKit.clothIs, plot.x + (small ? 12 : 24), plot.y + (small ? 6 : 10), small ? 11 : 14, muted, { align: "left", weight: 500 })
      if ((off ? e.out.at > 0.9 : e.out.at < 0.004) && !chosen) {
        // Those that stand out most are named, under the cloth too.
        const taken: Rect[] = []
        for (const o of most) {
          const b = e.bars.find((c) => c.thing === o.thing && c.part === o.part)!
          const text = by === "things" ? partNames[o.part] : names[o.thing]
          const width = textWidth(text, size) * 1.08
          const x = Math.max(plot.x + 4 + width / 2, Math.min(plot.x + plot.width - 4 - width / 2, b.x.at))
          const y = e.zero - e.value(b) * e.scale - (e.value(b) >= 0 ? 1 : -1) * (small ? 9 : 14)
          if (taken.some((p) => Math.abs(p.x - x) < (p.width + width) / 2 + 4 && Math.abs(p.y - y) < size * 1.2)) continue
          taken.push({ x, y, width, height: size })
          write(g, ink, text, x, y, size, color("--ink"), { weight: 700, halo: true })
        }
      }
      drawChoice(g, css, chips, BY.indexOf(by), small ? 11 : 14)
    },
    [parts, names, partNames, groups, lines, frame, plot, small, size, by, off, chosen, hot, most, chips]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<ClothEngine>({ paint })
  React.useLayoutEffect(() => {
    set((e) => {
      if (!e) {
        const cells = things.flatMap((o, thing) => o.cells.map((c, part) => ({ thing, part, change: c.change, shared: apart(data, scene, thing, part).shared })))
        return new ClothEngine(cells, { things: things.length, parts: parts.length }, "parts", frame)
      }
      e.resize(frame)
      return e
    })
  }, [set, data, scene, things, parts, frame])

  const lay = React.useCallback(
    (goal: 0 | 1) => {
      engine.current?.pull(goal)
      setOff(goal === 1)
      setChosen(null)
      setHot(null)
      go()
    },
    [engine, go]
  )
  const sort = (next: ClothBy) => {
    engine.current?.sort(next)
    setBy(next)
    setChosen(null)
    setHot(null)
    go()
  }
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    lay(engine.current?.goal === 1 ? 0 : 1)
  }, [acts, engine, lay])
  React.useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => lay(1), GRID_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [playing, lay])

  /** The three figures of a bar add up as written. */
  const figures = (b: Pick<Bar, "change" | "shared">) => ({ all: change(b.change), shared: change(Math.round(b.change) - Math.round(b.change - b.shared)), own: change(b.change - b.shared) })
  React.useEffect(() => {
    const k = t.showcaseKit
    if (chosen) {
      const f = figures(chosen)
      return onSay({ lead: off ? k.clothOut.replace("{name}", names[chosen.thing]).replaceAll("{part}", partNames[chosen.part]) : cellText(names[chosen.thing], partNames[chosen.part]), value: off ? f.own : f.all, note: (off ? k.clothBare : k.clothCell).replace("{all}", f.all).replace("{shared}", f.shared).replace("{own}", f.own).replace("{part}", partNames[chosen.part]) })
    }
    if (off) {
      const [o] = most
      const c = { change: things[o.thing].cells[o.part].change, shared: apart(data, scene, o.thing, o.part).shared }
      return onSay({ lead: k.clothOut.replace("{name}", names[o.thing]).replaceAll("{part}", partNames[o.part]), value: figures(c).own, note: k.clothOwn.replace("{all}", figures(c).all) })
    }
    onSay({ lead: wholeText(scene), value: change(things.reduce((s, o) => s + o.change, 0)), note: k.clothKey.replaceAll("{part}", partNames[leading(parts)]) })
  }, [data, scene, things, parts, names, partNames, chosen, off, most, onSay])

  const handlers = usePress({
    take: (p) => {
      if (!chipAt(chips, p)) engine.current?.grab()
      return true
    },
    onDrag: (p) => {
      if (!engine.current?.held) return
      engine.current.drag(p.x - p.from.x)
      setHot(null)
      go()
    },
    onDrop: (p, cancelled) => {
      const e = engine.current
      if (!e?.held) return
      e.drop(cancelled || !p.moved)
      if (p.moved) lay(e.goal)
    },
    onTap: (p) => {
      const chip = chipAt(chips, p)
      if (chip) return sort(BY[chips.indexOf(chip)])
      const bar = engine.current?.at(p) ?? null
      setChosen(bar === chosen ? null : bar)
      setHot(null)
    },
    onHover: (p) => {
      const e = engine.current
      const bar = p && e && !chipAt(chips, p) ? e.at(p) : null
      setHot((h) => (!bar || !e ? null : h?.bar === bar ? h : { bar, spot: e.box(bar) }))
    },
    onTouch,
  })

  const card = hot && figures(hot.bar)
  const press = (act: () => void) => () => {
    onTouch()
    act()
  }
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && card && (
              <RowsTooltip
                title={`${names[hot.bar.thing]} · ${partNames[hot.bar.part]}`}
                rows={[
                  { label: t.showcaseKit.causesChange, value: card.all },
                  { label: t.showcaseKit.clothShared.replace("{part}", partNames[hot.bar.part]), value: card.shared },
                  { label: t.showcaseKit.clothOwnPart, value: card.own },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-cloth={scene.id} {...handlers} />
      </Overlay>
      {/* The cloth, the groups and the bars, for the keyboard and a screen reader. */}
      <KeyList>
        <li>
          <button type="button" aria-pressed={off} onClick={press(() => lay(off ? 0 : 1))}>
            {t.showcaseKit.clothAct}
          </button>
        </li>
        {BY.map((b, i) => (
          <li key={b}>
            <button type="button" aria-pressed={by === b} onClick={press(() => sort(b))}>
              {chips[i].text}
            </button>
          </li>
        ))}
        {things.map((o, thing) => (
          <li key={o.id}>
            {names[thing]}:{" "}
            {parts
              .map((_, part) => {
                const f = figures({ change: o.cells[part].change, shared: apart(data, scene, thing, part).shared })
                return `${partNames[part]} ${f.all} (${t.showcaseKit.clothOwnPart} ${f.own})`
              })
              .join(", ")}
          </li>
        ))}
      </KeyList>
    </>
  )
}
