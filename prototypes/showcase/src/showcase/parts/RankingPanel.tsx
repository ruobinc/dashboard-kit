import { formatPercent, t } from "@/i18n";

import { displayValue, measure } from "../format";
import { FloatingPanel } from "../stage/FloatingPanel";
import { useShowcase } from "../state";
import { ShareBar } from "./internal";
import { PanelMessage } from "./PanelMessage";

/**
 * The top 8 of the ranking field. Bars are relative to the leader; the text gives the share of
 * the total. A row is a button: it selects that thing on the whole screen (select.ts).
 */
export function RankingPanel() {
  const { model, filter, status, selection, select } = useShowcase();
  if (!model)
    return <PanelMessage title={t.showcase.rankingTitle} status={status} />;
  const items = model.ranking(filter);
  const lead = items[0]?.value ?? 0;
  return (
    <FloatingPanel title={t.showcase.rankingTitle}>
      <ol className="flex flex-col">
        {items.map((item, i) => (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={
                selection?.kind === "thing" && selection.id === item.id
              }
              onClick={() => select({ kind: "thing", id: item.id })}
              data-dim={
                selection?.kind === "thing" && selection.id !== item.id
                  ? "true"
                  : undefined
              }
              className={`flex h-14 w-full cursor-pointer items-center gap-3 rounded-control text-left outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-accent ${selection?.kind === "thing" && selection.id !== item.id ? "opacity-40" : ""}`}
            >
              <span className="w-4 text-caption text-ink-muted tabular-nums">
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate text-body font-medium">
                    {displayValue(item.id)}
                  </span>
                  <span className="text-body tabular-nums">
                    {measure.figure(item.value, lead)}
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate text-caption text-ink-muted">
                    {item.detail ? displayValue(item.detail) : ""}
                  </span>
                  <span className="text-caption text-ink-muted tabular-nums">
                    {formatPercent(item.share, { minimumFractionDigits: 1 })}
                  </span>
                </div>
                <ShareBar value={lead ? item.value / lead : 0} />
              </div>
            </button>
          </li>
        ))}
      </ol>
    </FloatingPanel>
  );
}
