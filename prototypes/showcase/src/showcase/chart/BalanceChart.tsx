import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"

import { CLOSE, EVEN, heavier, match, openingPans, weigh, type Balance, type BalanceScene } from "../data/balance"
import { sum } from "../data/model"
import { displayValue, measure, withPeriod } from "../format"
import { BALANCE_MOTION } from "../looks"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { BalanceEngine, balanceFrame, nameSize, type Side } from "./balanceEngine"
import { chipAt, chipRow, drawChips, drawName } from "./canvasText"
import { textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The balance layout's chart. Any things on either pan; the beam tips to the side that comes to more, and the
// headline says which and by how much. Its angle follows one rule for every pair of sums (balanceEngine.ts),
// and the exact difference stands where the beam hangs.

const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v) => b.includes(v))

export function BalanceChart({
  data,
  scene,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Balance
  scene: BalanceScene
  /** Counts the presses of the scene bar's own button: it looks for what weighs the same as the left pan. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { things } = scene
  const small = plot.width < 600 || plot.height < 330
  const frame = React.useMemo(() => balanceFrame(plot, small), [plot, small])
  const names = React.useMemo(() => things.map((o) => displayValue(o.id)), [things])
  const [pans, setPans] = React.useState<{ left: readonly number[]; right: readonly number[] }>({ left: [], right: [] })
  const [hot, setHot] = React.useState<{ thing: number; spot: Rect } | null>(null)
  const amount = React.useCallback((list: readonly number[]) => sum(list.map((i) => things[i].now)), [things])
  const [left, right] = [amount(pans.left), amount(pans.right)]
  const chips = React.useMemo(() => {
    if (pans.left.length + pans.right.length === 0) return []
    const height = small ? 24 : 30
    const width = Math.max(90, 2 * (frame.arm - frame.pan))
    return chipRow([{ text: t.showcaseKit.balanceClear, color: null }], { x: frame.center - width / 2, y: frame.shelf.y - height - (small ? 6 : 12), width, height }, small ? 11 : 14)
  }, [pans, frame, small])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: BalanceEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const [ink, muted] = ["--ink", "--ink-muted"].map(color)
      const { center, top, pan, rope, shelf } = e.frame
      const line = (points: { x: number; y: number }[], stroke: string, width: number) => {
        g.beginPath()
        for (const p of points) g.lineTo(p.x, p.y)
        g.strokeStyle = stroke
        g.lineWidth = width
        g.stroke()
      }
      g.lineCap = g.lineJoin = "round"
      const foot = top + rope + (small ? 4 : 10)
      line([{ x: center, y: top }, { x: center, y: foot }], muted, small ? 3 : 4)
      line([{ x: center - pan * 0.28, y: foot }, { x: center + pan * 0.28, y: foot }], muted, small ? 4 : 6)
      const [l, r] = [e.sum(-1), e.sum(1)]
      for (const side of [-1, 1] as const) {
        const [end, p] = [e.end(side), e.pan(side)]
        line([{ x: p.x - pan, y: p.y }, end, { x: p.x + pan, y: p.y }], muted, 1.5)
        line([{ x: p.x - pan, y: p.y }, { x: p.x + pan, y: p.y }], e.over === side ? color("--accent") : ink, small ? 4 : 6)
        const [own, other] = side < 0 ? [l, r] : [r, l]
        g.fillStyle = own >= other ? ink : muted
        if (own > 0) drawName(g, css, measure.full(own), { x: p.x, y: p.y + (small ? 15 : 28) }, pan * 2, small ? 14 : 30, 700)
      }
      line([e.end(-1), e.end(1)], ink, small ? 4 : 6)
      g.fillStyle = color("--accent")
      g.beginPath()
      g.arc(center, top, small ? 6 : 9, 0, 2 * Math.PI)
      g.fill()
      g.globalAlpha = 0.3
      line([{ x: shelf.x, y: shelf.y }, { x: shelf.x + shelf.width, y: shelf.y }], muted, 1)
      g.globalAlpha = 1
      const order = e.weights.map((_, i) => i).sort((a, b) => Number(e.weights[a].held) - Number(e.weights[b].held))
      for (const i of order) {
        const w = e.weights[i]
        g.globalAlpha = hot && hot.thing !== i ? 0.55 : 1
        // What waits on the shelf is an outline: it weighs nothing yet.
        const waits = w.side === 0 && !w.held
        const alpha = g.globalAlpha
        g.fillStyle = g.strokeStyle = color(`--series-${things[i].color + 1}`)
        g.beginPath()
        g.arc(w.x, w.y, w.radius, 0, 2 * Math.PI)
        if (waits) g.globalAlpha = alpha * 0.16
        g.fill()
        g.globalAlpha = alpha
        if (waits) {
          g.lineWidth = small ? 1.2 : 1.8
          g.stroke()
        }
        const size = Math.min(small ? 13 : 26, nameSize(w.radius, textWidth(names[i], 1)))
        if (size >= 9) {
          g.font = `600 ${size}px ${css.fontFamily}`
          g.fillStyle = waits ? ink : color(`--on-series-${things[i].color + 1}`)
          g.fillText(names[i], w.x, w.y)
        } else if (w.side !== 0 || w.held) {
          g.fillStyle = ink
          drawName(g, css, names[i], { x: w.x, y: w.y - w.radius - 7 }, 2 * w.room, small ? 10 : 12)
        } else {
          // On the shelf the name stands below a small one.
          g.fillStyle = ink
          const lines = shelf.width < 600 && things.length > 7 ? 2 : 1
          drawName(g, css, names[i], { x: w.x, y: Math.min(w.y + w.radius + (small ? 7 : 11), shelf.y + shelf.height - 4) }, (shelf.width * lines) / things.length - 4, small ? 10 : 12)
        }
      }
      g.globalAlpha = 1
      drawChips(g, css, chips, small ? 11 : 14)
    },
    [names, things, small, hot, chips]
  )
  const { canvasRef, engine, change, go } = useCanvas<BalanceEngine>({ paint })

  React.useLayoutEffect(() => {
    change((e) => {
      if (e) {
        e.resize(frame)
        return e
      }
      return new BalanceEngine(
        frame,
        things.map((o) => o.now),
        names.map((n) => textWidth(n, 1))
      )
    })
  }, [change, frame, things, names])

  const tell = React.useCallback(() => {
    const e = engine.current
    if (e) setPans({ left: e.on(-1), right: e.on(1) })
    setHot(null)
    go()
  }, [engine, go])
  const timers = React.useRef<number[]>([])
  const stop = () => {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
  }
  /** Loads the pans one weight after another. */
  const load = React.useCallback(
    (next: { left: readonly number[]; right: readonly number[] }) => {
      stop()
      const e = engine.current
      if (!e) return
      const side = (i: number): Side => (next.left.includes(i) ? -1 : next.right.includes(i) ? 1 : 0)
      const changed = e.weights.flatMap((w, i) => (w.side === side(i) ? [] : [i])).sort((a, b) => Math.abs(side(a)) - Math.abs(side(b)) || side(a) - side(b))
      timers.current = changed.map((i, k) =>
        window.setTimeout(() => {
          e.drop(i, side(i))
          tell()
        }, k * BALANCE_MOTION.each)
      )
    },
    [engine, tell]
  )
  React.useEffect(() => {
    timers.current = [window.setTimeout(() => load(openingPans(things)), BALANCE_MOTION.wait)]
    return stop
  }, [things, load])

  const seek = React.useCallback(() => {
    const e = engine.current
    if (!e) return
    const [l, r] = [e.on(-1), e.on(1)]
    if (l.length + r.length === 0) return load(openingPans(things))
    const kept = l.length > 0 ? l : r
    const found = match(things, amount(kept), things.map((_, i) => i).filter((i) => !kept.includes(i)))
    const off = (a: readonly number[], b: readonly number[]) => heavier(amount(a), amount(b))
    if (l.length === 0 || (!same(found, r) && off(l, found) < off(l, r))) return load({ left: kept, right: found })
    // Nothing comes closer: the next thing takes its turn, one that others come close to when there is one.
    const turns = things.map((_, k) => weigh(things, (Math.min(...l) + 1 + k) % things.length)).filter((pans) => !same(pans.left, l) && !same(pans.left, r))
    const turn = turns.find((pans) => off(pans.left, pans.right) < CLOSE) ?? turns[0]
    if (turn) load(turn)
  }, [engine, things, amount, load])
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    seek()
  }, [acts, seek])

  React.useEffect(() => {
    const k = t.showcaseKit
    const title = (list: readonly number[]) => (list.length > 2 ? k.dropletsMany.replace("{name}", names[list[0]]).replace("{count}", String(list.length - 1)) : list.map((i) => names[i]).join(" + "))
    if (!left && !right) return onSay({ lead: t.showcase.measureTitle, value: measure.full(data.total), note: k.balanceKey })
    if (!left || !right) return onSay({ lead: title(left ? pans.left : pans.right), value: measure.full(left || right), note: k.balanceOther })
    const more = heavier(left, right)
    // The difference of the two sums as they are written, so that it can be checked by eye.
    const whole = (v: number) => (Math.max(left, right) >= 1000 ? Math.round(v) : v)
    const gap = Math.abs(whole(left) - whole(right))
    const best = same(pans.right, match(things, left, things.map((_, i) => i).filter((i) => !pans.left.includes(i))))
    const even = Math.abs(left - right) / Math.max(left, right) < EVEN
    const winner = left > right ? pans.left : pans.right
    const by = formatPercent(more, { maximumFractionDigits: more < 0.1 ? 1 : 0 })
    onSay({
      lead: k.balanceLead.replace("{a}", title(pans.left)).replace("{b}", title(pans.right)),
      value: even ? k.balanceEven : k.balanceMore.replace("{side}", winner.length === 1 ? names[winner[0]] : left > right ? k.balanceLeft : k.balanceRight).replace("{value}", measure.short(gap)),
      note: even ? k.balanceGap.replace("{value}", measure.full(gap)) : k.balanceBy.replace("{share}", by),
      more: [...(best ? [k.balanceBest.replace("{name}", title(pans.left))] : []), k.balanceKey],
    })
  }, [pans, left, right, things, names, data, onSay])

  const taken = React.useRef<number | null>(null)
  const handlers = usePress({
    take: (p) => {
      stop()
      if (chipAt(chips, p)) return true
      const thing = engine.current?.at(p) ?? null
      taken.current = thing
      return thing !== null
    },
    onDrag: (p) => {
      if (taken.current === null) return
      engine.current?.carry(taken.current, p)
      go()
    },
    onDrop: (p, cancelled) => {
      const e = engine.current
      const thing = taken.current
      taken.current = null
      if (!e || thing === null || !p.moved) return
      e.drop(thing, cancelled ? undefined : e.sideAt(p))
      tell()
    },
    onTap: (p) => {
      if (chipAt(chips, p)) return load({ left: [], right: [] })
      const e = engine.current
      const thing = e?.at(p) ?? null
      if (!e || thing === null) return setHot(null)
      e.toggle(thing)
      tell()
    },
    onHover: (p) => {
      const e = engine.current
      const thing = p && e ? e.at(p) : null
      setHot((h) => {
        if (thing === null) return null
        if (h?.thing === thing) return h
        const w = e!.weights[thing]
        return { thing, spot: { x: w.x - w.radius, y: w.y - w.radius, width: 2 * w.radius, height: 2 * w.radius } }
      })
    },
    onTouch,
  })

  const over = hot && things[hot.thing]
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
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-balance={scene.id} {...handlers} />
      </Overlay>
      {/* The weights for the keyboard and a screen reader: a press goes to the lighter pan, or back. */}
      <KeyList>
        {things.map((o, i) => (
          <li key={o.id}>
            <button
              type="button"
              aria-pressed={pans.left.includes(i) || pans.right.includes(i)}
              onClick={() => {
                onTouch()
                stop()
                engine.current?.toggle(i)
                tell()
              }}
            >
              {names[i]}: {measure.full(o.now)}
            </button>
          </li>
        ))}
      </KeyList>
    </>
  )
}
