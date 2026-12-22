import { Pause, Play } from "lucide-react"

import { t } from "@/i18n"

import { useShowcase } from "../state"

/** The screen's title and what is counted, on the left half. */
export function VersusTitle() {
  return (
    <h1 className="truncate text-body">
      <span className="font-semibold">{t.showcase.title}</span>
      <span className="opacity-80"> · {t.showcase.measureTitle}</span>
    </h1>
  )
}

/** Plays the opponents: the right half meets one thing after another, largest first. */
export function VersusBar() {
  const { versus, playing, setPlaying } = useShowcase()
  if (!versus || versus.data.things.length < 3) return null
  const Icon = playing ? Pause : Play
  return (
    <button
      type="button"
      onClick={() => setPlaying(!playing)}
      className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-panel-border bg-panel px-4 text-body font-medium whitespace-nowrap text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent short:h-9"
    >
      <Icon aria-hidden="true" className="size-4 text-accent" />
      {playing ? t.showcaseKit.pause : t.showcaseKit.playOpponents}
    </button>
  )
}
