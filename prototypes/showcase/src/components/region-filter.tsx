import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { t } from "@/i18n"
import { regionLabel } from "@/lib/labels"

/**
 * The filter in effect, above the KPIs: a button that clears it. Nothing shows
 * while no region is selected (the table's description says how to filter), but
 * the live region stays in the page, out of the layout, so screen readers hear
 * the filter when it appears.
 */
export function RegionFilter({ region, onClear }: { region: string | null; onClear: () => void }) {
  return (
    <div className={region === null ? "sr-only" : "flex min-h-8 items-center text-sm"} aria-live="polite">
      {region !== null && (
        <Button variant="secondary" size="sm" onClick={onClear}>
          {t.filter.showing(regionLabel(region))}
          <XIcon data-icon="inline-end" aria-hidden />
          <span className="sr-only">{t.filter.clear}</span>
        </Button>
      )}
    </div>
  )
}
