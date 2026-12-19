import * as React from "react"
import { createRoot } from "react-dom/client"

import { App } from "@/App"
import { ErrorBoundary } from "@/components/error-boundary"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { locale, t } from "@/i18n"
import { mode } from "@/lib/motion"

import "./globals.css"

document.documentElement.lang = locale
document.title = t.app.title
document.documentElement.dataset.mode = mode

// Render first, then connect: the page shows its loading state right away, and
// any failure after this point is shown on screen (never a blank page).
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <TooltipProvider>
          <App />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
)
