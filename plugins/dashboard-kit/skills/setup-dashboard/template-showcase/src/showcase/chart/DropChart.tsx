import * as React from "react"

import { formatDelta, t } from "@/i18n"

import type { Drop, DropBin, DropScene } from "../data/drop"
import { OTHER, sum } from "../data/model"
import { displayValue, measure } from "../format"
import type { Selection } from "../select"
import { Overlay } from "../stage/Overlay"
import { bodyAt, nameOn } from "./balls"
import { DropEngine, dropShape } from "./dropEngine"
import { fitText, textWidth, type Rect } from "./layout"
import { Tooltip } from "./Tooltip"
import { useBalls, type Point } from "./useBalls"
import { useLasso } from "./useLasso"

// The drop layout's chart: every thing is a ball on one canvas; the bins of the scene sort them.
// A ball can be grabbed and thrown: it pushes the lighter ones aside and flies home to its bin.
// The bins' names and the details stay SVG, over the canvas. At rest nothing moves and no
// frame is asked for. Reduced motion shows every end state at once.

/** Opacity of the balls outside the lit group (as in MainChart). */
const DIM = 0.22
type Detail = { kind: "ball" | "bin"; index: number; box: Rect }

function binName(scene: DropScene, bin: DropBin, rose: boolean) {
  if (bin.id === OTHER) return t.showcase.other
  if (scene.kind === "whole") return t.showcaseKit.sceneWhole
  if (scene.kind === "feature") return t.showcaseKit.dropMore.replace("{name}", displayValue(bin.id))
  if (scene.kind !== "growth") return displayValue(bin.id)
  if (bin.id === "new") return t.showcaseKit.splitNew
  const names = rose
    ? { ahead: t.showcaseKit.dropAhead, behind: t.showcaseKit.dropBehind, against: t.showcaseKit.dropFell }
    : { ahead: t.showcaseKit.dropRose, behind: t.showcaseKit.dropFellLess, against: t.showcaseKit.dropFellMore }
  return names[bin.id as keyof typeof names]
}

