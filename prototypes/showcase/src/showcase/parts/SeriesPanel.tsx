import { Checkbox } from "@base-ui/react/checkbox"
import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { Check } from "lucide-react"

import { formatPercent, t } from "@/i18n"

import { canShare, type Scale } from "../chart/views"
import { measure, seriesName } from "../format"
import { ON_SERIES_TEXT, SERIES_BG } from "../looks"
import { recipe } from "../recipe"
import type { ViewKey } from "../recipe.types"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { PanelMessage } from "./PanelMessage"

/**
 * Series checkboxes; doubles as the legend of the main chart. Pointing at a row lights its
 * series in the chart (a peek, select.ts); the selected series' row stays bright.
 */
export function SeriesPanel() {
  const { model, filter, toggleSeries, status, selection, peek, view, scale, setScale, timeline, span, adjust } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.seriesTitle} status={status} />
  // In the timeline, the series' totals run up to the scrubber's "up to" step (with the Compare panel's adjustments).
  const items = model.seriesItems(filter, timeline?.seriesValues(span.to, adjust))
  const max = Math.max(0, ...items.map((item) => item.value))
  // Other rows dim only while the selected series is a row that is on (like the chart: a
  // selection that cannot be shown dims nothing).
  const lit = selection?.kind === "series" && items.some((item) => item.selected && item.series === selection.series) ? selection.series : null
  const dim = (series: string) => lit != null && lit !== series
  return (
    <FloatingPanel title={t.showcase.seriesTitle} action={
        timeline ? (
          <ScaleSwitch options={["amount", "index"]} enabled hint={t.showcaseKit.indexHint} scale={scale} setScale={setScale} />
        ) : (
          <ShareSwitch view={view} scale={scale} setScale={setScale} />
        )
      }>
      <ul className="flex flex-col">
        {items.map((item, i) => (
          <li
            key={item.series}
            onPointerEnter={() => item.selected && peek(item.series)}
            onPointerLeave={() => peek(null)}
            data-dim={dim(item.series) ? "true" : undefined}
            className={`transition-opacity duration-150 ${dim(item.series) ? "opacity-40" : ""}`}
          >
            <label className="flex h-8 cursor-pointer items-center gap-2 low:h-7">
              <Checkbox.Root
                checked={item.selected}
                onCheckedChange={() => toggleSeries(item.series)}
                className={`flex size-4 shrink-0 items-center justify-center rounded-control border-2 outline-none focus-visible:ring-2 focus-visible:ring-accent ${item.selected ? `border-transparent ${SERIES_BG[i]}` : "border-ink-muted bg-panel"}`}
              >
                <Checkbox.Indicator className={`flex ${ON_SERIES_TEXT[i]}`}>
                  <Check aria-hidden="true" className="size-3" strokeWidth={3.5} />
                </Checkbox.Indicator>
              </Checkbox.Root>
              <span className={`min-w-0 flex-1 truncate text-body ${item.selected ? "" : "text-ink-muted line-through"}`}>
                {seriesName(item.series)}
              </span>
              <span className="w-12 text-right text-caption text-ink-muted tabular-nums">
                {item.share == null ? "–" : formatPercent(item.share, { maximumFractionDigits: 0 })}
              </span>
              <span className="min-w-14 shrink-0 text-right text-body font-medium tabular-nums">{measure.figure(item.value, max)}</span>
            </label>
          </li>
        ))}
      </ul>
    </FloatingPanel>
  )
}

/**
 * Amounts or shares (stop H). Only bars and the dumbbell can show shares (views.ts); on other
 * views the switch shows "Amount" and is disabled, so it never claims what the chart does not show.
 */
function ShareSwitch({ view, scale, setScale }: { view: ViewKey; scale: Scale; setScale: (scale: Scale) => void }) {
  const spec = recipe.views.find((v) => v.id === view) ?? recipe.views[0]
  const enabled = canShare(spec)
  return (
    <ScaleSwitch
      options={["amount", "share"]}
      enabled={enabled}
      hint={enabled ? undefined : t.showcaseKit.shareUnavailable}
      scale={scale}
      setScale={setScale}
    />
  )
}

/** A two-way switch of how the chart shows values: amounts or shares (stage), amounts or the index (timeline, stop J). */
function ScaleSwitch({
  options,
  enabled,
  hint,
  scale,
  setScale,
}: {
  options: readonly [Scale, Scale]
  enabled: boolean
  hint?: string
  scale: Scale
  setScale: (scale: Scale) => void
}) {
  const shown = enabled && options.includes(scale) ? scale : "amount"
  return (
    <ToggleGroup
      aria-label={t.showcaseKit.scaleLabel}
      value={[shown]}
      disabled={!enabled}
      title={hint}
      onValueChange={(value) => {
        const next = value[0] as Scale | undefined
        if (next) setScale(next)
      }}
      className="flex shrink-0 items-center rounded-full border border-panel-border p-0.5 data-disabled:opacity-40"
    >
      {options.map((id) => (
        <Toggle
          key={id}
          value={id}
          className="h-6 cursor-pointer rounded-full px-2.5 text-caption font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-disabled:cursor-default data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {t.showcaseKit[id]}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
