import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { t } from "@/i18n"
import { regionLabel } from "@/lib/labels"

/**
 * The filter in effect, above the KPIs. From md up it is one row tall in both
 * states (a hint when nothing is selected) so the page doesn't move. Phones
 * skip the hint so the first chart still starts within the first screen.
 */
export function RegionFilter({ region, onClear }: { region: string | null; onClear: () => void }) {
  return (
    <div
      className={region === null ? "hidden min-h-8 items-center text-sm md:flex" : "flex min-h-8 items-center text-sm"}
      aria-live="polite"
    >
      {region === null ? (
        <span className="text-muted-foreground">{t.filter.hint}</span>
      ) : (
        <Button variant="secondary" size="sm" onClick={onClear}>
          {t.filter.showing(regionLabel(region))}
          <XIcon data-icon="inline-end" aria-hidden />
          <span className="sr-only">{t.filter.clear}</span>
        </Button>
      )}
    </div>
  )
}
