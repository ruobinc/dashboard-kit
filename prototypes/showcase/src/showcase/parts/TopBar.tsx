import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import { displayValue } from "../format"
import { useShowcase } from "../state"

const ALL = "__all__"

/** Title on the stage, region tabs centered, period on the right. */
export function TopBar() {
  const { model, filter, setRegion } = useShowcase()
  const regions = model?.regions ?? []
  return (
    <div className="grid w-full grid-cols-3 items-center">
      <h1 className="pl-4 text-heading font-semibold">{t.showcase.title}</h1>
      <ToggleGroup
        aria-label={t.showcase.regionsLabel}
        value={[filter.region ?? ALL]}
        onValueChange={(value) => {
          const next = value[0] as string | undefined
          if (next !== undefined) setRegion(next === ALL ? null : next)
        }}
        className="flex h-10 w-110 items-center gap-1 justify-self-center rounded-full border border-panel-border bg-panel p-1"
      >
        {[ALL, ...regions].map((r) => (
          <Toggle
            key={r}
            value={r}
            className="h-8 flex-1 rounded-full text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent data-pressed:bg-accent data-pressed:text-on-accent"
          >
            {r === ALL ? t.showcase.allRegions : displayValue(r)}
          </Toggle>
        ))}
      </ToggleGroup>
      <p className="flex h-10 w-55 items-center justify-center justify-self-end rounded-full border border-panel-border bg-panel px-4 text-body text-ink-muted">
        {t.showcase.period}
      </p>
    </div>
  )
}
