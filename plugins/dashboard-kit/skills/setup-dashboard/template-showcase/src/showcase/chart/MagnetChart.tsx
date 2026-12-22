import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"

import type { Magnets, Property } from "../data/magnets"
import { sum } from "../data/model"
import { displayValue, formatKpi, measure, seriesName } from "../format"
import { recipe } from "../recipe"
import type { KpiKey } from "../recipe.types"
import type { Selection } from "../select"
import { Overlay } from "../stage/Overlay"
import { bodyAt, nameOn } from "./balls"
import { textWidth, type Rect } from "./layout"
import { freePlace, MagnetEngine, magnetPlaces, magnetRadii, type Magnet } from "./magnetEngine"
import { RowsTooltip } from "./RowsTooltip"
import { useBalls, type Point } from "./useBalls"
import { useLasso } from "./useLasso"

// The magnets layout's chart: the things are circles on one canvas; the magnets are SVG over it. A
// magnet stands for one property and draws the things that have much of it. Drag a magnet and
// they follow; the ones on the shelf at the bottom pull nothing until they are placed.
// Reduced motion shows every end state at once.

/** Opacity of the circles outside the lit group (as in MainChart). */
const DIM = 0.22
const PILL = 34
const SHELF_ROW = 42
/** A press on a magnet that moves further than this, in px, drags it; less is a tap. */
const TAP = 5

type Place = { x: number; y: number }

function propertyName(p: Property) {
  if (p.kind === "growth") return t.showcaseKit.sceneGrowth
  if (p.kind === "size") return t.showcaseKit.magnetSize
  return p.kind === "kpi" ? t.showcase.kpis[p.key as KpiKey] : seriesName(p.key)
}

function propertyValue(p: Property, i: number) {
  const v = p.values[i]
  if (v === null) return p.kind === "growth" ? t.showcaseKit.splitNew : "—"
  if (p.kind === "growth") return formatDelta(v, { minimumFractionDigits: 1 }).text
  if (p.kind === "size") return measure.figure(v)
  if (p.kind === "series") return formatPercent(v, { maximumFractionDigits: 1 })
  return formatKpi(v, recipe.kpis.find((k) => k.id === p.key)!)
}

/** Rows of pills, centered, from the top of the shelf down. */
function shelfPlaces(widths: number[], plot: Rect): { places: Place[]; rows: number } {
  const rows: number[][] = [[]]
  let used = 0
  widths.forEach((w, i) => {
    if (rows.at(-1)!.length && used + w > plot.width - 16) {
      rows.push([])
      used = 0
    }
    rows.at(-1)!.push(i)
    used += w + 8
  })
  const places: Place[] = []
  rows.forEach((row, r) => {
    let x = plot.x + (plot.width - row.reduce((a, i) => a + widths[i] + 8, -8)) / 2
    for (const i of row) {
      places[i] = { x: x + widths[i] / 2, y: plot.y + plot.height - (rows.length - r - 0.5) * SHELF_ROW }
      x += widths[i] + 8
    }
  })
  return { places, rows: rows.length }
}

