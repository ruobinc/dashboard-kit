import { CircleAlertIcon, InboxIcon } from "lucide-react"

import { t } from "@/i18n"
import { cn } from "@/lib/utils"

/**
 * The "empty" and "error" states of a section, shown inside its card at the
 * same height as the content would be, so the layout does not jump.
 * Error details go to the browser console; the screen shows a plain message.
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

/** One line for a section that failed while keeping its layout (the KPI row). */
export function InlineError() {
  return (
    <p role="alert" className="flex items-start gap-2 text-sm text-muted-foreground">
      <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      <span>
        <span className="font-medium text-foreground">{t.state.error}</span> {t.state.errorHint}
      </span>
    </p>
  )
}

/** The one message at the top of the page when the data source itself failed. */
export function PageError() {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground md:px-6"
    >
      <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="flex flex-col gap-0.5">
        <p className="font-medium">{t.state.sourceError}</p>
        <p className="text-muted-foreground">{t.state.errorHint}</p>
      </div>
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
