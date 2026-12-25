import type { ShowcaseField } from "../lib/data/fields.ts"
import type { Messages } from "../i18n/messages/en.ts"
import type { LookName } from "./looks.ts"

/**
 * The layout (stop I): how the screen plays. "stage": one large chart that morphs between the
 * recipe's views. "timeline": the ranking field races through the period with a time scrubber,
 * last period's pace as a shadow, and the movers between two moments (the views are not used).
 * "particles": no panels; the total as dots of one amount that regroup scene by scene (by the
 * filter, the series, field views and the dates; the recipe adds nothing).
 * Chosen by the user from the dealt candidates, like the look.
 * "faceoff": two things of one field (`versus`), one per half of the screen, with mirrored bars.
 * "deck": one view at a time, edge to edge, under one statement in very large type.
 * "splitmap": size against growth; the circles of a group fly out of it (region, country, store).
 * "drop": every thing is a ball that falls into the bin it belongs to; balls can be thrown.
 * "magnets": every thing drawn to magnets that stand for its properties; the viewer moves them.
 * "guess": half of the period is hidden; the viewer draws it, then the real line runs over it.
 * "zipper": how far two things have drifted apart, as a zipper that opens along the period.
 * "cards": every thing a card with its mix; two laid on one another leave only what differs.
 * "strings": every line over time a string; the ones that move alike ring together.
 * "balloons": every thing on a string as long as its value; pull one to try "what if".
 * "droplets": every group a drop of water; any of them run together into one sum, or are cut apart.
 * "knockout": every thing a tower of the same parts; a part swiped out leaves all of them, and they change places.
 * "balance": things on two pans; the beam tips to the side that comes to more.
 * "water": days or things as peaks; the viewer moves the water and counts what stays above it.
 * "jackbox": one thing's change since the period before, as parts that jump out of a box on springs.
 * "hops": the same as hops from where the thing was to where it is now.
 * "flow": the total as a river of balls from one field through the series to another; a bar can be closed like a sluice.
 * "trail": every thing wanders by its amount and its growth; pull one along its way and time follows.
 * "coil": the days as one tape, rolled up; with the right number of days to a turn the peaks fall into line.
 * "dice": every thing a dot in a box of properties; roll it and another property comes to the front.
 * "town": things by parts as a floor of pillars, each a change; turned, they gather into towers by part or by thing.
 * "curtain": every thing a string of beads, one for each part's change; pull a string out and see what the others still have in common.
 * "cloth": every part of every thing as a bar under a cloth, what is common to all; pull it away and the own part is left.
 * "mosaic": the total as one surface, cut into columns along one field after another.
 */
