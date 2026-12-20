import type { PaletteName } from "./palettes"
import type { PartName } from "./parts/registry"

// The only file a later AI edits: the palette name and which registered part
// fills each Stage slot. Placement, sizes and colors are not configurable here.

export type SlotName = "top" | "leftTop" | "leftBottom" | "right" | "bottom"

export type ScreenConfig = {
  palette: PaletteName
  slots: Record<SlotName, PartName>
}

export const screenConfig: ScreenConfig = {
  palette: "harbor",
  slots: {
    top: "topBar",
    leftTop: "kpi",
    leftBottom: "productMix",
    right: "storeRanking",
    bottom: "viewSwitcher",
  },
}
