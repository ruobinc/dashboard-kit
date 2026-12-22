import { formatPercent, t } from "@/i18n"

import type { DeckRest, SceneFact } from "../data/deck"
import { dayLabel, displayValue, measure, monthLabel, weekdayLong, withPeriod } from "../format"
import { recipe } from "../recipe"
import { useShowcase } from "../state"
import { Delta } from "./internal"
import { useRoll } from "./useRoll"

const share = (v: number) => formatPercent(v, { maximumFractionDigits: 1 })
const signed = (v: number, text: string) => `${v > 0 ? "+" : v < 0 ? "−" : "±"}${text}`
const good = recipe.data.measure.good ?? "up"
const tone = (change: number) => (change === 0 ? "" : change > 0 === (good === "up") ? "text-positive" : "text-negative")

/** A scene's line above the figure. The words are the kit's; only names and numbers come from the data. */
function sceneTitle(fact: SceneFact) {
  const kit = t.showcaseKit
  if (fact.kind === "total") return t.showcase.measureTitle
  if (fact.kind === "middle") return kit.deckMiddle.replace("{count}", String(fact.count))
  if (fact.kind === "mover") return kit.deckMover.replace("{name}", displayValue(fact.id))
  if (fact.kind === "change") return kit.deckChange.replace("{measure}", t.showcase.measureTitle)
  if (fact.kind === "net") return kit.deckNet.replace("{measure}", t.showcase.measureTitle)
  if (fact.of === "weekday") return kit.deckWeekday.replace("{name}", weekdayLong(Number(fact.id)))
  if (fact.of === "thing") return kit.deckThing.replace("{name}", displayValue(fact.id))
  return fact.of === "day" ? kit.deckDay.replace("{name}", dayLabel(fact.id)) : kit.deckMonth.replace("{name}", monthLabel(fact.id, true))
}

/** The one number of the scene, as large as the screen allows. */
function figure(fact: SceneFact) {
  if (fact.kind === "total") return { value: fact.now, text: measure.full, tone: "" }
  if (fact.kind === "top" || fact.kind === "middle") return { value: fact.value, text: measure.full, tone: "" }
  if (fact.kind === "net") return { value: fact.net, text: (v: number) => signed(v, measure.full(Math.abs(v))), tone: tone(fact.net) }
  const change = fact.was > 0 ? fact.now / fact.was - 1 : 0
  return { value: change, text: (v: number) => signed(v, formatPercent(Math.abs(v), { minimumFractionDigits: 1, maximumFractionDigits: 1 })), tone: tone(change) }
}

function note(fact: SceneFact, rest: DeckRest | null) {
  const kit = t.showcaseKit
  if (fact.kind === "total")
    return (
      <>
        <Delta current={fact.now} previous={fact.was} good={good} /> {withPeriod(t.showcase.deltaNote)}
      </>
    )
  if (fact.kind === "middle") return kit.deckRange.replace("{low}", measure.full(fact.low)).replace("{high}", measure.full(fact.high))
  if (fact.kind === "mover" || fact.kind === "change") {
    const change = kit.deckFromTo.replace("{from}", measure.full(fact.was)).replace("{to}", measure.full(fact.now))
    return rest ? `${change} · ${kit.deckRest.replace("{count}", String(rest.count)).replace("{all}", String(rest.all)).replace("{share}", share(rest.share))}` : change
  }
  if (fact.kind === "net") return fact.id === null ? null : kit.deckStep.replace("{name}", displayValue(fact.id)).replace("{value}", signed(fact.step, measure.full(Math.abs(fact.step))))
  return (fact.of === "thing" ? kit.deckShareOf : kit.deckShare).replace("{share}", share(fact.share)).replace("{count}", String(fact.count))
}

function Fact({ fact, rest }: { fact: SceneFact; rest: DeckRest | null }) {
  const { value, text, tone } = figure(fact)
  const rolled = useRoll(value)
  return (
    <>
      {/* The filter tabs (440 px at most) share this line; a longer name ends in "…" and is whole on the chart's hover. */}
      <h2 className="look-heading line-clamp-1 max-w-lg text-figure font-semibold max-md:text-heading xl:max-w-3xl short:max-w-sm short:text-body portrait:line-clamp-2 portrait:max-w-full">{sceneTitle(fact)}</h2>
      <p className={`look-figure -ml-1 text-display whitespace-nowrap tabular-nums ${tone}`}>{text(rolled ?? value)}</p>
      <p className="text-title text-ink-muted tabular-nums max-md:text-body short:text-caption">{note(fact, rest)}</p>
    </>
  )
}

/** The deck's headline: one statement and one huge figure per scene. */
export function DeckHeadline() {
  const { deck, status } = useShowcase()
  return (
    <div className="flex flex-col">
      <h1 className="sr-only">{t.showcase.title}</h1>
      {/* A new scene is a new figure: it does not roll from an unrelated number. */}
      {deck?.fact ? <Fact key={deck.view} fact={deck.fact} rest={deck.rest} /> : <p className="text-body text-ink-muted">{t.showcase[status === "ready" ? "empty" : status]}</p>}
    </div>
  )
}
