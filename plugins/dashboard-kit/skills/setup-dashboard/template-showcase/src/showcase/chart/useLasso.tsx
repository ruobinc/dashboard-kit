import * as React from "react"

import { formatDelta, formatPercent, t } from "@/i18n"
import { useReducedMotion } from "@/lib/motion"

import { measure } from "../format"
import { sum } from "../data/model"
import { aligned, bandAt, bandPath, caught, evenly, inShape, isLoop, linePath, outline, pulled, snapAt, tightened, type Round, type Spot } from "./band"
import { textWidth, type Rect } from "./layout"

// The rubber band, a tool for the layouts whose marks lie free on the screen (split map, drop, magnets):
// draw a loop around some, it snaps tight around them and says what they add up to. Pull the
// band to take in more, or push it in to leave some out. A tap beside it, Esc or another scene lets go.
// The layout hands over the presses it has no use for itself, and draws `node` over its marks.

/** A mark that can be held: its place now, and its amounts. */
export type LassoMark = Round & { now: number; was: number }

/** Between the circles' edges and the band; how near a press takes the band; the time of the snap. */
const BAND = { gap: 8, grab: 14, ms: 700 }
const PILL = { height: 32, gap: 10 }

type Held = { members: number[]; now: number; was: number; /** The band's upper and lower edge, and its middle. */ top: number; bottom: number; x: number }

export function useLasso({
  marks,
  total,
  area,
  scene,
}: {
  /** The marks where they are now; read when a loop is closed. */
  marks: () => LassoMark[]
  /** What all marks add up to. */
  total: number
  area: Rect
  /** What the band belongs to: it goes when this changes. */
  scene: unknown
}) {
  const reduced = useReducedMotion()
  const [held, setHeld] = React.useState<Held | null>(null)
  const [heldIn, setHeldIn] = React.useState(scene)
  if (heldIn !== scene) {
    setHeldIn(scene)
    setHeld(null)
  }
  const path = React.useRef<SVGPathElement>(null)
  const band = React.useRef<Spot[]>([])
  const press = React.useRef<{ line: Spot[]; /** The pulled point of the band; −1 while a new loop is drawn. */ point: number } | null>(null)
  const frame = React.useRef(0)

  const write = (d: string) => path.current?.setAttribute("d", d)
  const drop = React.useCallback(() => {
    cancelAnimationFrame(frame.current)
    band.current = []
    write("")
  }, [])
  const clear = React.useCallback(() => {
    drop()
    setHeld(null)
  }, [drop])
  React.useLayoutEffect(() => {
    if (!held) drop()
  }, [held, drop])
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") clear()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      cancelAnimationFrame(frame.current)
    }
  }, [clear])

  /** Closes a shape around the marks in it. */
  const close = (shape: Spot[]) => {
    const all = marks()
    tighten(all, caught(all, shape, BAND.gap), shape)
  }
  const tighten = (all: LassoMark[], members: number[], shape: Spot[]) => {
    if (!members.length) return clear()
    const from = evenly(shape)
    const to = aligned(from, outline(members.map((i) => all[i]), BAND.gap))
    band.current = to
    const ys = to.map((p) => p.y)
    const xs = to.map((p) => p.x)
    setHeld({
      members,
      now: sum(members.map((i) => all[i].now)),
      was: sum(members.map((i) => all[i].was)),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
      x: (Math.min(...xs) + Math.max(...xs)) / 2,
    })
    cancelAnimationFrame(frame.current)
    if (reduced) return write(bandPath(to))
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const t = (now - start) / BAND.ms
      write(bandPath(snapAt(from, to, t)))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    tick(performance.now())
  }

  /** The marks have moved and stand still again: the band goes to where its own are now. */
  const refit = () => {
    if (!held || press.current) return
    const all = marks()
    tighten(all, tightened(all, held.members, BAND.gap), band.current)
  }
  /** Whether a press here takes hold of the band; on a mark only right on the line. */
  const onBand = (p: Spot, onMark: boolean) => bandAt(band.current, p, onMark ? BAND.gap - 1 : BAND.grab) >= 0
  const start = (p: Spot) => {
    press.current = { line: [p], point: bandAt(band.current, p, BAND.grab) }
  }
  const move = (p: Spot) => {
    const now = press.current
    if (!now) return
    now.line.push(p)
    cancelAnimationFrame(frame.current)
    if (now.point >= 0) return write(bandPath(pulled(band.current, now.point, p)))
    // A swipe leaves no line: it shows once the way bends.
    const ys = now.line.map((q) => q.y)
    if (Math.max(...ys) - Math.min(...ys) < 24) return
    if (held) setHeld(null)
    write(linePath(now.line))
  }
  /** The press ends: true when it was a loop or a pull, so it is neither a tap nor a swipe. */
  const end = (): boolean => {
    const now = press.current
    press.current = null
    if (!now || now.line.length < 2) return false
    if (now.point >= 0) {
      close(pulled(band.current, now.point, now.line.at(-1)!))
      return true
    }
    if (!isLoop(now.line)) {
      if (!held) write("")
      return false
    }
    close(now.line)
    return true
  }
  /** The press was taken away (by the browser, or for a zoom). */
  const cancel = () => {
    if (!press.current) return
    press.current = null
    write(held ? bandPath(band.current) : "")
  }
  /** A tap: beside the band it lets go; true when the tap was for the band only. */
  const tap = (p: Spot, onMark: boolean): boolean => {
    if (!held || onMark || inShape(band.current, p)) return false
    clear()
    return true
  }

  const text = held
    ? [
        t.showcaseKit.lassoCount.replace("{count}", String(held.members.length)),
        measure.short(held.now),
        t.showcaseKit.lassoShare.replace("{share}", formatPercent(held.now / Math.max(1e-9, total), { maximumFractionDigits: 1 })),
        held.was > 0 ? formatDelta(held.now / held.was - 1, { minimumFractionDigits: 1 }).text : t.showcaseKit.splitNew,
      ].join("  ")
    : ""
  const width = textWidth(text, 14) + 32
  // Over the band, else under it, else at the top edge.
  const over = held && held.top - PILL.gap - PILL.height >= area.y
  const under = held && held.bottom + PILL.gap + PILL.height <= area.y + area.height
  const y = !held ? 0 : over ? held.top - PILL.gap - PILL.height : under ? held.bottom + PILL.gap : area.y
  const x = held ? Math.max(area.x + 4, Math.min(area.x + area.width - width - 4, held.x - width / 2)) : 0

  const node = (
    <g className="pointer-events-none" data-lasso={held ? held.members.length : undefined}>
      <path ref={path} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" className="fill-none stroke-accent" />
      {held && (
        <>
          <rect x={x} y={y} width={width} height={PILL.height} rx={PILL.height / 2} className="fill-accent" />
          <text x={x + width / 2} y={y + 21} textAnchor="middle" role="status" className="fill-on-accent text-body font-semibold whitespace-pre tabular-nums">
            {text}
          </text>
        </>
      )}
    </g>
  )
  return { members: held?.members ?? null, node, start, move, end, cancel, tap, clear, onBand, refit }
}
