import * as React from "react"

import { dashboardConfig } from "@/dashboard.config"

export type Mode = "standard" | "demo"

/**
 * Dev only: ?mode=demo|standard in the URL overrides the configured mode, so
 * the QA and samples pages can show both. Builds always use dashboard.config.ts.
 */
function modeFromUrl(): Mode | null {
  if (!import.meta.env?.DEV || typeof window === "undefined") return null
  const value = new URLSearchParams(window.location.search).get("mode")
  return value === "demo" || value === "standard" ? value : null
}

/** The active mode. main.tsx copies it to <html data-mode>, which the CSS reads. */
export const mode: Mode = modeFromUrl() ?? dashboardConfig.mode

/** Dev only: ?still=1 stands still as if the viewer had asked for reduced motion; the pick page takes its pictures so. */
const still = Boolean(import.meta.env?.DEV) && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("still")

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)"

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(REDUCE_QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

/** True when the viewer asked the OS to reduce motion. Stops all motion, in both modes. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribe,
    () => still || window.matchMedia(REDUCE_QUERY).matches,
    () => false
  )
}

/**
 * What motion is allowed right now (DESIGN.md: Motion & Micro-interaction).
 * - feedback: small responses to the viewer's own actions (hover, focus,
 *   tooltip), at most 200ms. Allowed in both modes.
 * - demo: demo mode is on. Allows the entrance showpiece (count-up, line
 *   drawing or staggered reveal: one per screen, chosen by the screen) and
 *   dimming the series the pointer is not on.
 * Both are false when the viewer prefers reduced motion.
 */
export function useMotion() {
  const reduced = useReducedMotion()
  return { feedback: !reduced, demo: mode === "demo" && !reduced }
}

/** Duration of hover, focus and tooltip responses (DESIGN.md: hover token). */
export const FEEDBACK_MS = 150
