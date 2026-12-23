import * as React from "react"

import { formatPercent, t } from "@/i18n"

import { ballOf, grainOf, grainsOf, hardest, passing, sameGate, stopped, widest, type Flow, type FlowScene, type Gate } from "../data/flow"
import { OTHER } from "../data/model"
import { displayValue, measure } from "../format"
import { levelName } from "../plays"
import { LIMITS } from "../recipe.types"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { chipAt, chipRow, drawChips, drawName } from "./canvasText"
import { FlowEngine } from "./flowEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The flow layout's chart: the total as a river of grains, each the same amount, from one field through the
// series to another. A press closes a bar like a sluice: its grains pile up, and what is left runs on. A
// closed bar is "if it were not there"; the real total stands beside it.

/** A press held longer than this, in ms, closes only while it lasts. */
const HOLD = 450
/** How long the open river is seen before it closes while playing, in ms. */
const SHOW = 2600
const percent = (v: number) => formatPercent(v, { maximumFractionDigits: 1 })

type Hot = { node: Gate } | { link: number; from: Gate; to: Gate; value: number }

export function FlowChart({
  data,
  scene,
  playing,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  data: Flow
  scene: FlowScene
  /** While the screen plays, the largest of the series closes once in every scene, and opens when it stops. */
  playing: boolean
  /** Counts the presses of the scene bar's own button: the next bar of the series closes, and after the last one all are open. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const small = plot.width < 600 || plot.height < 330
  const size = small ? 11 : 14
  const grain = React.useMemo(() => grainOf(data.total, small ? LIMITS.flow.smallGrains : LIMITS.flow.grains), [data, small])
  const names = React.useMemo(() => scene.columns.map((c) => c.nodes.map((n) => displayValue(n.id))), [scene])
  /** What each column is, over it: the river is read before it is touched. */
  const titles = React.useMemo(() => scene.columns.map((c) => levelName(c)), [scene])
  const frame = React.useMemo(() => {
    const head = small ? 20 : 32
    const strip = small ? 24 : 30
    const ends = [names[0], names.at(-1)!].flat()
    const side = Math.min(plot.width * 0.24, Math.max(...ends.map((n) => textWidth(n, size)), ...scene.columns.flatMap((c) => c.nodes.map((n) => textWidth(measure.short(n.value), size)))) * 1.08 + (small ? 14 : 34))
    // The balls that wait in front of the river stand between the names and the bars.
    const most = Math.min(plot.width * 0.16, small ? 100 : 170)
    const nodes = scene.columns[0].nodes
    const high = plot.height - head - strip - (small ? 8 : 18)
    const slot = (Math.min(...nodes.map((n) => n.value)) / data.total) * high * 0.85 + Math.min(16, high * 0.035)
    const rows = Math.max(1, Math.min(3, Math.floor(slot / (small ? 6 : 9))))
    const gap = Math.max(small ? 6 : 9, Math.min(small ? 8 : 13, slot / rows))
    const ball = ballOf(scene, Math.max(4, Math.floor((most - 16) / gap) - 1) * rows)
    const lead = (Math.ceil(Math.max(...nodes.map((n) => n.value)) / ball / rows) + 1) * gap + 14
    return { lead, queue: { gap, rows, ball }, area: { x: plot.x, y: plot.y + 4 + head, width: plot.width, height: plot.height - head - strip - (small ? 8 : 18) }, bar: small ? 10 : 16, side, chips: { x: plot.x, y: plot.y + plot.height - strip, width: plot.width, height: strip } }
  }, [plot, small, size, names, scene, data])
  /** As large as leaves the river its water: the grains cover about a quarter of it. */
  const radius = React.useMemo(() => Math.max(1.2, Math.min(3.2, Math.sqrt((frame.area.width * frame.area.height * 0.2) / Math.max(1, data.total / grain) / Math.PI / 1.6))), [frame, data, grain])
  const [gates, setGates] = React.useState<readonly Gate[]>([])
  const [hot, setHot] = React.useState<(Hot & { spot: Rect }) | null>(null)
  const nameOf = React.useCallback((g: Gate) => names[g.column][g.node], [names])
  const chips = React.useMemo(() => (gates.length === 0 ? [] : chipRow(gates.map((g) => ({ text: `+ ${nameOf(g)}`, color: scene.columns[g.column].nodes[g.node].color })), frame.chips, size)), [gates, nameOf, scene, frame, size])

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: FlowEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const tint = (c: number | null) => (c === null ? color("--ink-muted") : color(`--series-${c + 1}`))
      const lit = (cell: number) => {
        if (!hot) return true
        if ("link" in hot) return e.links[hot.link].cells.includes(cell)
        return scene.cells[cell].at[hot.node.column] === hot.node.node
      }
      const seriesOf = (cell: number) => scene.columns[scene.series].nodes[scene.cells[cell].at[scene.series]].color
      for (const l of e.links) {
        const [a, b] = [e.boxes[l.from.column][l.from.node], e.boxes[l.to.column][l.to.node]]
        const [x0, x1] = [a.x + a.width, b.x]
        const band = (share: number, alpha: number) => {
          const [p, q] = [(l.h0 * share) / 2, (l.h1 * share) / 2]
          const m = (x0 + x1) / 2
          g.beginPath()
          g.moveTo(x0, l.y0 - p)
          g.bezierCurveTo(m, l.y0 - p, m, l.y1 - q, x1, l.y1 - q)
          g.lineTo(x1, l.y1 + q)
          g.bezierCurveTo(m, l.y1 + q, m, l.y0 + p, x0, l.y0 + p)
          g.globalAlpha = alpha
          g.fillStyle = tint(seriesOf(l.cells[0]))
          g.fill()
        }
        const runs = l.cells.filter((c) => !stopped(scene.cells[c], gates)).reduce((s, c) => s + scene.cells[c].value, 0) / l.value
        band(1, 0.07)
        if (runs > 0) band(runs, hot ? 0.05 : 0.16)
        // Under the pointer only what belongs to it is lit: of a bar, its own part of a stream further on.
        if (hot) {
          const own = l.cells.filter((c) => lit(c) && !stopped(scene.cells[c], gates)).reduce((s, c) => s + scene.cells[c].value, 0) / l.value
          if (own > 0) band(own, 0.3)
        }
      }
      g.globalAlpha = 1
      const groups = new Map<string, Path2D>()
      for (const o of e.grains) {
        if (e.hidden(o)) continue
        const key = `${seriesOf(o.cell) ?? ""}|${lit(o.cell) ? 1 : 0.15}`
        let path = groups.get(key)
        if (!path) groups.set(key, (path = new Path2D()))
        path.moveTo(o.x + e.radius, o.y)
        path.arc(o.x, o.y, e.radius, 0, 2 * Math.PI)
      }
      for (const [key, path] of groups) {
        const [c, alpha] = key.split("|")
        g.globalAlpha = Number(alpha)
        g.fillStyle = tint(c === "" ? null : Number(c))
        g.fill(path)
      }
      g.globalAlpha = 1
      const last = scene.columns.length - 1
      titles.forEach((title, j) => {
        const b = e.boxes[j][0]
        const letters = small ? 11 : 15
        g.font = `700 ${letters}px ${css.fontFamily}`
        g.fillStyle = color("--ink")
        g.textAlign = j === 0 ? "right" : j === last ? "left" : "center"
        const room = j === 0 || j === last ? frame.side + b.width + (j === 0 ? frame.lead : 0) : (frame.area.width - 2 * frame.side - frame.lead) / last
        g.fillText(fitText(title, room, letters), j === 0 ? b.x + b.width : j === last ? b.x : b.cx, frame.area.y - (small ? 11 : 18))
        g.textAlign = "center"
      })
      scene.columns.forEach((column, j) =>
        column.nodes.forEach((n, i) => {
          const b = e.boxes[j][i]
          const shut = gates.some((o) => sameGate(o, { column: j, node: i }))
          const own = n.color === null ? color("--ink") : tint(n.color)
          const share = passing(scene, gates, { column: j, node: i }) / n.value
          g.fillStyle = own
          g.globalAlpha = 0.25
          g.beginPath()
          g.roundRect(b.x, b.y, b.width, b.height, 3)
          g.fill()
          g.globalAlpha = 1
          if (share > 0) {
            g.beginPath()
            g.roundRect(b.x, b.y + (b.height * (1 - share)) / 2, b.width, b.height * share, 3)
            g.fill()
          }
          if (j === 0) {
            // Its amount as balls to count: the way they take in is as long as the source is large.
            const { gap, rows, ball } = frame.queue
            const many = n.value / ball
            const from = e.queue * rows
            for (let q = Math.floor(from); q < from + many; q++) {
              const part = Math.min(q + 1, from + many) - Math.max(q, from)
              if (part <= 0) continue
              const [col, row] = [Math.floor(q / rows), q % rows]
              g.globalAlpha = q + 0.5 - from <= share * many ? 1 : 0.22
              g.fillStyle = own
              g.beginPath()
              g.arc(b.x - 5 - (col + 0.5 - e.queue) * gap, b.y + b.height / 2 + (row - (rows - 1) / 2) * gap, (gap / 2 - 0.8) * Math.sqrt(part), 0, 2 * Math.PI)
              g.fill()
            }
            g.globalAlpha = 1
          }
          if (shut) {
            // The sluice is down: a plate over the bar.
            g.fillStyle = color("--stage")
            g.strokeStyle = color("--ink")
            g.lineWidth = 2
            g.beginPath()
            g.roundRect(b.x - 3, b.y - 3, b.width + 6, b.height + 6, 5)
            g.fill()
            g.stroke()
          }
          const room = b.height + Math.min(16, frame.area.height * 0.035)
          if (room < size && !shut) return
          const y = b.y + b.height / 2
          const two = room > size * 2.5
          const inner = j > 0 && j < last
          const value = measure.short(share * n.value)
          g.font = `600 ${size}px ${css.fontFamily}`
          if (inner) {
            const width = textWidth(names[j][i], size) * 1.08 + 14
            g.fillStyle = color("--stage")
            g.globalAlpha = 0.82
            g.beginPath()
            g.roundRect(b.x + b.width + 5, y - size * 0.8, width, size * 1.6, size * 0.8)
            g.fill()
            g.globalAlpha = 1
            g.fillStyle = color("--ink")
            drawName(g, css, names[j][i], { x: b.x + b.width + 5 + width / 2, y }, width, size, 600)
            return
          }
          const wide = frame.side - (small ? 8 : 20)
          const put = (text: string, dy: number, weight: number, name: string) => {
            g.fillStyle = color(name)
            g.font = `${weight} ${size}px ${css.fontFamily}`
            g.textAlign = j === 0 ? "right" : "left"
            g.fillText(fitText(text, wide, size), j === 0 ? b.x - frame.lead : b.x + b.width + 8, y + dy)
            g.textAlign = "center"
          }
          put(names[j][i], two ? -size * 0.65 : 0, 600, "--ink")
          if (two) put(value, size * 0.65, 500, share < 1 - 1e-6 ? "--ink" : "--ink-muted")
        })
      )
      drawChips(g, css, chips, size)
    },
    [scene, names, titles, gates, hot, chips, frame, size, small]
  )
  const { canvasRef, engine, change: set, go } = useCanvas<FlowEngine>({ paint })

  const made = React.useRef<number | null>(null)
  React.useLayoutEffect(() => {
    set((e) => {
      if (e && made.current === grain) {
        e.resize(frame, radius)
        return e
      }
      made.current = grain
      const next = new FlowEngine(scene, grainsOf(scene.cells, grain), radius, frame)
      if (e) next.setGates(e.gates)
      return next
    })
  }, [set, scene, grain, radius, frame])

  const close = React.useCallback(
    (next: readonly Gate[]) => {
      engine.current?.setGates(next)
      setGates(next)
      setHot(null)
      go()
    },
    [engine, go]
  )
  const toggle = React.useCallback(
    (g: Gate) => {
      const now = engine.current?.gates ?? []
      close(now.some((o) => sameGate(o, g)) ? now.filter((o) => !sameGate(o, g)) : [...now, g])
    },
    [engine, close]
  )
  const open = React.useCallback(
    (g: Gate) => {
      const now = engine.current?.gates ?? []
      if (now.some((o) => sameGate(o, g))) close(now.filter((o) => !sameGate(o, g)))
    },
    [engine, close]
  )
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    const now = engine.current?.gates ?? []
    const at = now.length === 1 && now[0].column === scene.series ? now[0].node + 1 : 0
    close(at < scene.columns[scene.series].nodes.length ? [{ column: scene.series, node: at }] : [])
  }, [acts, engine, scene, close])

  React.useEffect(() => {
    if (!playing) return
    const { nodes } = scene.columns[scene.series]
    const largest = nodes.reduce((best, n, i) => (n.id !== OTHER && n.value > nodes[best].value ? i : best), 0)
    const shown = { column: scene.series, node: largest }
    const timer = window.setTimeout(() => close([shown]), SHOW)
    return () => {
      window.clearTimeout(timer)
      // Only its own: the press that stopped the playing may have closed another one.
      open(shown)
    }
  }, [playing, scene, close, open])

  React.useEffect(() => {
    const k = t.showcaseKit
    const title = t.showcase.measureTitle
    const each = k.flowGrain.replace("{value}", measure.short(grain)).replace("{ball}", measure.short(frame.queue.ball))
    if (gates.length === 0) {
      const most = widest(scene)
      const wide = k.flowWidest.replace("{from}", nameOf(most.from)).replace("{to}", nameOf(most.to)).replace("{value}", measure.full(most.value))
      return onSay({ lead: k.flowLead.replace("{measure}", title).replace("{way}", titles.join(" → ")), value: measure.full(data.total), note: `${each} · ${wide} · ${k.flowKey}` })
    }
    const left = passing(scene, gates)
    const hit = hardest(scene, gates)
    // The three figures add up as written.
    const off = Math.round(data.total) - Math.round(left)
    const parts = [
      k.flowReal.replace("{value}", measure.full(data.total)).replace("{off}", measure.full(off)).replace("{share}", percent(off / data.total)),
      ...(hit ? [k.flowHardest.replace("{name}", nameOf(hit)).replace("{share}", percent(hit.share))] : []),
      k.flowBack,
    ]
    onSay({ lead: k.flowWithout.replace("{names}", gates.map(nameOf).join(k.knockoutAnd)), value: measure.full(left), note: parts.join(" · ") })
  }, [gates, grain, frame.queue.ball, scene, data, titles, nameOf, onSay])

  const spotOf = (e: FlowEngine, h: Hot, p: { x: number; y: number }): Rect => ("node" in h ? e.boxes[h.node.column][h.node.node] : { x: p.x - 4, y: p.y - 4, width: 8, height: 8 })
  const at = (e: FlowEngine, p: { x: number; y: number }): Hot | null => {
    const node = e.node(p)
    if (node) return { node }
    const link = e.link(p)
    if (link === null) return null
    const { from, to, value } = e.links[link]
    return { link, from, to, value }
  }
  /** The bar that was pressed, since when, and whether this press closed it. */
  const taken = React.useRef<{ gate: Gate; since: number; closed: boolean } | null>(null)
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      taken.current = null
      if (!e) return false
      if (chipAt(chips, p)) return true
      const gate = e.node(p)
      if (!gate) return false
      const closed = !e.gates.some((o) => sameGate(o, gate))
      taken.current = { gate, since: performance.now(), closed }
      if (closed) toggle(gate)
      return true
    },
    onDrag: () => {},
    onDrop: (_, cancelled) => {
      const held = taken.current
      if (!held) return
      // A short press leaves it closed; a long one, or one the system took away, opens it again. A press on a closed one opens it.
      if (!held.closed || cancelled || performance.now() - held.since > HOLD) toggle(held.gate)
    },
    onTap: (p) => {
      const e = engine.current
      if (!e || taken.current) return
      const chip = chipAt(chips, p)
      if (chip) return toggle(gates[chips.indexOf(chip)])
      const h = at(e, p)
      setHot(h && { ...h, spot: spotOf(e, h, p) })
    },
    onHover: (p) => {
      const e = engine.current
      const h = p && e ? at(e, p) : null
      setHot((old) => (!h || !e || !p ? null : old && "node" in old && "node" in h && sameGate(old.node, h.node) ? old : old && "link" in old && "link" in h && old.link === h.link ? old : { ...h, spot: spotOf(e, h, p) }))
    },
    onStep,
    onTouch,
  })

  const card =
    hot &&
    ("node" in hot
      ? { name: nameOf(hot.node), value: scene.columns[hot.node.column].nodes[hot.node.node].value, runs: passing(scene, gates, hot.node) }
      : { name: `${nameOf(hot.from)} → ${nameOf(hot.to)}`, value: hot.value, runs: passing({ ...scene, cells: scene.cells.filter((c) => c.at[hot.from.column] === hot.from.node && c.at[hot.to.column] === hot.to.node) }, gates) })
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && card && (
              <RowsTooltip
                title={card.name}
                rows={[
                  // With a bar closed, what is left stands first: the figure beside the bar says the same.
                  ...(card.runs < card.value * (1 - 1e-6) ? [{ label: t.showcaseKit.flowLeft, value: measure.full(card.runs) }] : []),
                  { label: t.showcase.measureTitle, value: measure.full(card.value) },
                  { label: t.showcaseKit.flowShare, value: percent(card.value / data.total) },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-pointer touch-none" aria-hidden="true" data-flow={scene.id} {...handlers} />
      </Overlay>
      {/* The bars, for the keyboard and a screen reader. */}
      <ul className="sr-only">
        {scene.columns.flatMap((c, column) =>
          c.nodes.map((n, node) => (
            <li key={`${column} ${n.id}`}>
              <button
                type="button"
                aria-pressed={!gates.some((g) => sameGate(g, { column, node }))}
                onClick={() => {
                  onTouch()
                  toggle({ column, node })
                }}
              >
                {names[column][node]}: {measure.full(passing(scene, gates, { column, node }))}
              </button>
            </li>
          ))
        )}
      </ul>
    </>
  )
}