export function MagnetChart({
  magnets: data,
  scene,
  resets,
  plot,
  selection,
  onSelect,
  onStep,
  onTouch,
}: {
  magnets: Magnets
  /** Index of the shown scene: which magnets stand where at first. */
  scene: number
  /** Counts the presses of the reset button: the magnets go back to the scene's places. */
  resets: number
  plot: Rect
  /** A lit group, as a series selection. */
  selection: Selection | null
  onSelect: (next: Selection | null) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const shown = data.scenes[Math.min(scene, data.scenes.length - 1)]
  const upright = plot.height > plot.width
  /** Where the magnets stand, as shares of the field; the others lie on the shelf. */
  const places = React.useMemo(() => {
    const at = magnetPlaces(shown.on.length, upright)
    return Object.fromEntries(shown.on.map((id, i) => [id, at[i]])) as Record<string, Place>
  }, [shown, upright])
  const [placed, setPlaced] = React.useState({ places, resets, now: places })
  if (placed.places !== places || placed.resets !== resets) setPlaced({ places, resets, now: places })
  const standing = placed.now
  const setStanding = (now: Record<string, Place>) => setPlaced((p) => ({ ...p, now }))

  const names = React.useMemo(() => data.list.map((x) => displayValue(x.id)), [data])
  const pills = React.useMemo(() => data.properties.map((p) => ({ property: p, name: propertyName(p) })).map((p) => ({ ...p, width: textWidth(p.name, 14) * 1.08 + 30 })), [data])
  // The shelf keeps the height that all its magnets need, so taking one away moves nothing.
  const field = React.useMemo<Rect>(() => ({ ...plot, height: plot.height - shelfPlaces(pills.map((p) => p.width), plot).rows * SHELF_ROW - 6 }), [plot, pills])
  const magnets = React.useMemo<Magnet[]>(() => {
    const off = pills.filter((p) => !standing[p.property.id])
    const shelf = shelfPlaces(off.map((p) => p.width), plot).places
    return pills.map((p) => {
      const at = standing[p.property.id]
      const clampX = (x: number) => Math.max(field.x + p.width / 2 + 6, Math.min(field.x + field.width - p.width / 2 - 6, x))
      const spot = at ? { x: clampX(field.x + at.x * field.width), y: Math.max(field.y + PILL / 2, Math.min(field.y + field.height - PILL / 2, field.y + at.y * field.height)) } : shelf[off.indexOf(p)]
      return { id: p.property.id, ...spot, width: p.width, height: PILL, on: !!at, pull: p.property.pull }
    })
  }, [pills, standing, field, plot])
  const radii = React.useMemo(() => magnetRadii(field, data.list.map((x) => x.now)), [field, data])

  /** Smaller fields of force where the plot is low (a phone held sideways). */
  const halo = Math.max(0.35, Math.min(1, field.height / 440))
  const lit = selection?.kind === "series" ? data.roots.indexOf(selection.series) : -1
  const [hot, setHot] = React.useState<{ index: number; box: Rect } | null>(null)
  const nodes = React.useRef(new Map<string, SVGGElement>())

  const total = React.useMemo(() => sum(data.list.map((x) => x.now)), [data])
  const lasso = useLasso({
    marks: () => (engine.current?.balls ?? []).map(({ x, y, r }, i) => ({ x, y, r, now: data.list[i].now, was: data.list[i].was })),
    total,
    area: field,
    scene: magnets,
  })
  const { members, clear } = lasso

  const shrank = React.useMemo(() => data.list.map((x) => x.was > 0 && x.now < x.was), [data])
  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: MagnetEngine, css: CSSStyleDeclaration) => {
      const accent = css.getPropertyValue("--accent")
      for (const m of e.magnets) {
        nodes.current.get(m.id)?.setAttribute("transform", `translate(${m.x} ${m.y})`)
        if (!m.on) continue
        // The field around a magnet that pulls.
        g.fillStyle = accent
        g.globalAlpha = 0.05
        for (const size of [18, 40, 68]) {
          const out = size * halo
          g.beginPath()
          g.roundRect(m.x - m.width / 2 - out, m.y - PILL / 2 - out, m.width + 2 * out, PILL + 2 * out, PILL / 2 + out)
          g.fill()
        }
      }
      if (hot && e.balls[hot.index]) {
        // Why it is there: a line to every magnet, as strong as its pull.
        const b = e.balls[hot.index]
        g.strokeStyle = accent
        for (const m of e.magnets) {
          const pull = m.on ? (m.pull[hot.index] ?? 0) : 0
          if (pull <= 0) continue
          g.globalAlpha = 0.25 + 0.6 * pull
          g.lineWidth = 1 + 6 * pull
          g.beginPath()
          g.moveTo(b.x, b.y)
          g.lineTo(m.x, m.y)
          g.stroke()
        }
      }
      e.balls.forEach((b, i) => {
        const { root } = data.list[i]
        g.globalAlpha = (members ? !members.includes(i) : lit >= 0 && lit !== root) ? DIM : 1
        g.fillStyle = css.getPropertyValue(`--series-${root + 1}`)
        g.beginPath()
        g.arc(b.x, b.y, b.r, 0, 2 * Math.PI)
        // Nothing to compare for a magnet that stands here (no period before): only an outline, so it does not read as "little of it".
        const unknown = data.properties.some((p) => p.values[i] === null && e.magnets.some((m) => m.on && m.id === p.id))
        if (unknown) {
          g.globalAlpha *= 0.25
          g.fill()
          g.globalAlpha /= 0.25
          g.strokeStyle = g.fillStyle
          g.lineWidth = 2
          g.setLineDash([5, 4])
          g.stroke()
          g.setLineDash([])
        } else g.fill()
        const name = nameOn(textWidth, names[i], b.r, 13)
        if (name) {
          g.font = `600 ${name.size}px ${css.fontFamily}`
          g.fillStyle = css.getPropertyValue(unknown ? "--ink" : `--on-series-${root + 1}`)
          name.lines.forEach((text, k) => g.fillText(text, b.x, b.y + (k - (name.lines.length - 1) / 2) * name.size * 1.15))
        }
        // Next to the growth magnet the order alone does not tell who shrank: a small ▼ does.
        if (shrank[i] && b.r > 10 && e.magnets.some((m) => m.on && m.id === "growth")) {
          const size = Math.max(3.5, Math.min(6, b.r * 0.16))
          const y = b.y + b.r * 0.78
          g.fillStyle = css.getPropertyValue(`--on-series-${root + 1}`)
          g.beginPath()
          g.moveTo(b.x - size, y - size * 0.6)
          g.lineTo(b.x + size, y - size * 0.6)
          g.lineTo(b.x, y + size * 0.7)
          g.fill()
        }
        if (b.held || hot?.index === i) {
          g.strokeStyle = css.getPropertyValue("--ink")
          g.lineWidth = 2
          g.beginPath()
          g.arc(b.x, b.y, b.r + 2, 0, 2 * Math.PI)
          g.stroke()
        }
      })
    },
    [data, names, shrank, lit, hot, halo, members]
  )

  const show = (p: Point | null) => {
    const e = engine.current
    const index = p && e ? bodyAt(e.balls, p.x, p.y) : -1
    const b = e?.balls[index]
    setHot((h) => (!b ? null : h?.index === index ? h : { index, box: { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r } }))
  }
  const { canvasRef, engine, handlers, change, run, reduced } = useBalls<MagnetEngine>({
    paint,
    onHover: show,
    onTap: (ball, p, mouse) => {
      show(p)
      // A tap shows the values; a mouse, which shows them on hover, lights the group.
      if (mouse) onSelect(ball < 0 ? null : { kind: "series", series: data.roots[data.list[ball].root] })
    },
    onStep,
    onTouch,
    lasso,
  })
  React.useLayoutEffect(() => {
    change((e) => {
      if (e?.balls.length !== radii.length) return new MagnetEngine(field, radii, magnets)
      e.arrange(field, radii, magnets)
      return e
    })
  }, [magnets, field, radii, change])

  // Details belong to the arrangement they were opened in.
  const [hotOf, setHotOf] = React.useState(magnets)
  if (hotOf !== magnets) {
    setHotOf(magnets)
    setHot(null)
  }

  const drag = React.useRef<{ id: string; x: number; y: number; dx: number; dy: number; moved: boolean } | null>(null)
  const without = (id: string) => Object.fromEntries(Object.entries(standing).filter(([k]) => k !== id))
  const share = (p: Point): Place => ({ x: (p.x - field.x) / field.width, y: (p.y - field.y) / field.height })
  const toggle = (id: string) => {
    onTouch()
    setStanding(standing[id] ? without(id) : { ...standing, [id]: freePlace(Object.values(standing)) })
  }
  /** The pointer on the canvas under the magnets. */
  const at = (ev: React.PointerEvent): Point => {
    const box = canvasRef.current!.getBoundingClientRect()
    return { x: ev.clientX - box.left, y: ev.clientY - box.top }
  }

  const rows = hot
    ? data.properties.filter((p) => p.kind === "size" || p.kind === "growth" || standing[p.id]).map((p) => ({ label: propertyName(p), value: propertyValue(p, hot.index) }))
    : []
  const group = (i: number) => displayValue(data.roots[data.list[i].root])

  const svg = (
    <svg className="size-full">
      {lasso.node}
      {pills.map(({ property, name, width }) => {
        const on = !!standing[property.id]
        return (
          <g
            key={property.id}
            ref={(el) => {
              if (el) nodes.current.set(property.id, el)
              else nodes.current.delete(property.id)
            }}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={t.showcaseKit.magnetLabel.replace("{name}", name)}
            data-magnet={property.id}
            className="group pointer-events-auto cursor-grab touch-none outline-none active:cursor-grabbing"
            onPointerDown={(ev) => {
              onTouch()
              setHot(null)
              clear()
              const p = at(ev)
              const m = engine.current?.magnets.find((o) => o.id === property.id)
              drag.current = { id: property.id, ...p, dx: (m?.x ?? p.x) - p.x, dy: (m?.y ?? p.y) - p.y, moved: false }
              ev.currentTarget.setPointerCapture(ev.pointerId)
            }}
            onPointerMove={(ev) => {
              const d = drag.current
              if (!d) return
              const p = at(ev)
              if (!d.moved && Math.hypot(p.x - d.x, p.y - d.y) <= TAP) return
              d.moved = true
              // With reduced motion only the magnet follows; the things stand in their new places when it is let go.
              if (reduced) nodes.current.get(d.id)?.setAttribute("transform", `translate(${p.x + d.dx} ${p.y + d.dy})`)
              else {
                engine.current?.drag(d.id, { x: p.x + d.dx, y: p.y + d.dy })
                run()
              }
            }}
            onPointerUp={(ev) => {
              const d = drag.current
              drag.current = null
              if (!d) return
              if (!d.moved) return toggle(d.id)
              const p = at(ev)
              // Let go over the shelf, it goes back there.
              setStanding(p.y > field.y + field.height + 4 ? without(d.id) : { ...standing, [d.id]: share({ x: p.x + d.dx, y: p.y + d.dy }) })
            }}
            onPointerCancel={() => {
              drag.current = null
              setStanding({ ...standing })
            }}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" || ev.key === " ") toggle(property.id)
              else if (on && ev.key.startsWith("Arrow")) {
                const { x, y } = standing[property.id]
                const by = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[ev.key] ?? [0, 0]
                const keep = (v: number) => Math.max(0.02, Math.min(0.98, v))
                setStanding({ ...standing, [property.id]: { x: keep(x + by[0]), y: keep(y + by[1]) } })
              } else return
              ev.preventDefault()
              ev.stopPropagation()
            }}
          >
            <rect x={-width / 2 - 4} y={-PILL / 2 - 4} width={width + 8} height={PILL + 8} rx={PILL / 2 + 4} className="fill-transparent stroke-transparent group-focus-visible:stroke-accent" strokeWidth={2} />
            <rect x={-width / 2} y={-PILL / 2} width={width} height={PILL} rx={PILL / 2} className={on ? "fill-accent" : "fill-panel stroke-panel-border"} />
            <text y={5} textAnchor="middle" className={`text-body font-semibold select-none ${on ? "fill-on-accent" : "fill-ink-muted"}`}>
              {name}
            </text>
          </g>
        )
      })}
      {hot && (
        <RowsTooltip
          title={`${names[hot.index]} · ${data.colors === "feature" ? t.showcaseKit.dropFeature.replace("{name}", group(hot.index)) : group(hot.index)}`}
          rows={rows}
          box={hot.box}
          plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
        />
      )}
    </svg>
  )

  return (
    <>
      <Overlay over={svg}>
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-magnets={shown.id} {...handlers} />
      </Overlay>
      {/* For a screen reader: what every placed magnet draws most. */}
      <ul className="sr-only" aria-label={t.showcaseKit.magnetKey}>
        {data.properties
          .filter((p) => standing[p.id])
          .map((p) => (
            <li key={p.id}>
              {propertyName(p)}:{" "}
              {data.list
                .map((_, i) => i)
                .sort((a, b) => p.pull[b] - p.pull[a])
                .slice(0, 5)
                .map((i) => `${names[i]} ${propertyValue(p, i)}`)
                .join(", ")}
            </li>
          ))}
      </ul>
    </>
  )
}