export type LayoutName = "stage" | "timeline" | "particles" | "faceoff" | "deck" | "mosaic" | "splitmap" | "drop" | "magnets" | "guess" | "zipper" | "cards" | "strings" | "balloons" | "droplets" | "knockout" | "balance" | "water" | "jackbox" | "hops" | "flow" | "trail" | "coil" | "dice" | "town" | "curtain" | "cloth"
export const LAYOUTS: readonly LayoutName[] = ["stage", "timeline", "particles", "faceoff", "deck", "mosaic", "splitmap", "drop", "magnets", "guess", "zipper", "cards", "strings", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"]

// The shape of a showcase recipe: what one data set shows, in a few declarative
// choices. Placement and sizes are fixed by the skeleton; colors, surface and
// motion by the looks. A recipe names one look and says which data goes where.
// SHOWCASE.md explains how to pick each value for a new data set.

/** A view's display name lives in the locale files under showcase.views. */
export type ViewKey = keyof Messages["showcase"]["views"]
/** A KPI's display name lives in the locale files under showcase.kpis. */
export type KpiKey = keyof Messages["showcase"]["kpis"]

/**
 * The types below are generic over the field names (F), view ids (V) and KPI ids
 * (K), so the engine and the tests work with any data set. The screen's own recipe
 * is a ShowcaseRecipe: its names are checked against fields.ts and the locale files.
 */

/** How a view groups the rows into buckets. */
export type BucketBy<F extends string = string> =
  /** Every day of the current period, in order (a `periodDays` recipe). */
  | { date: "day" }
  /** Every week of the current period, in order (a `periodWeeks` recipe). */
  | { date: "week" }
  /** Every month of the current period, in order (a `periodMonths` recipe). */
  | { date: "month" }
  /** Every quarter of the current period, in order (a `periodQuarters` recipe). */
  | { date: "quarter" }
  /**
   * Monday to Sunday: daily data with `periodDays` 7, 14, 21 or 28 only, so every weekday
   * is counted the same number of times (30 days hold five Fridays and four Mondays).
   */
  | { date: "weekday" }
  /**
   * The values of a field. `order`: "size" (largest first, the default for
   * treemap and bubbles), "number" (numeric values, ascending) or "name"
   * (alphabetical, the default for bars). `label: "hour"` shows 0–23 as times.
   */
  | { field: F; order?: "size" | "number" | "name"; label?: "hour" }

/** `race` is the timeline layout's own form (ranked bars that reorder); recipes never name it. */
export type ChartForm = "bars" | "treemap" | "bubbles" | "calendar" | "dumbbell" | "bridge" | "waffle" | "beeswarm" | "race"

export type ViewSpec<F extends string = string, V extends string = string> = {
  id: V
  /**
   * bars: stacked bars, for an ordered grouping (days, hours, weekdays, steps);
   * calendar: the days of a `periodDays` recipe on a Monday-first calendar, each day filled
   *   to its size (needs { date: "day" });
   * treemap: many things compared by size (stores, customers, pages);
   * beeswarm: many things (12 or more), one dot per thing and series, placed by value in a
   *   lane per series: the spread and the outliers;
   * bubbles: a few categories (channels, methods, types);
   * waffle: a few categories as squares of one fixed amount each: counted, not compared by area;
   * dumbbell: up to 12 categories, the previous period's total and the current one joined
   *   by a line: what grew and what shrank.
   * bridge: up to 8 categories, each one's change from the previous period as a step, largest
   *   rise first, ending in the net change: what drove the change. Additive measures only (a
   *   sum, never an average); may group by the series field.
   * SHOWCASE.md section 4 has the table of which data fits which form.
   */
  form: ChartForm
  by: BucketBy<F>
  /** Treemap and beeswarm only: a field with one value per bucket (a store's country), shown on hover. */
  detail?: F
}

export type Format = "currency" | "count" | "decimal" | "percent"

export type KpiSpec<F extends string = string, K extends string = string> = {
  id: K
  /** A sum, or sum / sum for averages and rates. */
  formula: { sum: F } | { divide: [numerator: F, denominator: F] }
  format: Format
  /** Which direction is good news (default "up"). Decides the delta's color. */
  good?: "up" | "down"
}

export type Recipe<F extends string = string, V extends string = string, K extends string = string> = {
  /** The look, chosen by the user from the dealt candidates (looks/<name>.md). */
  look: LookName
  /** The layout, chosen with the look (default "stage"). */
  layout?: LayoutName
  data: {
    /** The date field. */
    date: F
    /**
     * The period: exactly one of the four. `periodDays` compares the last n days with the n
     * days before (daily data). `periodMonths` compares the last n calendar months with the n
     * months before (monthly data, or daily data that ends on a month's last day); a month
     * is always counted whole, so months of 28 and 31 days never mix two dates into one.
     * `periodWeeks` is for data with one date a week, on any weekday; `periodQuarters` for data with one
     * date a quarter, or finer data that ends with a calendar quarter.
     */
    periodDays?: number
    periodWeeks?: number
    periodMonths?: number
    periodQuarters?: number
    /**
     * The main number: summed, shown in the headline KPI, the chart, the series and the ranking.
     * `good`: which direction is good news (default "up"); decides the headline delta's color.
     */
    measure: { field: F; format: "currency" | "count"; good?: "up" | "down" }
    /** The colors: one per value, up to 6; past 6, the top 5 plus Other. The series panel filters them. */
    series: F
    /** The tabs in the top bar: up to 4 values; past 4, the top 3 plus an Other tab. Or none. */
    filter?: F
    /**
     * The tabs' order when the values have one (Low, Normal, High, Urgent; east to west). Values not
     * listed follow in alphabetical order. Without it, tabs are alphabetical; give it for Japanese
     * values, whose default order is by character code.
     */
    filterOrder?: string[]
    /**
     * The ranking panel: the field ranked by the measure, and an optional detail line:
     * a field with one value per ranked thing (a store's country, a page's section).
     */
    ranking: { field: F; detail?: F }
    /**
     * Timeline layout: a goal for the measure, only when the data or the user gives one; never
     * invent it. `field`: a summed column of the goal (a sales target per day and store), so the
     * goal to date is exact under every tab and per ranked thing. `total`: one number the user
     * gave for the whole current period (all tabs, all series), spread evenly over the steps.
     */
    goal?: { field: F } | { total: number }
  }
  /**
   * Timeline layout: the What-if slider. It lifts one series' measure in the current period by
   * a percent; `with` lists the summed KPI fields that move with it (transactions move with
   * sales when the assumption is "more customers"). Every other field stays, so a ratio KPI
   * shows the assumption honestly (sales / transactions rises when only sales move).
   */
  whatIf?: { with: F[] }
  /**
   * Face-off layout: the field whose values meet, any two at a time (default: the ranking
   * field). Best with 2 to about 20 values people compare by name: countries, teams, channels.
   * `pair`: the two the user named ("when did A catch up with B"), spelled as in the data; the
   * face-off, the zipper and the hand of cards open on them.
   */
  versus?: { field: F; pair?: [string, string] }
  /**
   * Buttons on the finished screen that swap the layout in front of the audience: the recipe's own layout and one or
   * two more, chosen by the user, in the order of the buttons. Leave it out for no buttons. check:showcase compares
   * the numbers of each with the CSV.
   */
  switcher?: LayoutName[]
  /** Two or three KPIs under the headline (fewer leaves the KPI panel half empty). */
  kpis: KpiSpec<F, K>[]
  /** Two to six views; the first one shows first. */
  views: ViewSpec<F, V>[]
}

/** The screen's recipe: field names from fields.ts, view and KPI names from the locale files. */
export type ShowcaseRecipe = Recipe<ShowcaseField, ViewKey, KpiKey>

/** Layouts that draw amounts as areas, or as bars from zero, only: an amount below zero has no picture there. */
export const NEEDS_POSITIVE: readonly string[] = ["particles", "faceoff", "mosaic", "splitmap", "drop", "magnets", "guess", "zipper", "cards", "strings", "balloons", "droplets", "knockout", "balance", "water", "jackbox", "hops", "flow", "trail", "coil", "dice", "town", "curtain", "cloth"]

/** The two layouts that say what a change is made of share their data and its limits. */
const CAUSES = { least: 3, things: 60, parts: 6, scenes: 4 } as const

// Limits the screen is designed for.
// - series, filterValues, treemap and bubbles buckets: past the limit, the smallest
//   are folded into Other at run time, so totals still agree. The ranking of
//   values is taken across all series (checkboxes do not reshuffle Other).
// - bars: never folded or cut, because their order carries meaning (days, hours,
//   steps). More than `bars` buckets still draws, just thin; group by a coarser field
//   or use a treemap instead (SHOWCASE.md).
// - jackbox and hops: with too many things, those that changed most are shown, and the screen says so.
// - waffle and dumbbell buckets fold into Other like bubbles; bridge buckets fold the
//   smallest changes (not the smallest totals), so a big change of a small thing shows. Beeswarm buckets never
//   fold (an Other dot would be a false outlier); past the limit, check:showcase errs.
export const LIMITS = {
  views: [2, 6],
  kpis: [2, 3],
  /** Layouts the finished screen can switch between, its own among them. */
  switcher: [2, 3],
  periodDays: [7, 31],
  periodWeeks: [4, 26],
  periodMonths: [3, 12],
  periodQuarters: [4, 8],
  series: 6,
  filterValues: 4,
  buckets: { bars: 31, calendar: 31, treemap: 60, beeswarm: 200, bubbles: 8, waffle: 8, dumbbell: 12, bridge: 8, race: 10 },
  /** The timeline needs this many things in the ranking field to race, and this many steps (days, weeks, months or quarters). */
  timeline: { things: 6, steps: 6 },
  /**
   * Particles: at most this many dots (60 frames a second without a graphics card; 3,000 was 48),
   * half as many on a small screen, groups per scene (then Other) and scenes.
   */
  particles: { dots: 1600, smallDots: 800, groups: 8, scenes: 5 },
  /** Split map: levels, and how many things tell something (fewer: use the stage) and stay apart. */
  splitmap: { levels: 3, least: 4, things: 80 },
  /** Drop: how many things make a pile (fewer: use the stage) and stay large enough to grab; bins (then Other) and scenes. */
  drop: { least: 6, things: 80, bins: 12, phoneBins: 8, narrowBins: 4, scenes: 4 },
  /** Magnets: how many things tell something and stay apart; ratio KPIs and series that become magnets. */
  magnets: { least: 8, things: 150, ratios: 2, series: 4 },
  /** Guess: the steps it takes to see a part and draw the rest, and scenes. */
  guess: { steps: 6, scenes: 5 },
  /** Zipper: the steps it takes, how many of the largest things may meet, and pairs in the scene bar. */
  zipper: { steps: 6, among: 8, pairs: 3 },
  /** Hand of cards: how many things make a hand, and how many cards fit in it (the largest). */
  cards: { least: 3, things: 12 },
  /** Strings: how many lines are worth comparing and stay apart, and the steps (both periods) it takes to tell a match from chance. */
  strings: { least: 3, lines: 9, steps: { day: 28, week: 16, month: 12, quarter: 12 } },
  /** Balloons: how many things make a race, about how many are easy to take in, and scenes. */
  balloons: { least: 3, good: 8, scenes: 4 },
  /** Droplets: how many things are worth adding up and stay apart, and about how many are easy to take in. */
  droplets: { least: 4, good: 9, things: 80 },
  /** Knock-out: how many parts make a tower, how many towers a contest, how many stand at once, about how many are easy to take in, and scenes. */
  knockout: { parts: 3, least: 3, towers: 12, good: 8, scenes: 4 },
  /** Balance: how many things are worth weighing, and how many (the largest) fit on the pans and the shelf. */
  balance: { least: 4, things: 14, scenes: 4 },
  /** Water: how many things and how many steps make a landscape, how many peaks stay apart, and scenes. */
  water: { least: 8, steps: 6, peaks: 60, scenes: 4 },
  /** Jack-in-the-box and stepping stones (one set of data): how many things are worth asking about, how many stay apart (those that changed most), parts of a change (then Other), and scenes. */
  jackbox: CAUSES,
  hops: CAUSES,
  /** Flow: bars in a column (then Other) and scenes. */
  flow: { nodes: 12, scenes: 3 },
  /** Trails: how many things make a picture, how many stay apart (the largest), the steps in one moment, moments, and scenes. */
  trail: { least: 3, things: 14, span: { day: 7, week: 4, month: 3, quarter: 1 }, moments: 4, scenes: 4 },
  /** Coil: the steps of both periods it takes to see something come back, and how many of them make a turn, each a scene. */
  coil: { steps: { day: 28, week: 26, month: 24, quarter: 12 }, turns: { day: [5, 6, 7, 8, 9], week: [4, 5, 6, 13], month: [3, 4, 6, 12], quarter: [2, 3, 4] } },
  /** Dice: how many things show whether two properties go together, and properties. The most things: as the magnets. */
  dice: { least: 8, sides: 5 },
  /** Town: how many things make a picture and keep their name (the largest), and scenes. */
  town: { least: 3, things: 16, scenes: 3 },
  /** Bead curtain: how many strings tell what is common, how many stay apart (the largest), and scenes. */
  curtain: { least: 3, things: 24, scenes: 3 },
  /** Tablecloth: how many things have something in common, how many bars stay wide enough (the largest things), and scenes. */
  cloth: { least: 3, things: 16, scenes: 3 },
  /** Mosaic: cuts in the scene bar, and columns per cut (then Other). */
  mosaic: { scenes: 5, columns: 14 },
  /** Deck: named rows (dumbbell, bridge) on a phone held sideways; the rest is Other. */
  deckLowRows: 6,
  /** Face-off: rows per breakdown (then Other) and breakdowns in the switch. */
  faceoff: { rows: 8, breakdowns: 3 },
  /** A beeswarm with fewer things than this shows no spread; use bars or bubbles. */
  beeswarmMin: 12,
} as const

/** Problems with a recipe, as sentences. Empty when it is valid. */
export function recipeProblems(recipe: Recipe, fields: readonly string[]): string[] {
  const problems: string[] = []
  const known = (field: string | undefined, where: string) => {
    if (field !== undefined && !fields.includes(field)) problems.push(`${where}: "${field}" is not a field in fields.ts`)
  }
  const { data, views, kpis } = recipe

  known(data.date, "data.date")
  known(data.measure.field, "data.measure")
  known(data.series, "data.series")
  known(data.filter, "data.filter")
  known(data.ranking.field, "data.ranking")
  known(data.ranking.detail, "data.ranking.detail")
  const unit = periodUnit(recipe)
  const inRange = (n: number | undefined, [min, max]: readonly [number, number]) => Number.isInteger(n) && n! >= min && n! <= max
  const key = PERIOD_KEYS[unit]
  if (Object.values(PERIOD_KEYS).filter((k) => data[k] !== undefined).length !== 1)
    problems.push(`data: give exactly one of ${Object.values(PERIOD_KEYS).join(", ")}`)
  else if (!inRange(data[key], LIMITS[key])) problems.push(`data.${key} must be a whole number from ${LIMITS[key][0]} to ${LIMITS[key][1]}`)
  if (data.filter !== undefined && data.filter === data.series) problems.push("data.filter and data.series must be different fields")
  if (data.ranking.field === data.series) problems.push("data.ranking must not be the series field")
  if (data.filterOrder !== undefined && data.filter === undefined) problems.push("data.filterOrder needs data.filter")
  if (recipe.layout !== undefined && !LAYOUTS.includes(recipe.layout))
    problems.push(`layout must be one of ${LAYOUTS.join(", ")}`)
  if (recipe.switcher) {
    const [least, most] = LIMITS.switcher
    if (recipe.switcher.length < least || recipe.switcher.length > most) problems.push(`switcher: ${least} or ${most} layouts, found ${recipe.switcher.length}; leave it out for no buttons`)
    if (new Set(recipe.switcher).size !== recipe.switcher.length) problems.push("switcher: each layout once")
    for (const l of recipe.switcher) if (!LAYOUTS.includes(l)) problems.push(`switcher: "${l}" is no layout`)
    if (!recipe.switcher.includes(recipe.layout ?? "stage")) problems.push(`switcher must include the recipe's own layout "${recipe.layout ?? "stage"}"`)
  }
  const goal = data.goal
  if (goal && "field" in goal) {
    known(goal.field, "data.goal")
    if (goal.field === data.measure.field) problems.push("data.goal: the goal field must be its own column, not the measure")
  } else if (goal && !(Number.isFinite(goal.total) && goal.total > 0)) problems.push("data.goal.total must be a number above 0")
  if (recipe.versus) {
    known(recipe.versus.field, "versus")
    if (recipe.versus.field === data.series || recipe.versus.field === data.date) problems.push("versus: the field must not be the series or the date")
    if (recipe.versus.pair && recipe.versus.pair[0] === recipe.versus.pair[1]) problems.push("versus.pair: name two different values")
  }
  if (recipe.whatIf) {
    const kpiFields = summedFields(recipe)
    for (const f of recipe.whatIf.with) {
      known(f, "whatIf.with")
      if (f === data.measure.field) problems.push("whatIf.with: the measure always moves; list only other fields")
      else if (goal && "field" in goal && f === goal.field) problems.push("whatIf.with: a goal never moves with an assumption; leave the goal field out")
      else if (fields.includes(f) && !kpiFields.includes(f)) problems.push(`whatIf.with: "${f}" is in no KPI, so moving it changes nothing`)
    }
  }
  if (recipe.layout === "timeline" && periodLength(recipe) < LIMITS.timeline.steps)
    problems.push(`layout "timeline" needs a period of at least ${LIMITS.timeline.steps} ${unit}s to play through`)

  const [minViews, maxViews] = LIMITS.views
  if (views.length < minViews || views.length > maxViews) problems.push(`views: ${minViews} to ${maxViews} views, found ${views.length}`)
  const ids = views.map((v) => v.id)
  if (new Set(ids).size !== ids.length) problems.push("views: each id once")
  views.forEach((v, i) => {
    const where = `views[${i}] (${v.id})`
    if (v.form === "race") problems.push(`${where}: form "race" is the timeline layout's own chart; use layout: "timeline"`)
    if ("date" in v.by) {
      if (v.form !== "bars" && v.form !== "calendar") problems.push(`${where}: a date grouping needs form "bars" or "calendar"`)
      if (v.form === "calendar" && v.by.date !== "day") problems.push(`${where}: form "calendar" needs { date: "day" }`)
      if (v.by.date !== "weekday" && v.by.date !== unit) problems.push(`${where}: { date: "${v.by.date}" } needs ${PERIOD_KEYS[v.by.date]} (use { date: "${unit}" })`)
      if (v.by.date === "weekday" && unit !== "day")
        problems.push(`${where}: { date: "weekday" } needs periodDays: ${unit}s ${unit === "week" ? "have one date each" : "hold different numbers of each weekday"}`)
      if (v.by.date === "weekday" && unit === "day" && data.periodDays! % 7 !== 0)
        problems.push(
          `${where}: { date: "weekday" } needs periodDays 7, 14, 21 or 28: in ${data.periodDays} days some weekdays come one more time than others and look larger`
        )
    } else {
      if (v.form === "calendar") problems.push(`${where}: form "calendar" needs { date: "day" }`)
      if (v.form === "beeswarm" && v.by.order !== undefined) problems.push(`${where}: a beeswarm places by value; leave out order`)
      known(v.by.field, where)
      // A bridge shows changes, not series colors: "which product drove the change" is its best question.
      if (v.by.field === data.series && v.form !== "bridge") problems.push(`${where}: grouping by the series field leaves one color per bucket`)
      if (v.by.field === data.filter) problems.push(`${where}: grouping by the filter field leaves one bucket per tab`)
      if (v.by.label === "hour" && v.by.order !== "number") problems.push(`${where}: label "hour" needs order "number"`)
    }
    if (v.detail !== undefined) {
      known(v.detail, `${where}.detail`)
      if (v.form !== "treemap" && v.form !== "beeswarm") problems.push(`${where}: detail is for treemap and beeswarm views only`)
    }
  })

  const [minKpis, maxKpis] = LIMITS.kpis
  if (kpis.length < minKpis || kpis.length > maxKpis) problems.push(`kpis: ${minKpis} to ${maxKpis} KPIs, found ${kpis.length}`)
  if (new Set(kpis.map((k) => k.id)).size !== kpis.length) problems.push("kpis: each id once")
  kpis.forEach((k, i) => {
    const where = `kpis[${i}] (${k.id})`
    if ("sum" in k.formula) known(k.formula.sum, where)
    else k.formula.divide.forEach((f) => known(f, where))
  })
  return problems
}

/** The face-off's field: `versus`, or the ranking field. */
export const versusField = (recipe: Recipe) => recipe.versus?.field ?? recipe.data.ranking.field

/** The recipe key of each period unit. */
export const PERIOD_KEYS = { day: "periodDays", week: "periodWeeks", month: "periodMonths", quarter: "periodQuarters" } as const
export type PeriodUnit = keyof typeof PERIOD_KEYS

/** The period's unit: of the one key the recipe gives; "day" without any. */
export function periodUnit(recipe: Recipe): PeriodUnit {
  return (Object.keys(PERIOD_KEYS) as PeriodUnit[]).find((unit) => recipe.data[PERIOD_KEYS[unit]] !== undefined) ?? "day"
}

/** The period's length in its unit. */
export function periodLength(recipe: Recipe): number {
  return recipe.data[PERIOD_KEYS[periodUnit(recipe)]] ?? 0
}

/**
 * Fields whose name says they must not be summed (SHOWCASE.md section 2): averages, rates
 * and shares anywhere; stock counts (headcount, balance, inventory, backlog) as the measure
 * or a `sum` KPI, where adding them across dates counts the same things again. As a
 * denominator, a stock summed over dates is "person-months" and gives an honest average rate.
 */
const AVERAGE_NAME = /(^|[^a-z])(avg|average|mean|median|rate|ratio|pct|percent|share)([^a-z]|$)/i
const STOCK_NAME = /(^|[^a-z])(headcount|balance|inventory|stock|backlog|open)([^a-z]|$)/i
/** Splits camelCase so the patterns see words: "avgTenureYears" → "avg Tenure Years". */
const words = (field: string) => field.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ")

export function summingNotes(recipe: Recipe): string[] {
  const notes: string[] = []
  const average = (field: string, where: string) => {
    if (AVERAGE_NAME.test(words(field)))
      notes.push(`${where}: "${field}" looks like an average or rate; summing it is wrong. Sum its parts instead (SHOWCASE.md section 2)`)
  }
  const stock = (field: string, where: string) => {
    if (STOCK_NAME.test(words(field)))
      notes.push(`${where}: "${field}" looks like a count at a point in time; summing it over dates counts the same things again (SHOWCASE.md section 2)`)
  }
  average(recipe.data.measure.field, "data.measure")
  stock(recipe.data.measure.field, "data.measure")
  const goal = recipe.data.goal
  if (goal && "field" in goal) {
    average(goal.field, "data.goal")
    stock(goal.field, "data.goal")
  }
  for (const k of recipe.kpis) {
    if ("sum" in k.formula) {
      average(k.formula.sum, `kpis (${k.id})`)
      stock(k.formula.sum, `kpis (${k.id})`)
    } else {
      k.formula.divide.forEach((f) => average(f, `kpis (${k.id})`))
      // A stock is fine as the denominator (per person-month), not as the numerator.
      stock(k.formula.divide[0], `kpis (${k.id}) numerator`)
    }
  }
  return notes
}

/** Every field the queries must sum: the measure, the KPI fields and a goal field. */
export function summedFields(recipe: Recipe): string[] {
  const out = new Set<string>([recipe.data.measure.field])
  const goal = recipe.data.goal
  if (goal && "field" in goal) out.add(goal.field)
  for (const k of recipe.kpis) {
    if ("sum" in k.formula) out.add(k.formula.sum)
    else k.formula.divide.forEach((f) => out.add(f))
  }
  return [...out]
}
