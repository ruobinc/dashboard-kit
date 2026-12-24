import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import type { Breakdown } from "../data/versus"
import type { ViewKey } from "../recipe.types"
import { useShowcase } from "../state"

const breakdownName = (b: Breakdown) =>
  b.kind === "series" ? t.showcaseKit.sceneSeries : b.kind === "weekday" ? t.showcaseKit.weekday : t.showcase.views[b.id as ViewKey]

/** What both halves are split by. It sits on the line between them, so its background is solid. Nothing to show with one choice. */
export function BreakdownSwitch() {
  const { versus, scene, setScene } = useShowcase()
  if (!versus || versus.data.breakdowns.length < 2) return null
  return (
    <ToggleGroup
      aria-label={t.showcase.viewsLabel}
      value={[String(scene)]}
      onValueChange={(value) => {
        if (value[0] !== undefined) setScene(Number(value[0]))
      }}
      className="flex items-center rounded-full border border-panel-border bg-panel p-1"
    >
      {versus.data.breakdowns.map((b, i) => (
        <Toggle
          key={b.id}
          value={String(i)}
          className="h-9 cursor-pointer rounded-full px-4 text-body font-medium whitespace-nowrap text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-pressed:bg-accent data-pressed:text-on-accent max-md:px-3 short:h-8 short:px-3"
        >
          {breakdownName(b)}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
