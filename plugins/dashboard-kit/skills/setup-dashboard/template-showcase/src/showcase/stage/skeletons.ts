import type * as React from "react"

import type { LayoutName } from "../recipe.types"
import { Stage, type StageProps } from "./Stage"
import { DeckStage } from "./DeckStage"
import { SplitStage } from "./SplitStage"
import { WideStage } from "./WideStage"

/**
 * One skeleton per layout: the only files that decide placement. Layouts may share one (the
 * stage and the timeline differ in their parts, parts/registry.tsx). A recipe names a layout
 * and never places anything.
 */
export const SKELETONS: Record<LayoutName, (props: StageProps) => React.ReactNode> = {
  stage: Stage,
  timeline: Stage,
  particles: WideStage,
  faceoff: SplitStage,
  deck: DeckStage,
  mosaic: WideStage,
  splitmap: WideStage,
  drop: WideStage,
  magnets: WideStage,
  guess: WideStage,
  zipper: WideStage,
  cards: WideStage,
  strings: WideStage,
  balloons: WideStage,
  droplets: WideStage,
  knockout: WideStage,
  balance: WideStage,
  water: WideStage,
  jackbox: WideStage,
  hops: WideStage,
  flow: WideStage,
  trail: WideStage,
  coil: WideStage,
  dice: WideStage,
  town: WideStage,
  curtain: WideStage,
  cloth: WideStage,
}
