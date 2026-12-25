import { LAYOUTS, LIMITS, type LayoutName, type PeriodUnit, type Recipe } from "./recipe.types.ts"

// What each layout can not do, fixed by the kit. The pick page and the skill read it from here and never write
// it themselves; layoutFacts.test.ts holds it against the parts and skeletons each layout really has.

/**
 * "filter": no tabs that narrow the whole screen. "kpis": the KPIs are not on the screen. "time": says nothing
 * about how things moved through the period. "before": does not compare with the period before. "beforeTouch": compares
 * only in the details of the thing that is touched. "items": totals
 * and tabs only, no single things. "phone": needs a screen 1280 px wide.
 */
export type Lack = "filter" | "kpis" | "time" | "before" | "beforeTouch" | "items" | "phone"

/** The most troublesome first: the pick page shows the first ones beside its button. */
export const LACKS: Record<LayoutName, readonly Lack[]> = {
  stage: ["phone"],
  timeline: ["phone"],
  particles: ["filter"],
  faceoff: ["filter", "kpis"],
  deck: ["kpis"],
  mosaic: ["filter", "before"],
  splitmap: ["filter", "time"],
  drop: ["filter", "time"],
  magnets: ["filter", "time"],
  guess: ["filter", "items"],
  zipper: ["filter", "before", "kpis"],
  cards: ["filter", "before", "time", "kpis"],
  strings: ["filter", "before", "kpis"],
  balloons: ["beforeTouch", "filter", "time", "kpis"],
  droplets: ["filter", "time", "kpis"],
  knockout: ["filter", "before", "time", "kpis"],
  balance: ["beforeTouch", "filter", "time", "kpis"],
  water: ["filter", "before", "kpis"],
  jackbox: ["filter", "time", "kpis"],
  hops: ["filter", "time", "kpis"],
  flow: ["filter", "before", "time", "kpis"],
  trail: ["filter", "kpis"],
  coil: ["filter", "before", "kpis"],
  dice: ["filter", "time", "kpis"],
  town: ["filter", "time", "kpis"],
  curtain: ["filter", "time", "kpis"],
  cloth: ["filter", "time", "kpis"],
}

/** Whether the viewer can narrow the whole screen: only then a filter set on another layout counts here. */
export const hasFilter = (layout: LayoutName) => !LACKS[layout].includes("filter")
/** Whether the series can be switched off (the series panel). */
export const hasSeriesSwitch = (layout: LayoutName) => layout === "stage" || layout === "timeline"

/** The layouts the finished screen can switch between, its own among them; none without `switcher` in the recipe. */
export const switchLayouts = (recipe: Pick<Recipe, "switcher">): readonly LayoutName[] => (recipe.switcher ?? []).filter((l) => LAYOUTS.includes(l))

/** The numbers in the pick page's "needs" of a layout (i18n/messages/pick.ts): its LIMITS, and how many steps of this unit. */
export function needsNumbers(layout: LayoutName, unit: PeriodUnit): Record<string, number> {
  const limits = Object.entries((LIMITS as Record<string, unknown>)[layout] ?? {}).filter((e): e is [string, number] => typeof e[1] === "number")
  // These need another number of steps with days than with weeks, months or quarters.
  const steps = layout === "strings" || layout === "coil" ? LIMITS[layout].steps[unit] : layout === "trail" ? LIMITS.trail.span[unit] + LIMITS.trail.moments - 1 : null
  return { ...Object.fromEntries(limits), ...(steps === null ? {} : { steps }) }
}
