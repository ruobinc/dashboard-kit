import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import { recipe } from "../recipe"
import type { ViewKey } from "../recipe.types"
import { useShowcase } from "../state"

export function ViewSwitcher() {
  const { view, setView } = useShowcase()
  return (
    <ToggleGroup
      aria-label={t.showcase.viewsLabel}
      value={[view]}
      onValueChange={(value) => {
        const next = value[0] as ViewKey | undefined
        if (next) setView(next)
      }}
      className="flex size-full items-center gap-1 rounded-full border border-panel-border bg-panel p-1 shadow-sm shadow-ink/5"
    >
      {recipe.views.map(({ id }) => (
        <Toggle
          key={id}
          value={id}
          className="h-10 flex-1 rounded-full text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {t.showcase.views[id]}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
