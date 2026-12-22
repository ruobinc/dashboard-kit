import { Popover } from "@base-ui/react/popover"
import { ChevronDown } from "lucide-react"
import * as React from "react"

import { formatDelta, t } from "@/i18n"

import { displayValue, measure, withPeriod } from "../format"
import { recipe } from "../recipe"
import { findThings } from "../select"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { useRoll } from "./useRoll"

/**
 * One half's headline: the thing's name, which opens the list of opponents, its total and its
 * change. On the left half, whose color may be anything, the change keeps the half's own
 * text color; ▲▼ and the sign say which way it went.
 */
function VersusSide({ side }: { side: 0 | 1 }) {
  const { versus, status } = useShowcase()
  const box = React.useRef<HTMLDivElement>(null)
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const id = versus?.sides[side]
  const thing = versus?.data.things.find((x) => x.id === id)
  const total = useRoll(thing?.total ?? null)
  if (!versus || !thing) return side === 0 ? <p className="text-body">{t.showcase[status === "ready" ? "empty" : status]}</p> : null
  const change = side === 0 && thing.previous > 0 ? formatDelta(thing.total / thing.previous - 1, { minimumFractionDigits: 1 }).text : null
  const pick = (next: string) => {
    setOpen(false)
    versus.setSide(side, next)
  }
  const found = findThings(versus.data.things, query, displayValue)
  return (
    <div ref={box} className={`flex flex-col ${side === 1 ? "items-end" : "items-start"}`}>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          setQuery("")
          versus.touch()
        }}
      >
        <Popover.Trigger
          aria-label={t.showcaseKit.pickOpponent.replace("{name}", displayValue(thing.id))}
          className="look-heading pointer-events-auto flex min-h-9 max-w-full cursor-pointer items-center gap-1 rounded-control text-heading font-semibold outline-none focus-visible:ring-2 focus-visible:ring-current short:min-h-8 short:text-title"
        >
          <span className="truncate">{displayValue(thing.id)}</span>
          <ChevronDown aria-hidden="true" className="size-5 shrink-0" />
        </Popover.Trigger>
        <Popover.Portal container={box}>
          <Popover.Positioner align={side === 0 ? "start" : "end"} sideOffset={6} collisionPadding={8}>
            <Popover.Popup className="pointer-events-auto flex w-66 flex-col gap-2 rounded-panel border border-panel-border bg-panel p-3 text-left text-ink shadow-sm outline-none">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && found[0]) pick(found[0].id)
                }}
                aria-label={t.showcaseKit.findLabel}
                placeholder={t.showcaseKit.findPlaceholder}
                className="h-9 w-full rounded-control border border-panel-border bg-transparent px-2 text-body outline-none placeholder:text-ink-muted focus-visible:ring-2 focus-visible:ring-accent"
              />
              <ul className="max-h-80 overflow-y-auto short:max-h-44">
                {found.map((x) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      aria-pressed={x.id === thing.id}
                      onClick={() => pick(x.id)}
                      className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-body outline-none hover:bg-accent/10 focus-visible:ring-2 focus-visible:ring-accent aria-pressed:font-semibold"
                    >
                      <span className="min-w-0 flex-1 truncate text-left">{displayValue(x.id)}</span>
                      <span className="text-ink-muted tabular-nums">{measure.figure(x.total, versus.data.things[0].total)}</span>
                    </button>
                  </li>
                ))}
                {found.length === 0 && <li className="px-2 text-caption text-ink-muted">{t.showcaseKit.findNone}</li>}
              </ul>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      <p className="look-figure text-hero tabular-nums portrait:text-figure">{measure.short(total ?? 0)}</p>
      <p className="flex flex-wrap items-baseline gap-x-2">
        {side === 0 ? <span className="text-caption font-medium tabular-nums">{change ?? "–"}</span> : <Delta current={thing.total} previous={thing.previous} good={recipe.data.measure.good} />}
        <span className={`text-caption ${side === 0 ? "" : "text-ink-muted"}`}>{withPeriod(t.showcase.deltaNote)}</span>
      </p>
    </div>
  )
}

export const VersusLeft = () => <VersusSide side={0} />
export const VersusRight = () => <VersusSide side={1} />
