import { createRoot } from "react-dom/client"

import { locale } from "@/i18n"
import { pickText } from "@/i18n/messages/pick"

import "@/globals.css"
import { Pick } from "./Pick"

// The page the user picks on (dev server only; no build has it). `npm run pick` writes the candidates, this
// page shows them on the user's own data, and the dev server keeps the choice (vite.config.ts).

document.documentElement.lang = locale
document.title = pickText[locale].title
createRoot(document.getElementById("root")!).render(<Pick />)
