import * as React from "react"

import { formatNumber, formatPercent, t } from "@/i18n"

import { differences, mostUnlike, openingCards, type Cards } from "../data/cards"
import { displayValue, measure, weekdayLabel, weekdayLong } from "../format"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import { recipe } from "../recipe"
import type { Saying } from "../state"
import { CardsEngine, cardsFrame } from "./cardsEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp, lerp, smooth } from "./spring"
import { useCanvas, type Point } from "./useCanvas"
import { usePress } from "./usePress"

// The hand of cards layout's chart. Every card shows the mix of one thing as shares of its own
// total. Lay one on another and what the two share goes away; what is left is the difference, on the
// side of the one that has more. All cards and all pairs use one scale each, so little left means alike.

/** Cards closer than this in every row are "nearly the same": one point. */
const ALIKE = 0.01

/** The areas of a card, from its size: head, rows and the column of row names. */
function cardGrid(width: number, height: number, rows: number, names: number) {
  const pad = clamp(width * 0.05, 7, 22)
  const head = clamp(height * 0.2, 17, 62)
  const row = (height - head - pad) / rows
  const size = clamp(row * 0.6, 9, height > 300 ? 19 : 15)
  return { pad, head, row, size, label: Math.min(names * (size / 12), width * 0.32) }
}

