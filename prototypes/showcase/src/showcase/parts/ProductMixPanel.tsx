import { Checkbox } from "@base-ui/react/checkbox"
import { Check } from "lucide-react"

import { formatPercent, t } from "@/i18n"

import { moneyFigure, productName } from "../format"
import { ON_SERIES_TEXT, SERIES_BG } from "../palettes"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { PanelMessage } from "./PanelMessage"

/** Product checkboxes; doubles as the legend of the main chart. */
export function ProductMixPanel() {
  const { model, filter, toggleProduct, status } = useShowcase()
  if (!model) return <PanelMessage title={t.showcase.mixTitle} status={status} />
  const items = model.mix(filter)
  return (
    <FloatingPanel title={t.showcase.mixTitle}>
      <ul className="flex flex-col">
        {items.map((item, i) => (
          <li key={item.product}>
            <label className="flex h-8 cursor-pointer items-center gap-2">
              <Checkbox.Root
                checked={item.selected}
                onCheckedChange={() => toggleProduct(item.product)}
                className={`flex size-4 shrink-0 items-center justify-center rounded-control border-2 outline-none focus-visible:ring-2 focus-visible:ring-accent ${item.selected ? `border-transparent ${SERIES_BG[i]}` : "border-ink-muted bg-panel"}`}
              >
                <Checkbox.Indicator className={`flex ${ON_SERIES_TEXT[i]}`}>
                  <Check aria-hidden="true" className="size-3" strokeWidth={3.5} />
                </Checkbox.Indicator>
              </Checkbox.Root>
              <span className={`min-w-0 flex-1 truncate text-body ${item.selected ? "" : "text-ink-muted line-through"}`}>
                {productName(item.product)}
              </span>
              <span className="w-12 text-right text-caption text-ink-muted tabular-nums">
                {item.share == null ? "–" : formatPercent(item.share, { maximumFractionDigits: 0 })}
              </span>
              <span className="w-14 text-right text-body font-medium tabular-nums">{moneyFigure(item.sales)}</span>
            </label>
          </li>
        ))}
      </ul>
    </FloatingPanel>
  )
}
