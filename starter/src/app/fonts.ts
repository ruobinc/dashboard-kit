import { Geist, Geist_Mono, Noto_Sans_JP } from "next/font/google"
import type { LocaleFont } from "@/i18n/locales"

// next/font downloads these at build time and serves them from this app,
// so viewers never contact Google Fonts.

export const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

// Not preloaded: the browser only fetches it when the variable is applied
// (locale "ja"), and then only the unicode ranges a page actually uses.
const notoSansJp = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  weight: ["400", "500", "600"],
  preload: false,
  display: "swap",
})

export const localeFontVariables: Record<LocaleFont, string> = {
  "noto-sans-jp": notoSansJp.variable,
}
