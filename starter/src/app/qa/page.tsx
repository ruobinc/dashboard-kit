import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ThemeToggle } from "@/components/theme-toggle"
import { t } from "@/i18n"
import { QaFrames } from "./qa-frames"

export const metadata: Metadata = {
  title: t.qa.title,
  robots: { index: false },
}

/** Development-only preview of the dashboard at three widths. */
export default function QaPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <div className="flex min-h-svh flex-col gap-6 bg-background p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold">{t.qa.title}</h1>
          <p className="text-sm text-muted-foreground">{t.qa.description}</p>
        </div>
        <ThemeToggle />
      </header>
      <QaFrames />
    </div>
  )
}
