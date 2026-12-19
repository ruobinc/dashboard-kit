import { CircleAlertIcon, InboxIcon } from "lucide-react"

import { t } from "@/i18n"
import { cn } from "@/lib/utils"

/**
 * The "empty" and "error" states of a section, shown inside its card at the
 * same height as the content would be, so the layout does not jump.
 * Error details stay in the server log; the screen shows a plain message.
 */
export function StateMessage({
  status,
  className,
}: {
  status: "empty" | "error"
  className?: string
}) {
  const error = status === "error"
  const Icon = error ? CircleAlertIcon : InboxIcon
  return (
    <div
      role={error ? "alert" : "status"}
      className={cn(
        "flex flex-col items-center justify-center gap-1 px-4 text-center text-sm text-muted-foreground",
        className,
      )}
    >
      <Icon aria-hidden className={cn("mb-1 size-5", error && "text-destructive")} />
      <p className="font-medium text-foreground">{error ? t.state.error : t.state.empty}</p>
      {error && <p>{t.state.errorHint}</p>}
    </div>
  )
}

/** Wraps loading placeholders so screen readers hear one "Loading…" instead of empty boxes. */
export function LoadingRegion({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        {t.state.loading}
      </span>
      <div aria-hidden className={className}>
        {children}
      </div>
    </div>
  )
}
