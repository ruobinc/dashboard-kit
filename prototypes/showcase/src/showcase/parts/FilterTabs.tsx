import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import { displayValue } from "../format"
import { useShowcase } from "../state"

const ALL = "__all__"

/** The filter tabs, "All" first; nothing when the recipe has no filter. `className`: the width in its bar. */
export function FilterTabs({ className = "max-w-full" }: { className?: string }) {
  const { model, filter, setFilterValue } = useShowcase()
  const values = model?.filterValues ?? []
  if (values.length === 0) return null
  return (
    <ToggleGroup
      aria-label={t.showcase.filterLabel}
      value={[filter.value ?? ALL]}
      onValueChange={(value) => {
        const next = value[0] as string | undefined
        if (next !== undefined) setFilterValue(next === ALL ? null : next)
      }}
      className={`flex h-10 items-center gap-1 rounded-full border border-panel-border bg-panel p-1 ${className}`}
    >
      {[ALL, ...values].map((r) => (
        <Toggle
          key={r}
          value={r}
          className="h-8 flex-auto rounded-full px-2 text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-pressed:bg-accent data-pressed:text-on-accent"
        >
          {r === ALL ? t.showcase.allFilter : displayValue(r)}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}

/** The deck's filter: always in sight, at the top right. */
export const DeckFilter = () => <FilterTabs className="whitespace-nowrap" />
