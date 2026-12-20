import * as React from "react"
import { createRoot } from "react-dom/client"

import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { locale } from "@/i18n"
import { mode } from "@/lib/motion"

import { m } from "./messages"
import { SamplesPage } from "./samples-page"

import "../globals.css"

// Development-only page (samples.html). It is never part of a build: vite.config.ts
// builds index.html only, and `npm run check:package` fails if a sample file shows up.

document.documentElement.lang = locale
document.documentElement.dataset.mode = mode
document.title = m.title

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <TooltipProvider>
        <SamplesPage />
      </TooltipProvider>
    </ThemeProvider>
  </React.StrictMode>
)
