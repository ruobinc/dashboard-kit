import type * as React from "react"

/** Two layers of the same size: `children` fills the box, `over` lies on top and lets every press through. */
export function Overlay({ children, over }: { children: React.ReactNode; over: React.ReactNode }) {
  return (
    <div className="relative size-full">
      {children}
      <div className="pointer-events-none absolute inset-0">{over}</div>
    </div>
  )
}
