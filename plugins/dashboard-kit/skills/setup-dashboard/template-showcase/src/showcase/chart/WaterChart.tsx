import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { sum } from "../data/model"
import { above, type Water, type WaterScene } from "../data/water"
import { displayValue, measure, stepLabel } from "../format"
import { WATER_MOTION } from "../looks"
import { KeyList } from "../stage/KeyList"
import { Overlay } from "../stage/Overlay"
import type { Saying } from "../state"
import { drawName } from "./canvasText"
import { textWidth, type Rect } from "./layout"
import { RowsTooltip } from "./RowsTooltip"
import { useCanvas } from "./useCanvas"
import { usePress } from "./usePress"
import { SAMPLES, WaterEngine, waterFrame } from "./waterEngine"

// The water layout's chart. Every day, or every thing, is a peak of its own (never one line through them: there
// is nothing between two days). Its water has a color of its own in every look, so it is no series. The viewer moves the water; the headline counts what stays above it.

/** With more than this many peaks above the water none is named on the picture. */
const NAMED = 8
/** The headline counts every color apart up to this many. */
const SPLIT = 3
/** The highest a wave is drawn, in px: it plays, and must not look like another level. */
const CREST = 8

export function WaterChart({
  data,
  scene,
  opens,
  acts,
  plot,
  onSay,
  onTouch,
}: {
  data: Water
  scene: WaterScene
  /** Whether the screen opens with it: only then the water comes up from the ground. */
  opens: boolean
  /** Counts the presses of the scene bar's own button: the water goes to the average. */
  acts: number
  plot: Rect
  onSay: (saying: Saying) => void
  onTouch: () => void
}) {
  const { peaks, mean } = scene
  const dated = scene.kind === "day" || scene.kind === "month"
  const small = plot.width < 600 || plot.height < 330
  const frame = React.useMemo(() => waterFrame(plot), [plot])
  const names = React.useMemo(() => peaks.map((p) => (dated ? stepLabel(p.id) : displayValue(p.id))), [peaks, dated])
  const still = useReducedMotion()
  const [level, setLevel] = React.useState(mean)
  /** The peak that was pressed: of several that are equally high, the level carries its name. */
  const [asked, setAsked] = React.useState<number | null>(null)
  const [hot, setHot] = React.useState<{ peak: number; spot: Rect } | null>(null)
  const dry = React.useMemo(() => above(scene, level), [scene, level])

  /** What the handle says: the level, and whose height it is. */
  const big = small ? 13 : 16
  const owner = asked !== null && peaks[asked].value === level ? asked : peaks.findIndex((p) => p.value === level)
  const own = Math.abs(level - mean) < 1e-9 ? t.showcaseKit.waterMean : (names[owner] ?? "")
  const text = `↕ ${own ? `${own} ` : ""}${measure.short(level)}`
  const w = textWidth(text, big) * 1.1 + 24

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: WaterEngine, css: CSSStyleDeclaration) => {
      const color = (name: string) => css.getPropertyValue(name)
      const [ink, muted, water] = ["--ink", "--ink-muted", "--water"].map(color)
      const { x, width, floor } = e.frame
      const rise = 1 - (1 - e.risen) ** 3
      const half = e.slot * 0.72
      // The high ones first, so that a low one beside them is not hidden.
      const order = peaks.map((_, i) => i).sort((a, b) => peaks[b].value - peaks[a].value)
      for (const i of order) {
        const [at, top] = [e.x(i), floor - (floor - e.y(peaks[i].value)) * rise]
        g.globalAlpha = hot && hot.peak !== i ? 0.45 : 1
        g.fillStyle = color(`--series-${peaks[i].color + 1}`)
        g.beginPath()
        g.moveTo(at - half, floor)
        g.lineTo(at, top)
        g.lineTo(at + half, floor)
        g.closePath()
        g.fill()
        // The side away from the light.
        g.globalAlpha *= 0.22
        g.fillStyle = "black"
        g.beginPath()
        g.moveTo(at + half * 0.12, floor)
        g.lineTo(at, top)
        g.lineTo(at + half, floor)
        g.closePath()
        g.fill()
      }
      const surface = e.y(e.level)
      const wave = (i: number) => surface + Math.max(-CREST, Math.min(CREST, e.waves[i]))
      const path = () => {
        g.beginPath()
        for (let i = 0; i < SAMPLES; i++) g.lineTo(x + (i / (SAMPLES - 1)) * width, wave(i))
      }
      // What is under water loses its color, but keeps its shape.
      for (const [fill, alpha] of [["--stage", 0.62], ["--water", 0.38]] as const) {
        path()
        g.lineTo(x + width, floor)
        g.lineTo(x, floor)
        g.closePath()
        g.globalAlpha = alpha
        g.fillStyle = color(fill)
        g.fill()
      }
      g.globalAlpha = 1
      path()
      g.strokeStyle = water
      g.lineWidth = small ? 2 : 3
      g.stroke()

      g.fillStyle = ink
      const size = small ? 11 : 13
      const below = floor + (small ? 11 : 16)
      if (dated) {
        const each = scene.kind === "day" ? 7 : Math.ceil(peaks.length / (small ? 6 : 12))
        g.fillStyle = muted
        g.font = `500 ${size}px ${css.fontFamily}`
        for (let i = 0; i < peaks.length; i += each) g.fillText(names[i], Math.max(x + textWidth(names[i], size) / 2, e.x(i)), below)
      } else if (e.slot > (small ? 34 : 56)) names.forEach((n, i) => drawName(g, css, n, { x: e.x(i), y: below }, e.slot - 5, size))
      // The few that are left above are named, highest first, where no other name stands.
      if (dry.length <= NAMED && (dated || e.slot <= (small ? 34 : 56))) {
        const placed: { x: number; y: number; w: number }[] = []
        g.font = `600 ${size}px ${css.fontFamily}`
        g.fillStyle = ink
        for (const i of dry) {
          const w = textWidth(names[i], size) * 1.08 + 6
          const at = { x: Math.max(x + w / 2, Math.min(x + width - w / 2, e.x(i))), y: floor - (floor - e.y(peaks[i].value)) * rise - 10, w }
          if (placed.some((p) => Math.abs(p.x - at.x) < (p.w + w) / 2 && Math.abs(p.y - at.y) < size + 3)) continue
          placed.push(at)
          g.fillText(names[i], at.x, at.y)
        }
      }

      // Every counted peak has a dot on its tip, so that one just above the water can be seen, too.
      g.globalAlpha = rise
      g.fillStyle = ink
      for (const i of dry) {
        g.beginPath()
        g.arc(e.x(i), e.y(peaks[i].value), Math.min(small ? 2.5 : 3.5, e.slot * 0.3), 0, 2 * Math.PI)
        g.fill()
      }
      g.globalAlpha = 1

      // The handle on the surface says where the water stands; not before it comes up from the ground.
      if (e.goal === 0 && level > 0) return
      const even = Math.abs(level - mean) < 1e-9
      const middle = e.handle ?? x + width / 2
      g.fillStyle = ink
      g.beginPath()
      g.roundRect(middle - w / 2, surface - big, w, big * 2, big)
      g.fill()
      g.fillStyle = color("--stage")
      g.font = `700 ${big}px ${css.fontFamily}`
      g.fillText(text, middle, surface + 1)
      if (!even) {
        const y = e.y(mean)
        g.strokeStyle = g.fillStyle = muted
        g.lineWidth = 1.5
        g.setLineDash([4, 4])
        g.beginPath()
        g.moveTo(x + width - (small ? 44 : 64), y)
        g.lineTo(x + width, y)
        g.stroke()
        g.setLineDash([])
        g.font = `500 ${size}px ${css.fontFamily}`
        g.fillText(t.showcaseKit.waterMean, x + width - (small ? 22 : 32), y - size * 0.75)
      }
    },
    [peaks, names, dated, scene, small, hot, dry, level, mean, text, w, big]
  )
  const [from] = React.useState(opens && !still ? 0 : mean)
  const { canvasRef, engine, change, go } = useCanvas<WaterEngine>({ paint })
  React.useLayoutEffect(() => {
    change((e) => {
      if (!e) return new WaterEngine(frame, peaks.map((p) => p.value), from)
      e.frame = frame
      return e
    })
  }, [change, frame, peaks, from])

  const most = React.useMemo(() => Math.max(...peaks.map((p) => p.value)), [peaks])
  const to = (next: number, peak: number | null = null) => {
    engine.current?.set(next)
    setAsked(peak)
    setLevel(Math.max(0, Math.min(most, next)))
    setHot(null)
    go()
  }
  /** The water goes to the average, with a wave. */
  const settle = React.useRef(() => {})
  React.useLayoutEffect(() => {
    settle.current = () => {
      to(mean)
      engine.current?.splash()
    }
  })
  /** The handle keeps clear of the counted tips just above the water, as near to the middle as it can. */
  const clear = React.useRef(() => {})
  React.useLayoutEffect(() => {
    clear.current = () => {
      const e = engine.current
      if (!e) return
      const y = e.y(level)
      const tips = dry.filter((i) => e.y(peaks[i].value) > y - big - 24).map((i) => e.x(i))
      const hidden = (x: number) => tips.filter((at) => Math.abs(at - x) < w / 2 + 6).length
      const middle = frame.x + frame.width / 2
      const room = Math.max(0, (frame.width - w) / 2)
      const places = Array.from({ length: 41 }, (_, k) => middle + (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * room) / 20)
      e.aim(places.reduce((best, x) => (hidden(x) < hidden(best) ? x : best)))
      go()
    }
    clear.current()
  }, [engine, go, level, dry, peaks, frame, w, big])
  // The peaks rise first; then the water comes up to the average.
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const e = engine.current
      if (e && e.goal === 0 && !e.held) settle.current()
    }, WATER_MOTION.wait)
    return () => window.clearTimeout(id)
  }, [engine])
  const done = React.useRef(acts)
  React.useEffect(() => {
    if (done.current === acts) return
    done.current = acts
    settle.current()
  }, [acts])

  React.useEffect(() => {
    const k = t.showcaseKit
    const list = dry.map((i) => peaks[i])
    const notes = [k.waterShare.replace("{measure}", t.showcase.measureTitle).replace("{share}", formatPercent(sum(list.map((p) => p.value)) / data.total, { maximumFractionDigits: 0 }))]
    const colors = [...new Set(list.map((p) => p.color))]
    if (list.length === 0) notes[0] = k.waterNone
    else if (list.length <= 3) notes.push(dry.map((i) => names[i]).join(k.waterAnd))
    else if (scene.colors.length > 1 && scene.colors.length <= SPLIT)
      // Which kind stays above, and how much of it.
      for (const [c, id] of scene.colors.entries()) {
        const all = peaks.filter((p) => p.color === c).length
        notes.push(k.waterOf.replace("{name}", colorName(id)).replace("{count}", String(list.filter((p) => p.color === c).length)).replace("{all}", String(all)))
      }
    else if (colors.length === 1 && scene.colors.length > 1) notes.push(k.waterAll.replace("{name}", colorName(scene.colors[colors[0]])))
    notes.push(k.waterKey)
    const lead = scene.kind === "day" ? k.waterDays : scene.kind === "month" ? k.waterMonths : k.waterThings
    onSay({
      lead: lead.replace("{value}", `${own ? `${own} ` : ""}${measure.short(level)}`),
      value: (scene.kind === "day" ? k.waterCountDays : scene.kind === "month" ? k.waterCountMonths : k.waterCount).replace("{count}", String(list.length)).replace("{all}", String(peaks.length)),
      note: notes[0],
      more: notes.slice(1),
    })
  }, [dry, peaks, names, scene, level, own, data, onSay])

  const start = React.useRef(0)
  const handlers = usePress({
    take: () => {
      const e = engine.current
      if (!e) return false
      start.current = e.goal
      e.hold(true)
      return true
    },
    onDrag: (p) => {
      const e = engine.current!
      const before = e.goal
      to(start.current + ((p.from.y - p.y) / e.frame.height) * e.most)
      // The surface humps where the finger pulls it.
      e.push(p.x, ((before - e.goal) / e.most) * e.frame.height * 9)
    },
    onDrop: (p, cancelled) => {
      const e = engine.current!
      e.hold(false)
      if (!cancelled && p.moved && Math.abs(e.goal - mean) < e.most * 0.012) to(mean)
      clear.current()
    },
    onTap: (p) => {
      const e = engine.current!
      const peak = e.at(p)
      if (peak === null) return to(e.valueAt(p.y))
      // To the top of that peak: what is left above are the ones that are higher.
      to(peaks[peak].value, peak)
      e.push(e.x(peak), 120)
      if (!p.mouse) setHot({ peak, spot: spotOf(e, peak) })
    },
    onHover: (p) => {
      const e = engine.current
      const peak = p && e ? e.at(p) : null
      setHot((h) => (peak === null ? null : h?.peak === peak ? h : { peak, spot: spotOf(e!, peak) }))
    },
    onTouch,
  })

  const over = hot && peaks[hot.peak]
  return (
    <>
      <Overlay
        over={
          <svg className="size-full">
            {hot && over && (
              <RowsTooltip
                title={names[hot.peak]}
                rows={[
                  { label: t.showcase.measureTitle, value: measure.full(over.value) },
                  { label: t.showcaseKit.waterAgainst, value: formatDelta(over.value / mean - 1).text },
                ]}
                box={hot.spot}
                plot={plot}
              />
            )}
          </svg>
        }
      >
        <canvas ref={canvasRef} className="block size-full cursor-ns-resize touch-none" aria-hidden="true" data-water={scene.id} {...handlers} />
      </Overlay>
      {/* The level for the keyboard and a screen reader. */}
      <KeyList>
        <li>
          <input
            type="range"
            aria-label={t.showcaseKit.waterLevel}
            aria-valuetext={measure.full(level)}
            min={0}
            max={100}
            value={Math.round((level / most) * 100)}
            onChange={(ev) => {
              onTouch()
              to((Number(ev.target.value) / 100) * most)
            }}
          />
          <span aria-hidden="true">
            {t.showcaseKit.waterLevel}: {measure.full(level)}
          </span>
        </li>
      </KeyList>
    </>
  )
}

const spotOf = (e: WaterEngine, i: number): Rect => ({ x: e.x(i) - 8, y: e.y(e.values[i]) - 4, width: 16, height: 16 })
const colorName = (id: string) => (id === "weekday" ? t.showcaseKit.waterWeekdays : id === "weekend" ? t.showcaseKit.waterWeekends : displayValue(id))
