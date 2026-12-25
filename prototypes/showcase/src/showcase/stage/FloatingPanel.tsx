import type * as React from "react"

// The panel frame: padding and border here; background, glass, radius and shadow come
// from the look (.look-panel in globals.css). The only part allowed to blur what is
// behind it, and only its own background. It fills its Stage slot. `action` is a small
// control at the end of the title row (the series panel's amount/share switch, the
// ranking panel's search); `heading` replaces the title text while a part needs the row.

export function FloatingPanel({
  title,
  action,
  heading,
  children,
}: {
  title: string
  action?: React.ReactNode
  heading?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section
      aria-label={title}
      className="look-panel flex size-full flex-col gap-3 overflow-hidden border border-panel-border p-4 low:gap-2 low:overflow-y-auto low:p-3"
    >
      <div className="flex h-7 shrink-0 items-center gap-2">
        {heading ?? <h2 className="look-heading min-w-0 flex-1 truncate text-title font-semibold">{title}</h2>}
        {action}
      </div>
      {children}
    </section>
  )
}
