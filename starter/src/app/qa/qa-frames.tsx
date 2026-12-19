"use client"

import * as React from "react"

import { t } from "@/i18n"

const TARGET = "/dashboard"

function Frame({
  label,
  width,
  height,
  scale = 1,
}: {
  label: string
  width: number
  height: number
  scale?: number
}) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm text-muted-foreground tabular-nums">{label}</figcaption>
      <div
        className="overflow-hidden rounded-lg border bg-background"
        style={{ width: width * scale, height: height * scale }}
      >
        <iframe
          src={TARGET}
          title={label}
          width={width}
          height={height}
          className="origin-top-left border-0"
          style={{ transform: scale === 1 ? undefined : `scale(${scale})` }}
        />
      </div>
    </figure>
  )
}

/** Scales the 3440px frame down to the width of its container. */
function UltraWideFrame() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [scale, setScale] = React.useState(0.25)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / 3440))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} className="w-full">
      <Frame label={t.qa.ultraWide} width={3440} height={1440} scale={scale} />
    </div>
  )
}

export function QaFrames() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex gap-6 overflow-x-auto pb-2">
        <Frame label={t.qa.phone} width={375} height={812} />
        <Frame label={t.qa.laptop} width={1440} height={900} />
      </div>
      <UltraWideFrame />
    </div>
  )
}
