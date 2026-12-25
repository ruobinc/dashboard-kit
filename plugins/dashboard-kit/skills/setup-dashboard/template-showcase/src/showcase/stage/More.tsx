import { Info } from "lucide-react"
import * as React from "react"

import { t } from "@/i18n"

/** What the one line under a headline leaves out. A small mark beside it opens it: under the mouse, with a press or with the keyboard. The line itself is `relative`: the panel hangs below its start, where it fits a phone too. */
export function More({ lines }: { lines: readonly string[] }) {
  const [open, setOpen] = React.useState(false)
  const id = React.useId()
  return (
    <span className="ml-1 inline-block align-middle" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button
        type="button"
        aria-label={t.showcaseKit.more}
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          // The mouse has opened it by coming here; a finger and the keyboard open and close it.
          if (!(e.nativeEvent instanceof PointerEvent) || e.nativeEvent.pointerType !== "mouse") setOpen((o) => !o)
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !open) return
          e.stopPropagation()
          setOpen(false)
        }}
        className="flex size-6 cursor-pointer items-center justify-center rounded-full text-ink-muted outline-none transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Info className="size-4" aria-hidden="true" />
      </button>
      <span id={id} hidden={!open} className="look-panel absolute top-full left-0 z-10 w-80 max-w-full border border-panel-border p-3 text-body text-ink md:right-auto md:left-0">
        {lines.map((line) => (
          <span key={line} className="block not-first:mt-1.5">
            {line}
          </span>
        ))}
      </span>
    </span>
  )
}
