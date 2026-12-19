import * as React from "react"

export type Theme = "light" | "dark"

export const IS_TABLEAU = import.meta.env.MODE === "tableau"

export type ThemeContextValue = {
  theme: Theme
  /** Only outside Tableau. Inside Tableau the theme follows the viewer's Tableau setting. */
  setTheme: ((theme: Theme) => void) | null
}

export const ThemeContext = React.createContext<ThemeContextValue>({
  theme: "light",
  setTheme: null,
})

export const useTheme = () => React.useContext(ThemeContext)

export function themeFromUrl(): Theme | null {
  const value = new URLSearchParams(window.location.search).get("theme")
  return value === "light" || value === "dark" ? value : null
}

export const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)")

/**
 * The theme before anything else is known.
 * - Tableau build: light until Tableau reports its theme (hosts without one report light).
 * - Otherwise: ?theme=light|dark in the URL (used by the QA page), else the OS setting.
 */
export function initialTheme(): Theme {
  if (IS_TABLEAU) return "light"
  return themeFromUrl() ?? (darkQuery().matches ? "dark" : "light")
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle("dark", theme === "dark")
  root.style.colorScheme = theme
}
