import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { Pause, Play, RotateCcw, Shuffle } from "lucide-react"

import { t } from "@/i18n"

import { periodUnit } from "../recipe.types"
import { recipe } from "../recipe"
import type { DropScene } from "../data/drop"
import type { MagnetScene } from "../data/magnets"
import type { ParticleScene } from "../data/particles"
import type { ViewKey } from "../recipe.types"
import { useShowcase } from "../state"

function sceneName(scene: { id: string; kind: ParticleScene["kind"] | DropScene["kind"]; view?: ParticleScene["view"] }) {
  if (scene.kind === "whole") return t.showcaseKit.sceneWhole
  if (scene.kind === "filter") return t.showcase.filterLabel
  if (scene.kind === "series") return t.showcaseKit.sceneSeries
  if (scene.kind === "growth") return t.showcaseKit.sceneGrowth
  if (scene.kind === "feature") return t.showcaseKit.sceneFeature
  if (scene.kind === "date" && scene.view && "date" in scene.view.by && scene.view.by.date === "weekday") return t.showcaseKit.weekday
  if (scene.kind === "date") return periodUnit(recipe) === "month" ? t.showcaseKit.sceneMonths : t.showcaseKit.sceneDays
  return t.showcase.views[scene.id as ViewKey]
}

const magnetScene = (id: MagnetScene["id"]) => ({ growth: t.showcaseKit.sceneGrowth, sizeGrowth: t.showcaseKit.magnetBoth, mix: t.showcaseKit.sceneSeries })[id]

/**
 * The wide layouts' scenes and play. Playing shows one scene after another and starts over;
 * choosing a scene, an arrow key or a press on the chart stops it there.
 */
export function SceneBar() {
  const { particles, mosaic, split, drop, magnets, act, deck, scene, setScene, playing, setPlaying } = useShowcase()
  const cuts = split?.levels ?? (particles ?? mosaic ?? drop ?? magnets)?.scenes
  const scenes = cuts ? cuts.map((s) => ({ id: s.id, name: "kind" in s ? sceneName(s) : magnetScene(s.id) })) : deck ? recipe.views.map((v) => ({ id: v.id, name: t.showcase.views[v.id] })) : null
  if (!scenes) return null
  return (
    <div className="look-panel flex h-12 max-w-full items-center gap-1 border border-panel-border p-1 short:h-11">
      <ToggleGroup
        aria-label={t.showcase.viewsLabel}
        value={[String(scene)]}
        onValueChange={(value) => {
          if (value[0] !== undefined) setScene(Number(value[0]))
        }}
        className="flex min-w-0 flex-1 items-center"
      >
        {scenes.map((s, i) => (
          <Toggle
            key={s.id}
            value={String(i)}
            className="h-10 min-w-0 cursor-pointer truncate rounded-full px-4 text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent data-pressed:bg-accent data-pressed:text-on-accent max-md:px-2.5 portrait:px-2 portrait:text-caption short:h-9"
          >
            {s.name}
          </Toggle>
        ))}
      </ToggleGroup>
      {(drop || magnets) && (
        <button
          type="button"
          onClick={act}
          aria-label={drop ? t.showcaseKit.dropShake : t.showcaseKit.magnetReset}
          title={drop ? t.showcaseKit.dropShake : t.showcaseKit.magnetReset}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent short:size-9"
        >
          {drop ? <Shuffle aria-hidden="true" className="size-4" /> : <RotateCcw aria-hidden="true" className="size-4" />}
        </button>
      )}
      <button
        type="button"
        onClick={() => setPlaying(!playing)}
        aria-label={playing ? t.showcaseKit.pause : t.showcaseKit.play}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent short:size-9"
      >
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      </button>
    </div>
  )
}
