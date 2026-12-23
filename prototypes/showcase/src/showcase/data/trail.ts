import { LIMITS, periodUnit } from "../recipe.types.ts"
import { OTHER, sum, type ShowcaseModel } from "./model.ts"
import { monthStart, shiftDays } from "./queries.ts"
import { splitFields, type SplitLevel } from "./splitMap.ts"

// The trails layout's data: every thing as a point that wanders through the period: how much it is, and how
// that compares with the same time one period earlier. A moment is a week (or a quarter), not a day, so that
// weekdays do not shake the points. The recipe adds nothing: the filter, the series and the view fields are the scenes.

export type TrailThing = {
  id: string
  /** Per moment: what it came to, and one period earlier. */
  now: number[]
  was: number[]
  /** Position in the series colors, for the series themselves. */
  color: number | null
}
export type TrailScene = {
  id: string
  kind: SplitLevel["kind"]
  /** The largest first. */
  things: TrailThing[]
  /** How many things there are in all. */
  of: number
}
export type Trail = {
  unit: "day" | "month"
  /** Days or months in a moment. */
  span: number
  /** First and last step of each moment. */
  moments: { from: string; to: string }[]
  /** Everything, per moment. */
  now: number[]
  was: number[]
  scenes: TrailScene[]
}

/** The sums of every `span` steps in a row. */
export const rolling = (values: readonly number[], span: number) => values.slice(span - 1).map((_, i) => sum(values.slice(i, i + span)))

/** The change as a share, from one period earlier. */
export const growth = (o: Pick<TrailThing, "now" | "was">, moment: number) => o.now[moment] / o.was[moment] - 1

/** The thing whose growth turned most between the first and the last moment. */
export const wanderer = (things: readonly TrailThing[]) =>
  things.map((o, i) => ({ i, far: Math.abs(Math.log(1 + growth(o, o.now.length - 1)) - Math.log(1 + growth(o, 0))) })).sort((a, b) => b.far - a.far || a.i - b.i)[0].i

export type Turn = "faster" | "slower" | "toGrowth" | "toLoss" | "worse" | "better" | "same"
/** What became of a thing's growth between the first and the last moment, in one word. Within a point it is the same. */
export function turnOf(thing: Pick<TrailThing, "now" | "was">): Turn {
  const [from, to] = [growth(thing, 0), growth(thing, thing.now.length - 1)]
  if (Math.abs(to - from) < 0.01) return "same"
  if (from < 0 && to > 0) return "toGrowth"
  if (from > 0 && to < 0) return "toLoss"
  if (from + to > 0) return to > from ? "faster" : "slower"
  return to < from ? "worse" : "better"
}

/** Null without its rows (another layout), with too short a period, or too few things that are there all the time. */
export function trailData(model: ShowcaseModel): Trail | null {
  const { recipe, data } = model
  const rows = data.rows.trails
  if (!rows) return null
  const unit = periodUnit(recipe)
  const stepsOf = ({ from, to }: { from: string; to: string }) => {
    const out: string[] = []
    if (unit === "month") for (let d = from; d <= to; d = monthStart(d, 1)) out.push(d.slice(0, 7))
    else for (let d = from; d <= to; d = shiftDays(d, 1)) out.push(d)
    return out
  }
  const steps = stepsOf(data.periods.current)
  const before = stepsOf(data.periods.previous)
  const { least, things: most, moments: enough, scenes: count, days, months } = LIMITS.trail
  const span = unit === "day" ? days : months
  if (steps.length - span + 1 < enough || before.length !== steps.length) return null
  const { date, measure } = recipe.data
  const place = new Map<string, { now: boolean; i: number }>([...steps.map((s, i) => [s, { now: true, i }] as const), ...before.map((s, i) => [s, { now: false, i }] as const)])
  const lines = (field: string, key: (value: string) => string) => {
    const out = new Map<string, { now: number[]; was: number[] }>()
    for (const row of rows[field] ?? []) {
      const at = place.get(String(row[date]).slice(0, unit === "month" ? 7 : 10))
      if (!at) continue
      const id = key(String(row[field] ?? ""))
      if (!out.has(id)) out.set(id, { now: steps.map(() => 0), was: steps.map(() => 0) })
      out.get(id)![at.now ? "now" : "was"][at.i] += Number(row[measure.field] ?? 0) || 0
    }
    return out
  }
  const fields = splitFields(recipe)
  /** The ranked field opens the screen when all of its things are there, else a field with enough of them to make a picture. */
  const first = (s: TrailScene & { ranked: boolean }) => (s.things.length < s.of ? 0 : 1) * (s.ranked ? 3 : s.things.length >= 5 && s.kind !== "series" ? 2 : 1)
  const scenes = fields
    .map(({ field, id, kind }): TrailScene & { ranked: boolean } => {
      const all = [...lines(field, kind === "series" ? (v) => model.series[model.seriesIndex({ [field]: v })] ?? OTHER : (v) => v)]
      const things = all
        .map(([name, l]) => ({ id: name, now: rolling(l.now, span), was: rolling(l.was, span), color: kind === "series" ? model.series.indexOf(name) : null }))
        // Without an amount at some moment there is no growth to show, and the way would have holes.
        .filter((o) => o.now.every((v) => v > 0) && o.was.every((v) => v > 0))
        .sort((a, b) => b.now.at(-1)! - a.now.at(-1)! || a.id.localeCompare(b.id))
      return { id, kind, things: things.slice(0, most), of: all.filter(([, l]) => sum(l.now) + sum(l.was) > 0).length, ranked: field === recipe.data.ranking.field }
    })
    .filter((s) => s.things.length >= least)
    .sort((a, b) => first(b) - first(a))
  if (scenes.length === 0) return null
  // Every field has the same total: any one with rows will do.
  const whole = [...lines(fields.find((f) => (rows[f.field] ?? []).length > 0)!.field, () => "").values()][0]
  return {
    unit,
    span,
    moments: steps.slice(span - 1).map((to, i) => ({ from: steps[i], to })),
    now: rolling(whole.now, span),
    was: rolling(whole.was, span),
    scenes: scenes.slice(0, count).map(({ id, kind, things, of }) => ({ id, kind, things, of })),
  }
}
