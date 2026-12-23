import { t } from "@/i18n"

import { verdict, type GridScene, type Grid } from "../data/grid"
import { displayValue, measure, signed } from "../format"
import { recipe } from "../recipe"
import type { CausesInk } from "./causesPaint"

// What the three layouts of data/grid.ts (town, bead curtain, tablecloth) say alike.

export const change = (v: number) => signed(v, measure.full(Math.abs(v)))

/** How many of the things a part moved the same way in, and whether that is common to them or the work of one. */
export function verdictText(things: GridScene["things"], part: number): string {
  const k = t.showcaseKit
  const { way, count, of, top, says } = verdict(things, part)
  if (way === 0) return k.gridMixed
  const many = (way > 0 ? k.gridUp : k.gridDown).replace("{count}", String(count)).replace("{all}", String(of))
  return `${many} · ${count === of ? k.gridAll : says === "shared" ? k.gridShared : says === "one" ? k.gridOne.replace("{name}", displayValue(things[top].id)) : k.gridMixed}`
}

/** What the change of all the things on the screen is called: with too many, that they are the largest. */
export const wholeText = (scene: GridScene) =>
  (scene.things.length < scene.of ? t.showcaseKit.gridLargest : t.showcaseKit.causesAll).replace("{measure}", t.showcase.measureTitle).replace("{count}", String(scene.things.length))
export const leadText = (name: string) => t.showcaseKit.causesLead.replace("{name}", name).replace("{measure}", t.showcase.measureTitle)
export const cellText = (thing: string, part: string) => t.showcaseKit.gridCell.replace("{name}", thing).replace("{part}", part)

/** The rows of the details of one part of one thing. */
export const cellRows = ({ now, was, change: v }: Pick<Grid, "now" | "was" | "change">) => [
  { label: t.showcaseKit.causesChange, value: change(v) },
  { label: t.showcaseKit.causesWas, value: measure.full(was) },
  { label: t.showcaseKit.causesNow, value: measure.full(now) },
]

export function inkOf(css: CSSStyleDeclaration, small: boolean): CausesInk {
  const color = (name: string) => css.getPropertyValue(name)
  const good = recipe.data.measure.good !== "down"
  return { css, color, up: color(good ? "--positive" : "--negative"), down: color(good ? "--negative" : "--positive"), change, small }
}