export function CardsChart({
  data,
  scene: index,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Cards
  scene: number
  /** Counts the presses of the scene bar's own button: lays the most different card on the lower one. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const scene = data.scenes[index]
  const names = React.useMemo(() => data.cards.map((c) => displayValue(c.id)), [data])
  const rowName = React.useCallback((r: number, long = false) => (scene.kind === "weekday" ? (long ? weekdayLong(Number(scene.rows[r])) : weekdayLabel(scene.rows[r])) : displayValue(scene.rows[r])), [scene])
  const labels = React.useMemo(() => scene.rows.map((_, r) => rowName(r)), [scene, rowName])
  const labelWidth = React.useMemo(() => Math.max(...labels.map((l) => textWidth(l, 12) * 1.06)), [labels])
  const frame = React.useMemo(() => cardsFrame(plot, data.cards.length), [plot, data])
  const [table, setTable] = React.useState<number[]>([])
  const [hot, setHot] = React.useState<number | null>(null)
  const chosen = React.useRef(false)

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: CardsEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const [panel, border, ink, muted, first, second] = ["--panel", "--panel-border", "--ink", "--ink-muted", "--series-1", "--series-2"].map(color)
      const font = (size: number, weight = 600) => (g.font = `${weight} ${size}px ${css.fontFamily}`)
      const spot = e.frame.table
      if (e.table.filter((i) => i !== e.held).length === 0) {
        // The place for the first card.
        g.setLineDash([7, 8])
        g.strokeStyle = muted
        g.lineWidth = 1.5
        g.beginPath()
        g.roundRect(spot.x - spot.width / 2, spot.y - spot.height / 2, spot.width, spot.height, 14)
        g.stroke()
        g.setLineDash([])
        font(15)
        g.fillStyle = muted
        g.fillText(t.showcaseKit.cardsPlace, spot.x, spot.y)
      }
      const m = smooth(e.merge)
      const top = e.pair ? differences(scene, e.pair[0], e.pair[1])[0].row : -1
      for (const i of e.order) {
        const b = e.bodies[i]
        if (b.wait > 0) continue
        const { width: w, height: h } = e.size(i)
        const side = e.pair ? e.pair.indexOf(i) : -1
        const o = side >= 0 ? m : 0
        const other = side >= 0 ? e.pair![1 - side] : -1
        const grid = cardGrid(w, h, scene.rows.length, labelWidth)
        const { pad, head, row, size } = grid
        const label = grid.label * smooth(b.big * 1.6 - 0.6)
        const fill = side === 1 ? second : side === 0 || b.big > 0.5 ? first : muted
        g.save()
        g.translate(b.x.at, b.y.at)
        g.rotate(b.angle)
        // The upper card clears as the two become one.
        g.globalAlpha = side === 1 ? 1 - o : 1
        if (i === e.held || i === e.raised) {
          g.shadowColor = `color-mix(in srgb, ${ink} 35%, transparent)`
          g.shadowBlur = 20
          g.shadowOffsetY = 8
        }
        g.fillStyle = panel
        g.beginPath()
        g.roundRect(-w / 2, -h / 2, w, h, clamp(w * 0.04, 6, 14))
        g.fill()
        g.shadowColor = "transparent"
        g.strokeStyle = border
        g.lineWidth = 1.5
        g.stroke()
        g.globalAlpha = 1

        // The name, with its color once it lies on the table.
        const max = clamp(h * 0.1, 11, 26)
        const room = lerp(w - 2 * pad, w / 2 - pad - 14, o)
        const nameSize = clamp((max * room) / Math.max(1, textWidth(names[i], max) * 1.1), 9, max)
        const nx = side < 0 ? 0 : (side === 0 ? -1 : 1) * w * 0.25 * o
        const ny = -h / 2 + head * (b.big > 0.5 && head > 34 ? 0.38 : 0.56)
        font(nameSize)
        g.fillStyle = ink
        const name = fitText(names[i], room * 1.05, nameSize) || names[i]
        g.fillText(name, nx + (b.big > 0.5 ? nameSize * 0.45 : 0), ny)
        if (b.big > 0.5) {
          g.fillStyle = fill
          g.beginPath()
          g.arc(nx - g.measureText(name).width / 2 - nameSize * 0.25, ny, nameSize * 0.32, 0, 2 * Math.PI)
          g.fill()
          if (head > 34) {
            font(12, 400)
            g.fillStyle = muted
            // The total of one card; on two, what is left on its side.
            g.globalAlpha = Math.abs(1 - 2 * o)
            g.fillText(o > 0.5 ? fitText(t.showcaseKit.cardsSide.replace("{name}", names[i]), w / 2 - 8, 12) : measure.short(data.cards[i].total), nx, ny + nameSize * 0.7 + 9)
            g.globalAlpha = 1
          }
        }

        const wide = w / 2 - pad
        const from = -wide + (label > 0 ? label + 10 : 0)
        const scale = (wide - from) / Math.max(1e-9, scene.mostShare)
        const out = label / 2 + 12
        const apart = (wide - out) / Math.max(1e-9, scene.mostGap)
        const thick = row * (b.big > 0.5 ? 0.62 : 0.5)
        scene.rows.forEach((_, r) => {
          const y = -h / 2 + head + (r + 0.5) * row
          const v = scene.shares[i][r]
          const u = other >= 0 ? scene.shares[other][r] : 0
          const low = other >= 0 ? Math.min(v, u) : v
          const bar = (x: number, width: number, part = thick) => {
            g.beginPath()
            g.roundRect(x, y - part / 2, Math.max(0.5, width), part, Math.min(3, part / 3))
            g.fill()
          }
          g.fillStyle = fill
          if (low > 0 && o < 0.98) {
            // What both have fades away.
            g.globalAlpha = 1 - o
            bar(from, low * scale, side === 1 ? thick * 0.55 : thick)
          }
          if (v > low) {
            const width = lerp((v - low) * scale, (v - low) * apart, o)
            const end = side === 0 ? -out - (v - low) * apart : out
            g.globalAlpha = r === top ? 1 : 1 - 0.32 * o
            bar(lerp(from + low * scale, end, o), width)
          }
          g.globalAlpha = 1
          if (label > 8 && side !== 1) {
            font(size, r === top && o > 0.5 ? 600 : 400)
            g.fillStyle = ink
            const text = fitText(labels[r], grid.label * 1.02, size) || `${[...labels[r]].slice(0, 4).join("")}…`
            g.fillText(text, lerp(-wide + g.measureText(text).width / 2, 0, o), y + 0.5)
          }
        })
        g.restore()
      }
    },
    [scene, data, names, labels, labelWidth]
  )
  const { canvasRef, engine, change, go, reduced } = useCanvas<CardsEngine>({ paint })

  // A scene opens on the two that differ most, unless the viewer has chosen.
  React.useLayoutEffect(() => {
    change((e) => {
      const next = e && e.bodies.length === data.cards.length ? e : new CardsEngine(frame, data.cards.length)
      next.frame = frame
      if (!chosen.current) {
        next.table = openingCards(scene, recipe.versus?.pair?.map((id) => data.cards.findIndex((c) => c.id === id)))
        setTable(next.table)
      }
      setHot(null)
      return next
    })
  }, [change, frame, data, scene])

  const lay = (act: (e: CardsEngine) => void) => {
    if (!engine.current) return
    act(engine.current)
    chosen.current = true
    setTable([...engine.current.table])
    setHot(null)
    go()
  }
  const layRef = React.useRef(lay)
  React.useLayoutEffect(() => {
    layRef.current = lay
  })
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    layRef.current((e) => {
      let under = e.table[0] ?? 0
      // Those two lie there already: on to the next card and the one least like it.
      const there = [...e.table].sort().join()
      for (let i = 0; i < data.cards.length && [under, mostUnlike(scene, under)].sort().join() === there; i++) under = (under + 1) % data.cards.length
      e.table = [under]
      e.put(mostUnlike(scene, under))
    })
  }, [acts, scene, data])

  React.useEffect(() => {
    const k = t.showcaseKit
    const share = (v: number) => formatPercent(v, { maximumFractionDigits: 1 })
    const [a, b] = table
    if (a === undefined) return onSay({ lead: k.cardsNone, value: k.cardsTitle, note: k.cardsKey })
    if (b === undefined) {
      const r = scene.shares[a].indexOf(Math.max(...scene.shares[a]))
      return onSay({ lead: k.cardsMost.replace("{name}", names[a]), value: `${rowName(r, true)} ${share(scene.shares[a][r])}`, note: k.cardsKey })
    }
    const [most] = differences(scene, a, b)
    const both = `${names[a]} ${share(scene.shares[a][most.row])} · ${names[b]} ${share(scene.shares[b][most.row])}`
    const points = formatNumber(Math.abs(most.gap) * 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    if (Math.abs(most.gap) < ALIKE) return onSay({ lead: `${names[a]} × ${names[b]}`, value: k.cardsAlike, note: `${rowName(most.row, true)}: ${both}` })
    onSay({
      lead: k.cardsDiffer.replace("{a}", names[a]).replace("{b}", names[b]),
      value: rowName(most.row, true),
      note: k.cardsMore.replace("{name}", names[most.gap > 0 ? a : b]).replace("{points}", points),
      more: [k.cardsOf.replace("{shares}", both), k.cardsGone],
    })
  }, [table, scene, names, rowName, onSay])

  const rowAt = (p: Point | null) => {
    const { x, y, width, height } = frame.table
    if (!p || table.length === 0 || Math.abs(p.x - x) > width / 2) return null
    const { head, row } = cardGrid(width, height, scene.rows.length, labelWidth)
    const r = Math.floor((p.y - (y - height / 2 + head)) / row)
    return r >= 0 && r < scene.rows.length ? r : null
  }
  const raise = (i: number | null) => {
    if (engine.current?.raise(i)) go()
  }
  const taken = React.useRef(-1)
  const handlers = usePress({
    take: (p) => {
      taken.current = engine.current?.at(p) ?? -1
      return taken.current >= 0
    },
    onDrag: (p) => {
      const e = engine.current!
      if (reduced) return
      if (e.held === null) e.hold(taken.current, p)
      else e.moveTo(p)
      setTable((t) => (t.join() === e.shown.join() ? t : e.shown))
      go()
    },
    onDrop: (p, cancelled) => {
      if (!p.moved) return
      lay((e) => {
        if (reduced) e.hold(taken.current, p)
        if (cancelled) e.moveTo(frame.table)
        e.release()
      })
    },
    onTap: (p) => {
      const i = taken.current
      if (i < 0) return setHot(null)
      if (!engine.current!.table.includes(i)) return lay((e) => e.put(i))
      setHot(rowAt(p))
    },
    onHover: (p) => {
      const i = p && engine.current ? engine.current.at(p) : -1
      raise(i)
      setHot(i >= 0 && table.includes(i) ? rowAt(p) : null)
    },
    onTouch,
  })

  const grid = cardGrid(frame.table.width, frame.table.height, scene.rows.length, labelWidth)
  const detail =
    hot !== null && table.length > 0
      ? {
          title: rowName(hot, true),
          rows: table.map((i) => ({ label: names[i], value: `${formatPercent(scene.shares[i][hot], { maximumFractionDigits: 1 })} · ${measure.figure(scene.shares[i][hot] * data.cards[i].total)}` })),
          box: { x: frame.table.x - 20, y: frame.table.y - frame.table.height / 2 + grid.head + hot * grid.row, width: 40, height: grid.row },
        }
      : null

  return (
    <>
      <Overlay over={<svg className="size-full">{detail && <RowsTooltip {...detail} plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }} />}</svg>}>
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-cards={scene.id} {...handlers} />
      </Overlay>
      {/* The cards for the keyboard and a screen reader; a focused card rises from the hand. */}
      <KeyList>
        {data.cards.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={table.includes(i)}
              onFocus={() => raise(i)}
              onBlur={() => raise(null)}
              onClick={() => {
                onTouch()
                lay((e) => (e.table.includes(i) ? (e.table = e.table.filter((k) => k !== i)) : e.put(i)))
              }}
            >
              {names[i]}: {scene.rows.map((_, r) => `${labels[r]} ${formatPercent(scene.shares[i][r], { maximumFractionDigits: 1 })}`).join(", ")}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
