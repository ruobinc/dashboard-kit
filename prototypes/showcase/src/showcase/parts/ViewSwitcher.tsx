import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import { VIEWS, type ViewId } from "../data/model"
import { useShowcase } from "../state"

export function ViewSwitcher() {
  const { view, setView } = useShowcase()
  return (
    <ToggleGroup
      aria-label={t.showcase.viewsLabel}
      value={[view]}
      onValueChange={(value) => {
        const next = value[0] as ViewId | undefined
        if (next) setView(next)
      }}
      className="flex size-full items-center gap-1 rounded-full border border-panel-border bg-panel p-1 shadow-sm shadow-ink/5"
    >
      {VIEWS.map((v) => (
        <Toggle
          key={v}
          value={v}
          className="h-10 flex-1 rounded-full text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {t.showcase.views[v]}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
