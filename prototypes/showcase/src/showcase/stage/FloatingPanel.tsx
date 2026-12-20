import type * as React from "react"

// The panel frame: radius, padding, border and glass. The only part allowed to use
// backdrop-blur, and only on its own background. It fills its Stage slot.

export function FloatingPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className="flex size-full flex-col gap-3 overflow-hidden rounded-panel border border-panel-border bg-panel/88 p-4 shadow-sm shadow-ink/5 backdrop-blur-md"
    >
      <h2 className="text-title font-semibold">{title}</h2>
      {children}
    </section>
  )
}
