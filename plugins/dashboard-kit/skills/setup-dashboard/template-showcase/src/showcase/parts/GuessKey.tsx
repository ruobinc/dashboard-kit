import { t } from "@/i18n"

import { useShowcase } from "../state"

/** The guess layout's key: what the two lines are, and, once the real line has run, what the bars between them say. */
export function GuessKey() {
  const { guess } = useShowcase()
  if (!guess) return null
  const sign = (className: string) => <span aria-hidden="true" className={`shrink-0 ${className}`} />
  const dots = (
    <span aria-hidden="true" className="flex shrink-0 gap-1">
      <span className="size-1 rounded-full bg-ink" />
      <span className="size-1 rounded-full bg-ink" />
      <span className="size-1 rounded-full bg-ink" />
    </span>
  )
  const items = [
    { name: t.showcaseKit.guessActual, sign: sign("h-1 w-5 rounded-full bg-accent") },
    ...(guess.answer ? [{ name: guess.answer.by === "kit" ? t.showcaseKit.guessPace : t.showcaseKit.guessYours, sign: dots }] : []),
    ...(guess.open
      ? [
          { name: t.showcaseKit.guessBetter, sign: sign("size-3 rounded-sm bg-positive") },
          { name: t.showcaseKit.guessWorse, sign: sign("size-3 rounded-sm bg-negative") },
        ]
      : []),
  ]
  return (
    <ul className="flex flex-wrap justify-end gap-x-4 portrait:justify-start portrait:gap-x-2.5 short:gap-x-3">
      {items.map((i) => (
        <li key={i.name} className="flex h-8 items-center gap-1.5 text-body whitespace-nowrap portrait:text-caption short:h-7 short:text-caption">
          {i.sign}
          {i.name}
        </li>
      ))}
    </ul>
  )
}
