import { t } from "@/i18n"

import { FloatingPanel } from "../stage/FloatingPanel"
import type { LoadState } from "../state"

/** The panel frame with a loading, empty or error message instead of content. */
export function PanelMessage({ title, status }: { title: string; status: LoadState }) {
  const text = status === "error" ? t.showcase.error : status === "empty" ? t.showcase.empty : t.showcase.loading
  return (
    <FloatingPanel title={title}>
      <p className="text-body text-ink-muted">{text}</p>
    </FloatingPanel>
  )
}
