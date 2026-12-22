import { seriesName } from "../format"
import { recipe } from "../recipe"
import { useShowcase } from "../state"
import { Swatch } from "./internal"

/** The wide layouts' color key: the series, or the top groups of the split map, the drop and the magnets layout. Clicking a name lights its series in every scene; again, or Esc, clears it. */
export function SeriesKey() {
  const { model, selection, select, deck, split, drop, magnets } = useShowcase()
  // Dumbbells and bridges show totals, not series: the key steps aside but keeps its place.
  const form = deck && recipe.views.find((v) => v.id === deck.view)?.form
  const unused = form === "dumbbell" || form === "bridge"
  const lit = selection?.kind === "series" ? selection.series : null
  return (
    <ul className={`${unused ? "invisible" : ""} flex flex-wrap justify-end gap-x-1 portrait:-ml-2 portrait:justify-start`}>
      {(split || drop || magnets ? (split ?? drop ?? magnets)!.roots : model?.series)?.map((s, i) => (
        <li key={s}>
          <button
            type="button"
            aria-pressed={lit === s}
            onClick={() => select({ kind: "series", series: s })}
            className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2 text-body whitespace-nowrap outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-accent short:h-7 short:gap-1 short:px-1 short:text-caption ${lit && lit !== s ? "opacity-40" : ""}`}
          >
            <Swatch product={i} />
            {seriesName(s)}
          </button>
        </li>
      ))}
    </ul>
  )
}
