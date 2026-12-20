import type * as React from "react"

// The panel frame: padding and border here; background, glass, radius and shadow come
// from the look (.look-panel in globals.css). The only part allowed to blur what is
// behind it, and only its own background. It fills its Stage slot.

export function FloatingPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className="look-panel flex size-full flex-col gap-3 overflow-hidden border border-panel-border p-4"
    >
      <h2 className="look-heading text-title font-semibold">{title}</h2>
      {children}
    </section>
  )
}
