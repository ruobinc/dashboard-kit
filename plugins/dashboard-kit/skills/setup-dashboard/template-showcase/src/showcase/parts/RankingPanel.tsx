import { Search, X } from "lucide-react"
import * as React from "react"

import { formatPercent, t } from "@/i18n"

import { sum, type RankItem } from "../data/model"
import { displayValue, measure } from "../format"
import { findThings, rankingRows } from "../select"
import { FloatingPanel } from "../stage/FloatingPanel"
import { useShowcase } from "../state"
import { ShareBar } from "./internal"
import { PanelMessage } from "./PanelMessage"

/**
 * The top 8 of the ranking field. Bars are relative to the leader; the text gives the share of
 * the total. A row is a button: it selects that thing on the whole screen (select.ts).
 * "You are here" (stop H): the search in the title row finds any thing by name, in rank order;
 * picking one selects it. A selected thing ranked below 8 takes the last row with its own rank,
 * so the viewer always sees where it stands.
 * Concentration (stop L): with 10 or more things, a line under the rows says how much of the
 * total the top 8 hold ("Top 8 of 45: 31% of the total"): a long tail or a few giants.
 */
/** Rows of the ranking (select.ts rankingRows). */
const ROWS = 8
/** The concentration line shows from this many things: with fewer, the rows already show the whole. */
const CONCENTRATION_MIN = 10

export function RankingPanel() {
  const { model, status, selection, select, ranked } = useShowcase()
  const [query, setQuery] = React.useState<string | null>(null)
  const findButton = React.useRef<HTMLButtonElement>(null)
  if (!model) return <PanelMessage title={t.showcase.rankingTitle} status={status} />
  const selectedId = selection?.kind === "thing" ? selection.id : null
  const searching = query != null
  const items = searching ? findThings(ranked, query, displayValue) : rankingRows(ranked, selectedId)
  const lead = ranked[0]?.value ?? 0
  // Concentration (stop L): how much of the whole the top rows hold, when there are many things.
  const topShare = ranked.length >= CONCENTRATION_MIN ? sum(ranked.slice(0, ROWS).map((r) => r.share)) : null
  // Other rows dim only while the selected thing is in the list (a filter can take it out).
  const lit = !searching && selectedId != null && items.some((item) => item.id === selectedId) ? selectedId : null
  const dim = (id: string) => lit != null && lit !== id
  // Closing the search gives the focus back to the magnifier, so the keyboard keeps its place.
  const close = () => {
    setQuery(null)
    requestAnimationFrame(() => findButton.current?.focus())
  }
  const pick = (item: RankItem) => {
    close()
    // Picking from the search always selects (a second pick of the same thing keeps it).
    if (selectedId !== item.id) select({ kind: "thing", id: item.id })
  }

  const heading = searching ? (
    <input
      autoFocus
      type="text"
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && items[0]) pick(items[0])
      }}
      aria-label={t.showcaseKit.findLabel}
      placeholder={t.showcaseKit.findPlaceholder}
      className="h-7 min-w-0 flex-1 rounded-control border border-panel-border bg-transparent px-2 text-body text-ink outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-accent"
    />
  ) : undefined
  const action = (
    <button
      ref={findButton}
      type="button"
      onClick={() => (searching ? close() : setQuery(""))}
      aria-label={searching ? t.showcaseKit.findClose : t.showcaseKit.find}
      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-control text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
    >
      {searching ? <X aria-hidden="true" className="size-4" /> : <Search aria-hidden="true" className="size-4" />}
    </button>
  )

  return (
    // While searching, Esc anywhere in the panel (the field, a result, the close button) closes the
    // search only; it never reaches the screen's Esc, which would clear the selection.
    <div
      className="contents"
      onKeyDown={(e) => {
        if (searching && e.key === "Escape") {
          e.stopPropagation()
          close()
        }
      }}
    >
      <FloatingPanel title={t.showcase.rankingTitle} heading={heading} action={action}>
        {searching && items.length === 0 && <p className="text-caption text-ink-muted">{t.showcaseKit.findNone}</p>}
        <ol className="flex flex-col">
          {items.map((item, i) => (
            <li
              key={item.id}
              className={!searching && i > 0 && item.rank !== items[i - 1].rank + 1 ? "border-t border-dashed border-panel-border" : ""}
            >
              <button
                type="button"
                aria-pressed={!searching && selectedId === item.id}
                onClick={() => (searching ? pick(item) : select({ kind: "thing", id: item.id }))}
                data-dim={dim(item.id) ? "true" : undefined}
                className={`flex h-13 w-full low:h-9.5 cursor-pointer items-center gap-3 rounded-control text-left outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-accent ${dim(item.id) ? "opacity-40" : ""}`}
              >
                <span className="w-6 text-caption text-ink-muted tabular-nums">{item.rank}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 truncate text-body font-medium">{displayValue(item.id)}</span>
                    <span className="text-body tabular-nums">{measure.figure(item.value, lead)}</span>
                  </div>
                  <div className="flex items-baseline gap-2 low:hidden">
                    <span className="min-w-0 flex-1 truncate text-caption text-ink-muted">{item.detail ? displayValue(item.detail) : ""}</span>
                    <span className="text-caption text-ink-muted tabular-nums">{formatPercent(item.share, { minimumFractionDigits: 1 })}</span>
                  </div>
                  <ShareBar value={lead ? item.value / lead : 0} />
                </div>
              </button>
            </li>
          ))}
        </ol>
        {!searching && topShare != null && (
          <p className="mt-2 border-t border-panel-border pt-2 text-caption text-ink-muted tabular-nums" data-part="concentration">
            {t.showcaseKit.concentration.replace("{n}", String(ROWS)).replace("{count}", String(ranked.length)).replace("{share}", formatPercent(topShare, { maximumFractionDigits: 0 }))}
          </p>
        )}
      </FloatingPanel>
    </div>
  )
}
