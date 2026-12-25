import { ArrowDown, ArrowUp } from "lucide-react"

import { t } from "@/i18n"

import type { Mover } from "../data/timeline"
import { displayValue, stepLabel } from "../format"
import { recipe } from "../recipe"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { PanelMessage } from "./PanelMessage"

/**
 * The timeline's right panel: the things whose rank moved most between "compare from" and
 * "up to" (the scrubber's two thumbs), climbers then fallers. A row selects that thing on the
 * whole screen, like a ranking row. A climb takes the good-news color only when more of the
 * measure is good (`measure.good`): climbing in tickets is bad news.
 */
export function MoversPanel() {
  const { model, status, timeline, span, selection, select, adjust } = useShowcase()
  if (!model || !timeline) return <PanelMessage title={t.showcaseKit.moversTitle} status={status} />
  // Three each way: the Compare panel shares the column. The ranks follow the chart (index, without, What-if).
  const { up, down } = timeline.movers(span.from, span.to, 3, adjust)
  const selectedId = selection?.kind === "thing" ? selection.id : null
  const shown = [...up, ...down]
  const lit = selectedId != null && shown.some((m) => m.id === selectedId) ? selectedId : null
  return (
    <FloatingPanel title={t.showcaseKit.moversTitle}>
      <p className="-mt-2 text-caption text-ink-muted">{t.showcaseKit.moversSince.replace("{date}", stepLabel(timeline.steps[span.from]))}</p>
      {shown.length === 0 && <p className="text-caption text-ink-muted">{t.showcaseKit.moversNone}</p>}
      <ol className="flex flex-col">
        {shown.map((m, i) => (
          <li key={m.id} className={i === up.length && up.length > 0 ? "mt-1 border-t border-panel-border pt-1" : ""}>
            <MoverRow mover={m} good={recipe.data.measure.good ?? "up"} dim={lit != null && lit !== m.id} pressed={selectedId === m.id} onSelect={() => select({ kind: "thing", id: m.id })} />
          </li>
        ))}
      </ol>
    </FloatingPanel>
  )
}

function MoverRow({
  mover,
  good,
  dim,
  pressed,
  onSelect,
}: {
  mover: Mover
  good: "up" | "down"
  dim: boolean
  pressed: boolean
  onSelect: () => void
}) {
  const climbing = mover.change > 0
  const goodNews = climbing === (good === "up")
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onSelect}
      data-dim={dim ? "true" : undefined}
      className={`flex h-9 w-full low:h-7 cursor-pointer items-center gap-3 rounded-control text-left outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-accent ${dim ? "opacity-40" : ""}`}
    >
      <span className="w-6 text-caption text-ink-muted tabular-nums">{mover.rank}</span>
      <span className="min-w-0 flex-1 truncate text-body font-medium">{displayValue(mover.id)}</span>
      <span className={`flex items-center gap-0.5 text-caption font-medium tabular-nums ${goodNews ? "text-positive" : "text-negative"}`}>
        {climbing ? <ArrowUp aria-hidden="true" className="size-3.5" /> : <ArrowDown aria-hidden="true" className="size-3.5" />}
        {Math.abs(mover.change)}
      </span>
    </button>
  )
}
