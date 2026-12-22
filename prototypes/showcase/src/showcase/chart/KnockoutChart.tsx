import * as React from "react"

import { formatPercent, t } from "@/i18n"

import { sum } from "../data/model"
import { left, moves, nextPart, places, type Knockout, type KnockoutScene, type Move } from "../data/knockout"
import { displayValue, measure } from "../format"
import { KNOCKOUT_MOTION } from "../looks"
import { LIMITS } from "../recipe.types"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChips, drawName } from "./canvasText"
import { KnockoutEngine, knockoutFrame, type Block } from "./knockoutEngine"
import type { Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The knock-out layout's chart. A sideways swipe at one block takes that part out of every tower; the towers
// drop, and then change places by what is left. The headline says what the total is without it and who climbs.
// Parts that are out lie below as chips; a press puts one back.

/** Two presses on the same part within this time knock it out, for those who press instead of swiping. */
const TWICE_MS = 450

export function KnockoutChart({
  data,
  scene,
  shows,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  data: Knockout
  scene: KnockoutScene
  /** Whether it shows by itself what it does: when the screen opens and while it plays, never because a tab was chosen. */
  shows: boolean
  /** Counts the presses of the scene bar's own button: the next part goes; with one left, all come back. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const { towers } = scene
  const small = plot.width < 600 || plot.height < 330
  const shown = Math.min(towers.length, LIMITS.knockout.towers, Math.max(3, Math.floor(plot.width / (small ? 46 : 84))))
  const frame = React.useMemo(() => knockoutFrame(plot, shown, towers[0].total), [plot, shown, towers])
  const names = React.useMemo(() => towers.map((o) => displayValue(o.id)), [towers])
  const parts = React.useMemo(() => data.parts.map(displayValue), [data])
  const [out, setOut] = React.useState<readonly number[]>([])
  const [hot, setHot] = React.useState<{ tower: number; part: number; spot: Rect } | null>(null)
  const chips = React.useMemo(() => {
    const height = small ? 26 : 30
    const list = out.map((p) => ({ text: `+ ${parts[p]}`, color: p as number | null }))
    if (out.length > 1) list.push({ text: t.showcaseKit.knockoutBack, color: null })
    return chipRow(list, { x: plot.x, y: plot.y + plot.height - height - 2, width: plot.width, height }, small ? 12 : 14)
  }, [out, parts, plot, small])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: KnockoutEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const { floor, bar, slot } = e.frame
      const ink = color("--ink")
      const block = (b: Block, x: number, y: number, h: number) => {
        g.fillStyle = color(`--series-${b.part + 1}`)
        g.beginPath()
        g.roundRect(x, y + (h > 4 ? 1 : 0), bar, Math.max(0.6, h - (h > 4 ? 2 : 0)), Math.min(6, h / 3))
        g.fill()
      }
      /** Towers past the last place fade out; they come in when they climb. */
      const seen = (x: number) => Math.max(0, Math.min(1, shown + 0.5 - (x - e.frame.x) / slot))
      e.stacks.forEach((s, tower) => {
        const alpha = seen(s.x)
        if (alpha === 0) return
        for (const b of s.blocks) {
          if (b.flight || b.size < 0.01 || b.back > 0) continue
          const r = e.box(s, b)
          g.globalAlpha = alpha * (hot && hot.part !== b.part ? 0.35 : 1)
          block(b, r.x, r.y, r.height)
        }
        g.globalAlpha = alpha
        g.fillStyle = ink
        const up = tower - s.place
        if (out.length > 0 && up !== 0 && Math.abs(s.x - e.center(s.place)) < slot * 0.3) {
          g.font = `700 ${small ? 12 : 16}px ${css.fontFamily}`
          g.fillStyle = up > 0 ? color("--accent") : color("--ink-muted")
          g.fillText(`${up > 0 ? "▲" : "▼"}${Math.abs(up)}`, s.x, floor - e.top(s) - (small ? 9 : 15))
        }
        g.fillStyle = ink
        drawName(g, css, names[tower], { x: s.x, y: floor + (small ? 12 : 20) }, slot - 5, small ? 12 : 15)
      })
      g.globalAlpha = 0.6
      g.fillStyle = color("--ink-muted")
      g.fillRect(e.frame.x, floor, slot * shown, 1.5)
      g.globalAlpha = 1
      e.stacks.forEach((s) => {
        for (const b of s.blocks) {
          if (!b.flight || seen(s.x) === 0) continue
          const h = e.high(b)
          g.save()
          g.translate(s.x + b.flight.x, floor - b.flight.y - h / 2)
          g.rotate(b.flight.turn)
          block(b, -bar / 2, -h / 2, h)
          g.restore()
        }
      })
      drawChips(g, css, chips, small ? 12 : 14)
    },
    [names, shown, small, hot, out, chips]
  )
  const { canvasRef, engine, change, go } = useCanvas<KnockoutEngine>({ paint })

  React.useLayoutEffect(() => {
    change((e) => {
      if (e) {
        e.resize(frame)
        return e
      }
      // The largest part stands at the bottom.
      const order = data.parts.map((_, p) => p).sort((a, b) => data.sums[b] - data.sums[a])
      return new KnockoutEngine(frame, towers, order)
    })
  }, [change, frame, towers, data])

  const touched = React.useRef(false)
  const knock = React.useCallback(
    (part: number, side = 1, from = 0) => {
      const e = engine.current
      // The last part stays: without it nothing would be left to compare.
      if (!e || e.out.has(part) || !data.sums.some((v, p) => v > 0 && p !== part && !e.out.has(p))) return
      e.knock(part, side, from)
      setOut([...e.out])
      setHot(null)
      go()
    },
    [engine, data, go]
  )
  const back = React.useCallback(
    (some?: number) => {
      const e = engine.current
      if (!e) return
      for (const p of some === undefined ? [...e.out] : [some]) e.put(p)
      setOut([...e.out])
      setHot(null)
      go()
    },
    [engine, go]
  )
  const next = React.useCallback(() => nextPart(data, towers, shown, engine.current?.out ?? new Set()), [data, towers, shown, engine])
  // It opens by taking out the part that stirs the places most, and puts it back: at rest everything is there.
  const [asked] = React.useState(shows)
  React.useEffect(() => {
    if (!asked) return
    let id = window.setTimeout(() => {
      const part = next()
      if (touched.current || part === null) return
      knock(part)
      id = window.setTimeout(() => {
        if (!touched.current) back()
      }, KNOCKOUT_MOTION.show)
    }, KNOCKOUT_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [asked, next, knock, back])
  const act = React.useRef(() => {})
  React.useLayoutEffect(() => {
    act.current = () => {
      const part = next()
      if (part === null) back()
      else knock(part)
    }
  })
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    touched.current = true
    act.current()
  }, [acts])

  React.useEffect(() => {
    const k = t.showcaseKit
    if (out.length === 0) return onSay({ lead: t.showcase.measureTitle, value: measure.full(data.total), note: k.knockoutKey })
    const gone = new Set(out)
    const rest = sum(towers.map((o) => left(o, gone)))
    const { up, down } = moves(towers, gone)
    const tell = (m: Move, text: string) => text.replace("{name}", names[m.tower]).replace("{from}", String(m.from + 1)).replace("{to}", String(m.to + 1))
    onSay({
      lead: k.knockoutLead.replace("{measure}", t.showcase.measureTitle).replace("{parts}", out.map((p) => parts[p]).join(k.knockoutAnd)),
      value: measure.full(rest),
      note: [k.knockoutLess.replace("{share}", formatPercent(1 - rest / data.total, { maximumFractionDigits: 1 })), ...(up || down ? [up && tell(up, k.knockoutUp), down && tell(down, k.knockoutDown)].filter((s) => s !== null) : [k.knockoutSame])].join(" · "),
    })
  }, [out, data, towers, names, parts, onSay])

  const spotOf = (e: KnockoutEngine, tower: number, b: Block): Rect => e.box(e.stacks[tower], b)
  const taken = React.useRef<{ tower: number; part: number } | null>(null)
  const lastTap = React.useRef({ part: -1, at: 0 })
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      const found = chipAt(chips, p) ? null : (e?.at(p) ?? null)
      touched.current = true
      taken.current = found && { tower: found.tower, part: found.block.part }
      return found !== null || chipAt(chips, p) !== null
    },
    onDrag: (p) => {
      const e = engine.current
      if (!e || !taken.current) return
      const { tower, part } = taken.current
      const by = p.x - p.from.x
      if (Math.abs(by) > Math.max(20, Math.min(46, e.frame.bar * 0.4))) {
        taken.current = null
        e.letGo()
        knock(part, Math.sign(by), tower)
      } else e.drag(part, by)
      go()
    },
    onDrop: () => {
      engine.current?.letGo()
      taken.current = null
      go()
    },
    onTap: (p) => {
      const chip = chipAt(chips, p)
      if (chip) return back(chip.color ?? undefined)
      const e = engine.current
      const found = e?.at(p)
      if (!e || !found) return setHot(null)
      const { part } = found.block
      const now = performance.now()
      if (lastTap.current.part === part && now - lastTap.current.at < TWICE_MS) return knock(part, 1, found.tower)
      lastTap.current = { part, at: now }
      e.poke(part)
      setHot(p.mouse ? null : { tower: found.tower, part, spot: spotOf(e, found.tower, found.block) })
      go()
    },
    onHover: (p) => {
      const e = engine.current
      const found = p && e ? e.at(p) : null
      setHot((h) => (!found ? null : h?.tower === found.tower && h.part === found.block.part ? h : { tower: found.tower, part: found.block.part, spot: spotOf(e!, found.tower, found.block) }))
    },
    onStep,
    onTouch,
  })

  const over = hot && towers[hot.tower]
  // What the card says is about the tower as it stands.
  const rest = over ? left(over, new Set(out)) : 0
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && over && (
              <RowsTooltip
                title={names[hot.tower]}
                rows={[
                  { label: parts[hot.part], value: measure.full(over.values[hot.part]) },
                  { label: t.showcaseKit.knockoutShare, value: formatPercent(over.values[hot.part] / rest, { maximumFractionDigits: 0 }) },
                  ...(out.length > 0 ? [{ label: t.showcaseKit.knockoutLeft, value: measure.full(rest) }] : []),
                  { label: out.length > 0 ? t.showcaseKit.knockoutWhole : t.showcase.measureTitle, value: measure.full(over.total) },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-ew-resize touch-none" aria-hidden="true" data-knockout={scene.id} {...handlers} />
      </Overlay>
      {/* The parts and the towers for the keyboard and a screen reader. */}
      <ul className="sr-only">
        {parts.map((name, p) => (
          <li key={name}>
            <button
              type="button"
              aria-pressed={!out.includes(p)}
              onClick={() => {
                onTouch()
                touched.current = true
                if (out.includes(p)) back(p)
                else knock(p)
              }}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <ol className="sr-only">
        {places(towers, new Set(out))
          .map((place, i) => ({ place, i }))
          .sort((a, b) => a.place - b.place)
          .slice(0, shown)
          .map(({ i }) => (
            <li key={towers[i].id}>
              {names[i]}: {measure.full(left(towers[i], new Set(out)))}
            </li>
          ))}
      </ol>
    </>
  )
}
