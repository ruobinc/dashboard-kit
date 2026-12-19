import * as React from "react"
import { createRoot } from "react-dom/client"

import { initialTheme } from "@/lib/theme"
import { locale, t } from "@/i18n"

import { QaPage } from "./qa-page"

import "../globals.css"

// Development-only page (qa.html). It is never part of a build: vite.config.ts
// builds index.html only, and `npm run check:package` fails if a QA file shows up.

document.documentElement.lang = locale
document.title = t.qa.title

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QaPage initialTheme={initialTheme()} initialLocale={locale} />
  </React.StrictMode>
)
