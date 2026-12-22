import { LIMITS } from "../recipe.types.ts"
import { sum, type ShowcaseModel } from "./model.ts"
import { versusData, type Breakdown } from "./versus.ts"

// The hand of cards layout's data: every thing is a card that shows its mix, as shares of its own
// total. The recipe adds nothing: the things and the ways to split them are the face-off's
// (`versus`, or the ranking field; the series, the weekdays and the views that cross them).

export type Card = { id: string; total: number }
export type CardScene = Pick<Breakdown, "id" | "kind" | "rows"> & {
  /** Per card, per row: the share of the card's own total. */
  shares: number[][]
  /** The largest share on any card: the common scale of the bars. */
  mostShare: number
  /** The largest difference in one row between any two cards: the common scale of what is left. */
  mostGap: number
}
export type Cards = { cards: Card[]; /** Things that are not in the hand. */ more: number; scenes: CardScene[] }

/** Differences below this, in shares, never fill the card: a small rest has to look small. */
const LEAST_GAP = 0.08
/** A way to split the cards in which no two differ by this much tells nothing: it goes when another is left. */
const TELLS = 0.03

/** The rows in which two cards differ, most first; `gap` above 0: the first has more. */
export function differences(scene: CardScene, a: number, b: number): { row: number; gap: number }[] {
  return scene.rows.map((_, row) => ({ row, gap: scene.shares[a][row] - scene.shares[b][row] })).sort((x, y) => Math.abs(y.gap) - Math.abs(x.gap))
}

/** How different two cards are, 0–1: the part of one that would have to change to make it the other. */
export const apartness = (scene: CardScene, a: number, b: number) => sum(scene.rows.map((_, r) => Math.abs(scene.shares[a][r] - scene.shares[b][r]))) / 2

/** The card least like a given one. */
export function mostUnlike(scene: CardScene, card: number): number {
  const others = scene.shares.map((_, i) => i).filter((i) => i !== card)
  return others.sort((x, y) => apartness(scene, card, y) - apartness(scene, card, x))[0]
}

/** What the screen opens on: the two cards the recipe names, else the two that differ most. */
export function openingCards(scene: CardScene, asked: readonly number[] = []): [number, number] {
  if (asked.length === 2 && asked.every((i) => i >= 0)) return [asked[0], asked[1]]
  let best: [number, number] = [0, 1]
  scene.shares.forEach((_, i) => {
    const j = mostUnlike(scene, i)
    if (apartness(scene, i, j) > apartness(scene, best[0], best[1]) + 1e-12) best = i < j ? [i, j] : [j, i]
  })
  return best
}

/** Null without its rows (another layout), with too few things, or with nothing to split them by. */
export function cardsData(model: ShowcaseModel): Cards | null {
  const versus = versusData(model)
  if (!versus || versus.things.length < LIMITS.cards.least) return null
  // The largest ones, and those the recipe names.
  const asked = versus.things.filter((x) => model.recipe.versus?.pair?.includes(x.id))
  const hand = [...new Set([...asked, ...versus.things])].slice(0, LIMITS.cards.things)
  const cards = versus.things.filter((x) => hand.includes(x)).map(({ id, total }) => ({ id, total }))
  const scenes = versus.breakdowns
    .filter((b) => b.rows.length > 1)
    .map(({ id, kind, rows, values }): CardScene => {
      const shares = cards.map((c) => {
        const v = values.get(c.id) ?? rows.map(() => 0)
        const all = sum(v)
        return v.map((x) => (all > 0 ? x / all : 0))
      })
      const spans = rows.map((_, r) => shares.map((s) => s[r]))
      return { id, kind, rows, shares, mostShare: Math.max(...shares.flat()), mostGap: Math.max(LEAST_GAP, ...spans.map((s) => Math.max(...s) - Math.min(...s))) }
    })
  const telling = scenes.filter((s) => s.rows.some((_, r) => Math.max(...s.shares.map((v) => v[r])) - Math.min(...s.shares.map((v) => v[r])) >= TELLS))
  return scenes.length > 0 ? { cards, more: versus.things.length - cards.length, scenes: telling.length > 0 ? telling : scenes.slice(0, 1) } : null
}
