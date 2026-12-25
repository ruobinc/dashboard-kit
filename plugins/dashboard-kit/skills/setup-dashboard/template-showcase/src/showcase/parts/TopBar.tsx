import { t } from "@/i18n"

import { withPeriod } from "../format"
import { useShowcase } from "../state"
import { FilterTabs } from "./FilterTabs"

/** Title on the stage, filter tabs centered (when the recipe has a filter), period on the right. */
export function TopBar() {
  const { model } = useShowcase()
  const values = model?.filterValues ?? []
  return (
    <div className="grid w-full grid-cols-3 items-center">
      <h1 className="look-heading pl-4 text-heading font-semibold">{t.showcase.title}</h1>
      {values.length > 0 ? <FilterTabs className="min-w-110 justify-self-center whitespace-nowrap" /> : <span />}
      <p className="flex h-10 w-55 items-center justify-center justify-self-end rounded-full border border-panel-border bg-panel px-4 text-body text-ink-muted">
        {withPeriod(t.showcase.period)}
      </p>
    </div>
  )
}
