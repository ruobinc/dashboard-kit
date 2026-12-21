import type { Bucket } from "./data/model"
import type { Mark } from "./chart/layout"
import type { ViewSpec } from "./recipe.types"

// One selection for the whole screen (stop G). The viewer selects a series (by clicking a
// mark in the chart) or a thing of the ranking field (by clicking a ranking row); every part
// that shows it keeps it bright and dims the rest. Clicking it again, clicking the empty
// chart or pressing Esc clears it. Pointing at a series row in the series panel is a
// short-lived selection (a peek) that wins while the pointer stays.

export type Selection = { kind: "series"; series: string } | { kind: "thing"; id: string }

export const sameSelection = (a: Selection | null, b: Selection | null) =>
  a === b || (a != null && b != null && a.kind === b.kind && (a.kind === "series" ? a.series === (b as typeof a).series : a.id === (b as typeof a).id))

/** The selection after a click on `next`: the same one again clears it. */
export const toggleSelection = (current: Selection | null, next: Selection) => (sameSelection(current, next) ? null : next)

/**
 * Whether each mark stays bright under the selection, or null when nothing should dim:
 * no selection, or nothing in this view shows it (a store selected while the day view is
 * open), so the chart never goes all dim. A thing is matched only in views grouped by the
 * ranking field, where a bucket is that thing.
 */
export function brightMarks(
  marks: readonly Mark[],
  buckets: readonly Bucket[],
  view: ViewSpec,
  selection: Selection | null,
  series: readonly string[],
  rankingField: string
): ((m: Mark) => boolean) | null {
  if (!selection) return null
  let test: (m: Mark) => boolean
  if (selection.kind === "series") {
    const index = series.indexOf(selection.series)
    if (index < 0) return null
    test = (m) => !m.tone && m.product === index
  } else {
    if (!("field" in view.by) || view.by.field !== rankingField) return null
    test = (m) => buckets[m.slot]?.id === selection.id
  }
  return marks.some((m) => m.w * m.h > 0 && test(m)) ? test : null
}
