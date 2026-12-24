import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup } from "@base-ui/react/toggle-group"
import { ArrowDown, ArrowUp, Layers2, Music2, Pause, Play, RotateCcw, Scale, Shuffle, SkipForward, Dices, History, ListFilter, Waves, Wind, MoveHorizontal, MoveRight, Rotate3d, Scissors } from "lucide-react"

import { t } from "@/i18n"

import { periodUnit } from "../recipe.types"
import { recipe } from "../recipe"
import { displayValue } from "../format"
import type { DropScene } from "../data/drop"
import type { MagnetScene } from "../data/magnets"
import type { ParticleScene } from "../data/particles"
import { playAct, playScenes } from "../plays"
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
 * choosing a scene or a press on the chart stops it there. Only the deck's scenes also turn by a swipe or an arrow key.
 */
export function SceneBar() {
  const { particles, mosaic, split, drop, magnets, guess, play, act, deck, scene, setScene, playing, setPlaying } = useShowcase()
  const cuts = split?.levels ?? (particles ?? mosaic ?? drop ?? magnets)?.scenes
  const scenes = play ? playScenes(play) : cuts ? cuts.map((s) => ({ id: s.id, name: "kind" in s ? sceneName(s) : magnetScene(s.id) })) : guess ? guess.data.scenes.map((s) => ({ id: s.id, name: s.kind === "whole" ? t.showcaseKit.sceneWhole : displayValue(s.id) })) : deck ? recipe.views.map((v) => ({ id: v.id, name: t.showcase.views[v.id] })) : null
  if (!scenes) return null
  const own = drop ? t.showcaseKit.dropShake : magnets ? t.showcaseKit.magnetReset : guess ? t.showcaseKit.guessAgain : play ? playAct(play) : null
  const Icon = drop ? Shuffle : play?.layout === "zipper" ? MoveHorizontal : play?.layout === "cards" ? Layers2 : play?.layout === "strings" ? Music2 : play?.layout === "balloons" ? (recipe.data.measure.good === "down" ? ArrowDown : ArrowUp) : play?.layout === "knockout" ? Wind : play?.layout === "balance" ? Scale : play?.layout === "water" ? Waves : play?.layout === "jackbox" || play?.layout === "hops" ? SkipForward : play?.layout === "flow" ? ListFilter : play?.layout === "trail" ? History : play?.layout === "coil" ? MoveHorizontal : play?.layout === "dice" ? Dices : play?.layout === "town" ? Rotate3d : play?.layout === "curtain" ? Scissors : play?.layout === "cloth" ? MoveRight : RotateCcw
  return (
    <div className="look-panel flex h-12 max-w-full items-center gap-1 border border-panel-border p-1 portrait:w-full short:h-11 pointer-coarse:h-13 pointer-coarse:short:h-13">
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
            className="flex h-10 min-w-0 cursor-pointer items-center justify-center rounded-full px-4 text-body font-medium text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-panel data-pressed:bg-accent data-pressed:text-on-accent max-md:px-2.5 pointer-coarse:text-ink portrait:min-w-11 portrait:grow portrait:px-2 portrait:text-caption short:h-9 pointer-coarse:h-11 pointer-coarse:short:h-11"
          >
            <span className="truncate portrait:line-clamp-2 portrait:leading-tight portrait:whitespace-normal">{s.name}</span>
          </Toggle>
        ))}
      </ToggleGroup>
      {own && (
        <button
          type="button"
          onClick={act}
          aria-label={own}
          title={own}
          className="flex h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent short:h-9 short:min-w-9 pointer-coarse:h-11 pointer-coarse:min-w-11 pointer-coarse:short:h-11"
        >
          <Icon aria-hidden="true" className="size-4" />
          {play && <span className="pr-2 text-body font-medium whitespace-nowrap max-lg:hidden">{own}</span>}
        </button>
      )}
      <button
        type="button"
        onClick={() => setPlaying(!playing)}
        aria-label={playing ? t.showcaseKit.pause : t.showcaseKit.play}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent short:size-9 pointer-coarse:size-11 pointer-coarse:short:size-11"
      >
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      </button>
    </div>
  )
}
