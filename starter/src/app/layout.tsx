import type { Metadata } from "next"
import { ThemeProvider } from "@/components/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { locale, locales, t } from "@/i18n"
import { cn } from "@/lib/utils"
import { geistMono, geistSans, localeFontVariables } from "./fonts"
import "./globals.css"

export const metadata: Metadata = {
  title: t.app.title,
  description: t.app.description,
}

const localeFont = locales[locale].font

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={cn(
        geistSans.variable,
        geistMono.variable,
        localeFont && localeFontVariables[localeFont],
        "h-full antialiased"
      )}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <TooltipProvider>{children}</TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
