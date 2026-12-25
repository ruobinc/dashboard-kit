import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"

import { t } from "@/i18n"

import { displayValue } from "../format"
import { LACKS, switchLayouts } from "../layoutFacts"
import { recipe } from "../recipe"
import type { LayoutName } from "../recipe.types"
import { useShowcase } from "../state"

/** Swaps the layout in front of the audience; says so when this one cannot keep the filter tab. */
export function LayoutSwitch() {
  const { layout, setLayout, dropped } = useShowcase()
  const names = switchLayouts(recipe)
  // A layout that needs a computer screen has no button on a smaller one, as long as two others are left to switch between.
  const spare = names.filter((name) => !LACKS[name].includes("phone")).length >= 2
  return (
    <div className="flex h-12 flex-col items-center justify-end gap-1 text-ink short:h-11 portrait:h-auto">
      {dropped !== null && (
        <p role="status" className="shrink-0 max-w-full truncate rounded-full border border-panel-border bg-panel px-3 py-0.5 text-caption">
          {t.showcaseKit.filterDropped.replace("{value}", displayValue(dropped))}
        </p>
      )}
      <ToggleGroup
        aria-label={t.showcaseKit.layoutLabel}
        data-layout-switch
        value={[layout]}
        onValueChange={(value) => {
          const next = value[0] as LayoutName | undefined
          if (next) setLayout(next)
        }}
        className="flex h-12 items-center gap-1 rounded-full border border-panel-border bg-panel p-1 short:h-11"
      >
        {names.map((name) => (
          <Toggle
            key={name}
            value={name}
            className={`h-10 cursor-pointer rounded-full px-3 text-body font-medium whitespace-nowrap text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-pressed:bg-accent data-pressed:text-on-accent short:h-9 portrait:px-2.5 ${spare && LACKS[name].includes("phone") ? "max-lg:hidden" : ""}`}
          >
            {t.showcaseKit.layouts[name]}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  )
}
