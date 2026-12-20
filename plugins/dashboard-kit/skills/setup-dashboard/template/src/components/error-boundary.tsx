import * as React from "react"

import { StateMessage } from "@/components/data-state"

/** Last line of defense: a rendering bug shows a message instead of a blank page. */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error("[app] render failed:", error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <StateMessage status="error" className="min-h-svh" />
  }
}
