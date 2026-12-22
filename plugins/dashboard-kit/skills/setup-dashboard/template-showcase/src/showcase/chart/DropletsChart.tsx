import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"

import { amountOf, partsOf, type Drops } from "../data/droplets"
import { displayValue, measure, withPeriod } from "../format"
import { DROPLETS_MOTION } from "../looks"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { Droplet, DropletsEngine, type Point } from "./dropletsEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { clamp } from "./spring"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"

// The droplets layout's chart. Any drops can be run together, across groups that no field holds, and the
// headline adds them up; a stroke cuts one into its parts. The bar below is the whole: the chosen drop
// stands at its left end, so its length is its share, and it always stays full.

/** The neck of water between two drops that nearly touch, as an outline; null when they are too far apart. */
function neck(a: Droplet, b: Droplet): Path2D | null {
  const far = Math.hypot(b.x - a.x, b.y - a.y)
  const both = a.radius + b.radius
  if (far >= both * 1.22 || far < Math.abs(a.radius - b.radius) + 1) return null
  const to = Math.atan2(b.y - a.y, b.x - a.x)
  const wide = clamp(1 - (far - both * 0.8) / (both * 0.42), 0, 1) * 0.85
  const on = (o: Droplet, turn: number) => ({ x: o.x + Math.cos(to + turn) * o.radius, y: o.y + Math.sin(to + turn) * o.radius })
  const [p1, p2, q1, q2] = [on(a, wide), on(a, -wide), on(b, Math.PI - wide), on(b, Math.PI + wide)]
  const waist = { x: (a.x * b.radius + b.x * a.radius) / both, y: (a.y * b.radius + b.y * a.radius) / both }
  const pull = (p: Point, q: Point) => ({ x: ((p.x + q.x) / 2) * 0.55 + waist.x * 0.45, y: ((p.y + q.y) / 2) * 0.55 + waist.y * 0.45 })
  const [m1, m2] = [pull(p1, q1), pull(p2, q2)]
  const path = new Path2D()
  path.moveTo(p1.x, p1.y)
  path.quadraticCurveTo(m1.x, m1.y, q1.x, q1.y)
  path.lineTo(q2.x, q2.y)
  path.quadraticCurveTo(m2.x, m2.y, p2.x, p2.y)
  path.closePath()
  return path
}

/** Distance of a point from the line between two others. */
function gap(p: Point, a: Point, b: Point) {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(1e-9, dx * dx + dy * dy), 0, 1)
  return Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k)
}

/** What the headline is about: a drop, or the parts one was cut into. */
type Told = { kind: "drop"; set: number[] } | { kind: "cut"; set: number[]; parts: number[][] } | null

