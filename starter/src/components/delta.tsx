import { formatDelta, type DeltaKind } from "@/i18n"
import type { GoodDirection } from "@/lib/sample-data"
import { cn } from "@/lib/utils"

/**
 * A change value with ▲/▼, an explicit sign, and color by meaning:
 * `positive` when the change is good news, `negative` when it is bad news.
 */
export function Delta({
  value,
  goodDirection = "up",
  kind = "relative",
  className,
}: {
  value: number
  goodDirection?: GoodDirection
  kind?: DeltaKind
  className?: string
}) {
  const { text, direction } = formatDelta(value, { kind })
  const tone =
    direction === "flat" ? "neutral" : direction === goodDirection ? "good" : "bad"
  return (
    <span
      className={cn(
        "font-medium whitespace-nowrap tabular-nums",
        tone === "good" && "text-positive",
        tone === "bad" && "text-negative",
        tone === "neutral" && "text-muted-foreground",
        className
      )}
    >
      {text}
    </span>
  )
}
