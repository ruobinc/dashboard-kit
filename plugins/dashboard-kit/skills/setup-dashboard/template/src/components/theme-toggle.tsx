import { MoonIcon, SunIcon } from "lucide-react"

import { useTheme } from "@/lib/theme"
import { Button } from "@/components/ui/button"
import { t } from "@/i18n"

/** Light/dark switch for local development. Hidden inside Tableau, where Tableau sets the theme. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  if (!setTheme) return null
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t.theme.label}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
    </Button>
  )
}