export function DropletsChart({
  data,
  scene,
  acts,
  plot,
  onSay,
  onStep,
  onTouch,
}: {
  data: Drops
  /** What the scene bar shows; its groups are the drops until the viewer changes them. */
  scene: number
  /** Counts the presses of the scene bar's own button: back to the scene's groups. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onStep: (by: 1 | -1) => void
  onTouch: () => void
}) {
  const small = plot.width < 600 || plot.height < 330
  const tall = small ? 12 : 18
  const box = React.useMemo(() => ({ x: plot.x + 6, y: plot.y + 6, width: plot.width - 12, height: plot.height - tall - (small ? 34 : 48) }), [plot, tall, small])
  const bar = React.useMemo(() => ({ x: plot.x + 6, y: plot.y + plot.height - tall - 4, width: plot.width - 12 }), [plot, tall])
  const [told, setTold] = React.useState<Told>(null)
  const [hot, setHot] = React.useState<{ set: number[]; spot: Rect } | null>(null)
  const stroke = React.useRef<Point[]>([])
  /** Where the bar's pieces are drawn, by the set they stand for; they slide to their places. */
  const pieces = React.useRef(new Map<string, { from: number; to: number }>())

  const nameOf = React.useCallback(
    (set: readonly number[]) => {
      if (set.length === data.all.length) return t.showcaseKit.dropletsAll
      const parts = partsOf(data, set)
      const name = (i: number) => displayValue(data.map.levels[parts[i].level].groups[parts[i].group].id)
      if (parts.length === 1) return name(0)
      return parts.length === 2 ? `${name(0)} + ${name(1)}` : t.showcaseKit.dropletsMany.replace("{name}", name(0)).replace("{count}", String(parts.length - 1))
    },
    [data]
  )
  const names = React.useRef(new Map<string, string>())
  const known = React.useCallback(
    (set: readonly number[]) => {
      const key = set.join(",")
      let name = names.current.get(key)
      if (name === undefined) names.current.set(key, (name = nameOf(set)))
      return name
    },
    [nameOf]
  )

  const chosen = told === null ? null : told.set.join(",")
  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: DropletsEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const ink = color("--ink")
      const roots = data.map.roots.length || 1
      const series = Array.from({ length: roots }, (_, i) => color(`--series-${i + 1}`))
      /** The share of every color in a set. */
      const mixOf = (set: readonly number[]) => {
        const by = series.map(() => 0)
        for (const i of set) by[data.root[i]] += data.now[i]
        return by
      }
      const fillOf = (set: readonly number[]) => {
        let fill = ""
        let sum = 0
        mixOf(set).forEach((v, i) => {
          if (v <= 0) return
          sum += v
          fill = fill ? `color-mix(in oklab, ${series[i]} ${((v / sum) * 100).toFixed(1)}%, ${fill})` : series[i]
        })
        return fill || series[0]
      }
      for (const [a, b] of e.necks()) {
        const path = neck(a, b)
        if (!path) continue
        const fill = g.createLinearGradient(a.x, a.y, b.x, b.y)
        // A gradient takes no color-mix everywhere, so the necks use the plain color of each side.
        const main = (d: Droplet) => series[mixOf(d.set).reduce((m, v, i, all) => (v > all[m] ? i : m), 0)]
        fill.addColorStop(0.3, main(a))
        fill.addColorStop(0.7, main(b))
        g.fillStyle = fill
        g.fill(path)
      }
      for (const d of [...e.drops].sort((a, b) => b.radius - a.radius)) {
        const speed = Math.min(0.2, Math.hypot(d.vx, d.vy) / 5200)
        const way = Math.atan2(d.vy, d.vx)
        g.beginPath()
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * 2 * Math.PI
          const r = d.radius * (1 + d.bend * Math.cos(2 * (a - d.turn)) + speed * Math.cos(2 * (a - way)))
          g.lineTo(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r)
        }
        g.closePath()
        g.fillStyle = fillOf(d.set)
        g.fill()
        if (d.set.join(",") === chosen) {
          g.strokeStyle = ink
          g.lineWidth = 2.5
          g.stroke()
        }
        g.globalAlpha = 0.3
        g.fillStyle = "white"
        g.beginPath()
        g.ellipse(d.x - d.radius * 0.36, d.y - d.radius * 0.54, d.radius * 0.28, d.radius * 0.13, -0.6, 0, 2 * Math.PI)
        g.fill()
        g.globalAlpha = 1
        const name = known(d.set)
        const size = Math.min(small ? 17 : 26, (d.radius * 1.7) / Math.max(1, textWidth(name, 1) * 1.1))
        if (size >= 9) {
          const top = mixOf(d.set).reduce((m, v, i, all) => (v > all[m] ? i : m), 0)
          g.font = `600 ${size}px ${css.fontFamily}`
          g.fillStyle = color(`--on-series-${top + 1}`)
          g.fillText(name, d.x, d.y)
        }
      }
      if (stroke.current.length > 1) {
        g.strokeStyle = ink
        g.lineWidth = small ? 2.5 : 3.5
        g.lineCap = "round"
        g.beginPath()
        for (const p of stroke.current.slice(-12)) g.lineTo(p.x, p.y)
        g.stroke()
      }
      // The whole. The chosen drop (or the parts of the one that was cut) stands first.
      const first = new Set(told === null ? [] : told.kind === "cut" ? told.parts.map((s) => s.join(",")) : [told.set.join(",")])
      const order = e.drops
        .map((d) => ({ d, key: d.set.join(",") }))
        .sort((a, b) => Number(first.has(b.key)) - Number(first.has(a.key)) || b.d.value - a.d.value)
      const next = new Map<string, { from: number; to: number }>()
      let x = 0
      for (const { d, key } of order) {
        const to = x + d.value / data.total
        const was = pieces.current.get(key)
        next.set(key, was ? { from: was.from + (x - was.from) * 0.2, to: was.to + (to - was.to) * 0.2 } : { from: x, to })
        const at = next.get(key)!
        const own = first.has(key)
        const h = own ? tall : tall * 0.55
        g.globalAlpha = first.size === 0 || own ? 1 : 0.45
        let left = bar.x + at.from * bar.width
        const width = Math.max(0.5, (at.to - at.from) * bar.width - (d.value / data.total > 0.004 ? 2 : 0.4))
        // Each piece shows what it is mixed of.
        const mix = mixOf(d.set)
        mix.forEach((v, i) => {
          if (v <= 0) return
          const w = (width * v) / d.value
          g.fillStyle = series[i]
          g.fillRect(left, bar.y + tall - h, w + 0.4, h)
          left += w
        })
        x = to
      }
      pieces.current = next
      g.globalAlpha = 1
      if (told !== null) {
        const share = amountOf(data.now, told.set) / data.total
        const size = small ? 13 : 16
        const text = formatPercent(share, { maximumFractionDigits: 1 })
        g.font = `700 ${size}px ${css.fontFamily}`
        g.fillStyle = ink
        const half = g.measureText(text).width / 2
        g.fillText(text, clamp(bar.x + share * bar.width - half, bar.x + half, bar.x + bar.width - half), bar.y - size * 0.75)
      }
    },
    [data, known, chosen, told, bar, tall, small]
  )
  const { canvasRef, engine, change, run, go } = useCanvas<DropletsEngine>({ paint })

  const touched = React.useRef(false)
  const shown = React.useRef(scene)
  const tell = React.useCallback((next: Told) => {
    setTold(next)
    setHot(null)
  }, [])
  React.useLayoutEffect(() => {
    change((e) => {
      if (!e) {
        const next = new DropletsEngine(box, data, data.scenes[scene].sets)
        next.onJoin = (d, byHand) => {
          if (byHand || !touched.current) tell({ kind: "drop", set: d.set })
        }
        return next
      }
      if (e.box !== box) e.resize(box)
      return e
    })
  }, [change, box, data, scene, tell])
  const reset = React.useCallback(() => {
    const e = engine.current
    if (!e) return
    tell(null)
    e.regroup(data.scenes[scene].sets)
    go()
  }, [engine, data, scene, tell, go])
  React.useEffect(() => {
    if (shown.current === scene) return
    shown.current = scene
    touched.current = true
    reset()
  }, [scene, reset])
  const resetRef = React.useRef(reset)
  React.useLayoutEffect(() => {
    resetRef.current = reset
  })
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    touched.current = true
    reset()
  }, [acts, reset])
  // It opens by running two of the larger drops together, of different colors when there are any, and puts them
  // back, so that no sum of its own making stands there as if it were a group.
  React.useEffect(() => {
    let id = window.setTimeout(() => {
      const e = engine.current
      if (!e || touched.current || e.drops.length < 3) return
      const [a, ...rest] = [...e.drops].sort((p, q) => q.value - p.value)
      e.gather(a, rest.find((d) => data.root[d.set[0]] !== data.root[a.set[0]]) ?? rest[0])
      go()
      id = window.setTimeout(() => {
        if (!touched.current) resetRef.current()
      }, DROPLETS_MOTION.show)
    }, DROPLETS_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [engine, data, go])
  // The bar slides to its new order after the drops have come to rest, too.
  React.useEffect(() => {
    let frame = 0
    let left = 40
    const slide = () => {
      run()
      if (left-- > 0) frame = requestAnimationFrame(slide)
    }
    frame = requestAnimationFrame(slide)
    return () => cancelAnimationFrame(frame)
  }, [told, run])

  React.useEffect(() => {
    const k = t.showcaseKit
    const change = (set: readonly number[]) => {
      const was = amountOf(data.was, set)
      return was > 0 ? `${withPeriod(t.showcase.deltaNote)} ${formatDelta(amountOf(data.now, set) / was - 1).text}` : k.dropletsNew
    }
    const share = (set: readonly number[], of = data.total) => formatPercent(amountOf(data.now, set) / of, { maximumFractionDigits: 1 })
    if (!told) return onSay({ lead: t.showcase.measureTitle, value: measure.full(data.total), note: k.dropletsKey })
    if (told.kind === "cut") {
      const [top] = [...told.parts].sort((a, b) => amountOf(data.now, b) - amountOf(data.now, a))
      return onSay({
        lead: k.dropletsCut.replace("{name}", nameOf(told.set)).replace("{count}", String(told.parts.length)),
        value: `${nameOf(top)} ${share(top, amountOf(data.now, told.set))}`,
        note: k.dropletsLargest,
      })
    }
    const parts = partsOf(data, told.set)
    onSay({
      lead: parts.length > 1 ? k.dropletsSum.replace("{name}", nameOf(told.set)) : nameOf(told.set),
      value: measure.full(amountOf(data.now, told.set)),
      note: `${k.dropletsShare.replace("{share}", share(told.set))} · ${change(told.set)}`,
    })
  }, [told, data, nameOf, onSay])

  const taken = React.useRef<Droplet | null>(null)
  /** Drops that came out of this stroke: it does not cut them again. */
  const fresh = React.useRef<Droplet[]>([])
  const cut = (d: Droplet) => {
    const e = engine.current!
    const parts = e.cut(d)
    if (parts) tell({ kind: "cut", set: d.set, parts: parts.map((p) => p.set) })
    return parts ?? [d]
  }
  const handlers = usePress({
    take: (p) => {
      const e = engine.current
      if (!e) return false
      touched.current = true
      taken.current = e.find(p)
      fresh.current = []
      stroke.current = [p]
      // Below the drops is the bar: a swipe there turns to the next scene.
      return taken.current !== null || p.y < box.y + box.height
    },
    onDrag: (p) => {
      const e = engine.current!
      if (taken.current) {
        if (e.held === null) {
          e.hold(taken.current, p.from)
          tell({ kind: "drop", set: taken.current.set })
        }
        e.moveTo(p)
      } else {
        const last = stroke.current.at(-1)!
        stroke.current.push({ x: p.x, y: p.y })
        for (const d of [...e.drops]) if (!fresh.current.includes(d) && gap(d, last, p) < d.radius * 0.6) fresh.current.push(...cut(d))
      }
      go()
    },
    onDrop: () => {
      stroke.current = []
      engine.current?.letGo()
      go()
    },
    onTap: (p) => {
      const d = taken.current
      stroke.current = []
      // The first press chooses a drop, the second one cuts it.
      if (d && told?.kind === "drop" && told.set === d.set) cut(d)
      else tell(d ? { kind: "drop", set: d.set } : null)
      if (d && !p.mouse) setHot(null)
      go()
    },
    onHover: (p) => {
      const d = p && engine.current ? engine.current.find(p) : null
      setHot((h) => (d === null ? null : h?.set === d.set ? h : { set: d.set, spot: { x: d.x - d.radius, y: d.y - d.radius, width: 2 * d.radius, height: 2 * d.radius } }))
    },
    onStep,
    onTouch,
  })

  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && (
              <RowsTooltip
                title={fitText(nameOf(hot.set), 260, 14) || nameOf(hot.set)}
                rows={[
                  { label: t.showcase.measureTitle, value: measure.full(amountOf(data.now, hot.set)) },
                  { label: t.showcaseKit.dropletsOfAll, value: formatPercent(amountOf(data.now, hot.set) / data.total, { maximumFractionDigits: 1 }) },
                ]}
                box={hot.spot}
                plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-grab touch-none active:cursor-grabbing" aria-hidden="true" data-droplets={data.scenes[scene].level} {...handlers} />
      </Overlay>
      {/* For the keyboard and a screen reader: a press adds a group of this level to the sum, or takes it out. */}
      <ul className="sr-only">
        {data.scenes[scene].sets.map((set) => {
          const inside = told?.kind === "drop" && set.every((i) => told.set.includes(i))
          return (
            <li key={set[0]}>
              <button
                type="button"
                aria-pressed={inside}
                onClick={() => {
                  onTouch()
                  touched.current = true
                  const sum = told?.kind === "drop" ? told.set : []
                  const next = inside ? sum.filter((i) => !set.includes(i)) : [...sum, ...set].sort((a, b) => a - b)
                  tell(next.length ? { kind: "drop", set: next } : null)
                  engine.current?.regroup([next, ...data.scenes[scene].sets.map((s) => s.filter((i) => !next.includes(i)))].filter((s) => s.length > 0))
                  go()
                }}
              >
                {nameOf(set)}: {measure.full(amountOf(data.now, set))}
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
