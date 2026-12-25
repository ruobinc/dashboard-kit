import { Slider } from "@base-ui/react/slider"
import { Pause, Play } from "lucide-react"

import { t } from "@/i18n"

import { stepLabel } from "../format"
import { useShowcase } from "../state"

/**
 * The timeline's time control, in the bottom slot: play, then a track with two thumbs. The
 * filled thumb is "up to": every part shows the period up to that step. The hollow one is
 * "compare from": the movers panel compares ranks there and at "up to". Dragging either is a
 * data update (the fast glide); playing moves "up to" a step at a time to the end.
 */
export function Scrubber() {
  const { timeline, span, setSpan, playing, setPlaying } = useShowcase()
  if (!timeline) return null
  const steps = timeline.steps
  return (
    <div className="flex size-full items-center gap-3 rounded-full border border-panel-border bg-panel py-1 pr-5 pl-1 shadow-sm shadow-ink/5">
      <button
        type="button"
        onClick={() => setPlaying(!playing)}
        aria-label={playing ? t.showcaseKit.pause : t.showcaseKit.play}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        {playing ? <Pause aria-hidden="true" className="size-4" /> : <Play aria-hidden="true" className="size-4" />}
      </button>
      <Slider.Root
        aria-label={t.showcaseKit.timeLabel}
        min={0}
        max={timeline.last}
        step={1}
        minStepsBetweenValues={1}
        value={[span.from, span.to]}
        onValueChange={(value) => {
          const [from, to] = value as number[]
          setPlaying(false)
          setSpan({ from, to })
        }}
        className="min-w-0 flex-1"
      >
        <Slider.Control className="flex h-10 w-full cursor-pointer touch-none items-center">
          <Slider.Track className="relative h-1.5 w-full rounded-full bg-grid">
            <Slider.Indicator className="rounded-full bg-accent/40" />
            <Slider.Thumb
              index={0}
              getAriaValueText={(_, v) => stepLabel(steps[v])}
              aria-label={t.showcaseKit.fromThumb}
              className="size-4 rounded-full border-2 border-accent bg-panel outline-none has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2"
            />
            <Slider.Thumb
              index={1}
              getAriaValueText={(_, v) => stepLabel(steps[v])}
              aria-label={t.showcaseKit.toThumb}
              className="size-5 rounded-full bg-accent shadow-sm shadow-ink/20 outline-none has-focus-visible:ring-2 has-focus-visible:ring-accent has-focus-visible:ring-offset-2"
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <span className="min-w-24 shrink-0 text-right text-body font-medium whitespace-nowrap tabular-nums">{stepLabel(steps[span.to])}</span>
    </div>
  )
}
