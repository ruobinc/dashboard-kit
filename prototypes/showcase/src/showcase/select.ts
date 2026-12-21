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
    // A bridge grouped by the series field has one row per series: that row stays bright.
    test = view.form === "bridge" ? (m) => buckets[m.slot]?.id === selection.series : (m) => !m.tone && m.product === index
  } else {
    if (!("field" in view.by) || view.by.field !== rankingField) return null
    test = (m) => buckets[m.slot]?.id === selection.id
  }
  return marks.some((m) => m.w * m.h > 0 && test(m)) ? test : null
}

/**
 * "You are here" (stop H): where a thing stands in the whole ranking under the current
 * filter. `top` is the smallest share of things it is among (rank 12 of 48 is the top 25%),
 * so the leader of 48 is in the top 3%, never "top 0%". Null when the thing is not ranked.
 */
export function standing(ranking: readonly { id: string; rank: number }[], id: string): { rank: number; count: number; top: number } | null {
  const item = ranking.find((r) => r.id === id)
  if (!item || ranking.length === 0) return null
  return { rank: item.rank, count: ranking.length, top: Math.ceil((item.rank / ranking.length) * 100) / 100 }
}

/**
 * The rows of the ranking panel: the top `rows`, and when the selected thing is ranked lower,
 * the top `rows - 1` and that thing in the last row, so the viewer always sees where it stands.
 */
export function rankingRows<T extends { id: string }>(ranking: readonly T[], selectedId: string | null, rows = 8): T[] {
  const top = ranking.slice(0, rows)
  if (selectedId == null || top.some((r) => r.id === selectedId)) return top
  const chosen = ranking.find((r) => r.id === selectedId)
  return chosen ? [...ranking.slice(0, rows - 1), chosen] : top
}

/** Things whose display name (or raw value) holds the query, case and width ignored, in rank order. */
export function findThings<T extends { id: string }>(ranking: readonly T[], query: string, name: (id: string) => string, limit = 8): T[] {
  const fold = (s: string) => s.normalize("NFKC").toLowerCase()
  const q = fold(query.trim())
  if (!q) return ranking.slice(0, limit)
  return ranking.filter((r) => fold(name(r.id)).includes(q) || fold(r.id).includes(q)).slice(0, limit)
}
