import { seriesName } from "../format"
import { playColors } from "../plays"
import { useShowcase } from "../state"
import { Swatch } from "./internal"

/** The color key of the layouts in plays.ts: names only, nothing to press. */
export function PlayKey() {
  const { play, scene } = useShowcase()
  if (!play) return null
  return (
    <ul className="flex flex-wrap justify-end gap-x-3 portrait:justify-start short:gap-x-2">
      {playColors(play, scene).map((name, i) => (
        <li key={name} className="flex h-8 items-center gap-1.5 text-body whitespace-nowrap short:h-7 short:gap-1 short:text-caption">
          <Swatch product={i} />
          {seriesName(name)}
        </li>
      ))}
    </ul>
  )
}
