import type * as React from "react"

/**
 * What a canvas holds, as a list of buttons for the keyboard and a screen reader. The list is out of sight; the one that
 * has the keyboard's focus shows above the bottom bar, with its name and its values (`.key-list` in globals.css). The same
 * for every canvas layout, so whoever uses the keyboard always finds their place at the same spot.
 */
export function KeyList({ children }: { children: React.ReactNode }) {
  return <ul className="key-list">{children}</ul>
}