export function DropChart({
  drop,
  scene,
  shakes,
  plot,
  selection,
  onSelect,
  onStep,
  onTouch,
}: {
  drop: Drop
  /** Index of the shown scene. */
  scene: number
  /** Counts the presses of the shake button: each one throws the balls up. */
  shakes: number
  plot: Rect
  /** A lit group, as a series selection. */
  selection: Selection | null
  /** A mouse click on a ball lights its group; a click beside the balls clears. */
  onSelect: (next: Selection | null) => void
  /** A sideways swipe on the empty chart. */
  onStep: (by: 1 | -1) => void
  /** Any press on the chart: playing stops there. */
  onTouch: () => void
}) {
  const [detail, setDetail] = React.useState<Detail | null>(null)
  const shown = drop.scenes[Math.min(scene, drop.scenes.length - 1)]
  const low = plot.height < 300
  const names = React.useMemo(() => drop.balls.map((b) => displayValue(b.id)), [drop])
  const shape = React.useMemo(
    () => dropShape(plot, shown.bins.map((b) => b.balls), drop.balls.map((b) => b.now), low ? 22 : 34),
    [plot, shown, drop, low]
  )
  const lit = selection?.kind === "series" ? drop.roots.indexOf(selection.series) : -1

  const total = React.useMemo(() => sum(drop.balls.map((b) => b.now)), [drop])
  const lasso = useLasso({
    marks: () => (engine.current?.balls ?? []).map(({ x, y, r }, i) => ({ x, y, r, now: drop.balls[i].now, was: drop.balls[i].was })),
    total,
    area: plot,
    scene: React.useMemo(() => ({ shape, shakes }), [shape, shakes]),
  })
  const { members } = lasso

  const paint = React.useCallback(
    (g: CanvasRenderingContext2D, e: DropEngine, css: CSSStyleDeclaration) => {
      e.balls.forEach((b, i) => {
        const { root } = drop.balls[i]
        // Above the plot a ball passes under the headline: it is fainter there, so the text stays readable.
        const inside = b.held ? 1 : Math.max(0.25, Math.min(1, (b.y + b.r - shape.top) / (2 * b.r)))
        g.globalAlpha = ((members ? !members.includes(i) : lit >= 0 && lit !== root) ? DIM : 1) * inside
        g.fillStyle = css.getPropertyValue(`--series-${root + 1}`)
        g.beginPath()
        g.arc(b.x, b.y, b.r, 0, 2 * Math.PI)
        g.fill()
        const name = nameOn(textWidth, names[i], b.r)
        if (name) {
          g.font = `600 ${name.size}px ${css.fontFamily}`
          g.fillStyle = css.getPropertyValue(`--on-series-${root + 1}`)
          name.lines.forEach((text, k) => g.fillText(text, b.x, b.y + (k - (name.lines.length - 1) / 2) * name.size * 1.15))
        }
        if (b.held) {
          g.strokeStyle = css.getPropertyValue("--ink")
          g.lineWidth = 2
          g.beginPath()
          g.arc(b.x, b.y, b.r + 3, 0, 2 * Math.PI)
          g.stroke()
        }
      })
    },
    [drop, names, lit, shape, members]
  )

  const detailAt = (p: Point): Detail | null => {
    const i = engine.current ? bodyAt(engine.current.balls, p.x, p.y) : -1
    const b = engine.current?.balls[i]
    if (b) return { kind: "ball", index: i, box: { x: b.x - b.r, y: b.y - b.r, width: 2 * b.r, height: 2 * b.r } }
    const bin = p.y > shape.floor && p.y < plot.y + plot.height ? shape.bins.findIndex((q) => p.x >= q.x0 && p.x < q.x1) : -1
    if (bin < 0) return null
    return { kind: "bin", index: bin, box: { x: (shape.bins[bin].x0 + shape.bins[bin].x1) / 2 - 20, y: shape.floor, width: 40, height: 20 } }
  }
  const show = (next: Detail | null) => setDetail((d) => (d?.kind === next?.kind && d?.index === next?.index && d?.box.x === next?.box.x && d?.box.y === next?.box.y ? d : next))
  const { canvasRef, engine, handlers, change, run, reduced } = useBalls<DropEngine>({
    paint,
    onHover: (p) => show(p && detailAt(p)),
    onTap: (ball, p, mouse) => {
      show(detailAt(p))
      // A tap shows the value; a mouse, which shows it on hover, lights the group.
      if (mouse) onSelect(ball < 0 ? null : { kind: "series", series: drop.roots[drop.balls[ball].root] })
    },
    onStep,
    onTouch,
    lasso,
  })

  React.useLayoutEffect(() => {
    change((e) => {
      if (e?.balls.length !== shape.radius.length) return new DropEngine(shape)
      e.sort(shape)
      return e
    })
  }, [shape, change])

  const shaken = React.useRef(shakes)
  React.useEffect(() => {
    if (shaken.current === shakes) return
    shaken.current = shakes
    // With reduced motion there is nothing to see: the balls end where they are.
    if (reduced) return
    engine.current?.shake()
    run()
  }, [shakes, reduced, run, engine])

  // Details belong to the scene, the size and the shake they were opened in.
  const [detailOf, setDetailOf] = React.useState({ shape, shakes })
  if (detailOf.shape !== shape || detailOf.shakes !== shakes) {
    setDetailOf({ shape, shakes })
    setDetail(null)
  }

  const about = detail && (detail.kind === "ball" ? drop.balls[detail.index] : shown.bins[detail.index])
  const growth = (x: { now: number; was: number }) => (x.was > 0 ? formatDelta(x.now / x.was - 1, { minimumFractionDigits: 1 }).text : t.showcaseKit.splitNew)

  const rootName = (root: number) => (drop.colors === "feature" ? t.showcaseKit.dropFeature.replace("{name}", displayValue(drop.roots[root])) : displayValue(drop.roots[root]))

  /** The largest bin's total, and the length of its bar: what the narrowest bin holds. */
  const most = Math.max(1e-9, ...shown.bins.map((b) => b.now))
  const room = Math.min(...shape.bins.map((b) => b.x1 - b.x0)) - 12

  const svg = (
    <svg className="size-full" aria-hidden="true">
      <rect x={plot.x} y={shape.floor} width={plot.width} height={2} className="fill-ink" />
      {/* A pile's height is no total (large balls leave gaps): a bar on the floor is, on one scale for all bins. */}
      {shown.bins.length > 1 &&
        shown.bins.map((bin, i) => {
          const { x0, x1 } = shape.bins[i]
          const width = (bin.now / most) * room
          return <rect key={bin.id} data-total={bin.id} x={(x0 + x1 - width) / 2} y={shape.floor} width={width} height={low ? 5 : 7} rx={2} className="fill-ink" />
        })}
      {shape.bins.slice(1).map((b, i) => (
        <rect key={i} x={b.x0 - 1} y={shape.floor - (shape.floor - plot.y) * 0.4} width={2} height={(shape.floor - plot.y) * 0.4} className="fill-ink-muted/40" />
      ))}
      {shown.bins.map((bin, i) => {
        const { x0, x1 } = shape.bins[i]
        const name = binName(shown, bin, drop.rose)
        const large = !low && textWidth(name, 14) < x1 - x0 - 8
        return (
          <text key={bin.id} x={(x0 + x1) / 2} y={shape.floor + (low ? 18 : 25)} textAnchor="middle" className={`fill-ink font-medium ${large ? "text-body" : "text-caption"}`}>
            {large ? name : fitText(name, x1 - x0 - 6)}
          </text>
        )
      })}
      {lasso.node}
      {detail && about && (
        <Tooltip
          mark={{ key: "now", product: 0, slot: 0, x: detail.box.x, y: detail.box.y, w: detail.box.width, h: detail.box.height, rx: 0, tone: "now" }}
          bucket={{ id: about.id, values: [about.now], previous: [about.was] }}
          bucketTitle={detail.kind === "ball" ? `${names[detail.index]} · ${rootName(drop.balls[detail.index].root)}` : binName(shown, shown.bins[detail.index], drop.rose)}
          series=""
          fresh={about.was <= 0}
          dot={detail.kind === "ball" ? drop.balls[detail.index].root : undefined}
          plot={{ ...plot, x: plot.x + 12, width: plot.width - 24 }}
        />
      )}
    </svg>
  )

  return (
    <>
      <Overlay over={svg}>
        <canvas
          ref={canvasRef}
          className="block size-full cursor-grab touch-none active:cursor-grabbing"
          aria-hidden="true"
          data-drop={shown.id}
          {...handlers}
        />
      </Overlay>
      {/* The same bins for a screen reader: each one's total, then its things. */}
      <ul className="sr-only" aria-label={t.showcaseKit.dropKey}>
        {shown.bins.map((bin) => (
          <li key={bin.id}>
            {binName(shown, bin, drop.rose)} {measure.figure(bin.now)} ({growth(bin)}): {bin.balls.map((i) => `${names[i]} ${measure.figure(drop.balls[i].now)} (${growth(drop.balls[i])})`).join(", ")}
          </li>
        ))}
      </ul>
    </>
  )
}
