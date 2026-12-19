import * as React from "react"

import { connectTableau } from "@/lib/tableau-host"
import {
  applyTheme,
  darkQuery,
  initialTheme,
  IS_TABLEAU,
  type Theme,
  ThemeContext,
  themeFromUrl,
} from "@/lib/theme"

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = React.useState<Theme>(initialTheme)

  React.useLayoutEffect(() => applyTheme(theme), [theme])

  React.useEffect(() => {
    if (IS_TABLEAU) {
      // Tableau has no theme-change event: the theme is read once, when the app opens.
      connectTableau()
        .then((extensions) => setTheme(extensions.environment.theme === "dark" ? "dark" : "light"))
        // The data loader reports connection failures on screen.
        .catch(() => {})
      return
    }
    if (themeFromUrl()) return
    const query = darkQuery()
    const onChange = () => setTheme(query.matches ? "dark" : "light")
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  const value = React.useMemo(() => ({ theme, setTheme: IS_TABLEAU ? null : setTheme }), [theme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
