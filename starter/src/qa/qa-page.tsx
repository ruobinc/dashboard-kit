import * as React from "react"

import { applyTheme, type Theme } from "@/lib/theme"
import { Button } from "@/components/ui/button"
import { locales, t, type LocaleCode } from "@/i18n"

const STATES = ["normal", "loading", "empty", "error", "kpi-error", "source-error"] as const
type QaState = (typeof STATES)[number]

/** The dashboard URL for one combination of settings (see source-sample.ts for ?state). */
function targetUrl(theme: Theme, locale: LocaleCode, state: QaState) {
  const params = new URLSearchParams({ theme, locale })
  if (state !== "normal") params.set("state", state)
  return `./index.html?${params}`
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  format = (v) => v,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  format?: (value: T) => string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-sm text-muted-foreground">{label}</span>
      {options.map((option) => (
        <Button
          key={option}
          size="sm"
          variant={option === value ? "secondary" : "ghost"}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {format(option)}
        </Button>
      ))}
    </div>
  )
}

function Frame({
  src,
  label,
  width,
  height,
  scale = 1,
}: {
  src: string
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
          src={src}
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
function UltraWideFrame({ src }: { src: string }) {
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
      <Frame src={src} label={t.qa.ultraWide} width={3440} height={1440} scale={scale} />
    </div>
  )
}

export function QaPage({
  initialTheme,
  initialLocale,
}: {
  initialTheme: Theme
  initialLocale: LocaleCode
}) {
  const [theme, setTheme] = React.useState(initialTheme)
  const [locale, setLocale] = React.useState(initialLocale)
  const [state, setState] = React.useState<QaState>("normal")
  React.useLayoutEffect(() => applyTheme(theme), [theme])

  const src = targetUrl(theme, locale, state)
  const localeCodes = Object.keys(locales) as LocaleCode[]

  return (
    <div className="flex min-h-svh flex-col gap-6 bg-background p-6">
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold">{t.qa.title}</h1>
          <p className="text-sm text-muted-foreground">{t.qa.description}</p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Segmented
            label={t.theme.label}
            options={["light", "dark"] as const}
            value={theme}
            onChange={setTheme}
            format={(v) => t.theme[v]}
          />
          <Segmented
            label={t.qa.language}
            options={localeCodes}
            value={locale}
            onChange={setLocale}
            format={(v) => locales[v].label}
          />
          <Segmented
            label={t.qa.state}
            options={STATES}
            value={state}
            onChange={setState}
            format={(v) => (v === "normal" ? t.qa.stateNormal : v)}
          />
        </div>
      </header>
      <div className="flex flex-col gap-8">
        <div className="flex gap-6 overflow-x-auto pb-2">
          <Frame src={src} label={t.qa.phone} width={375} height={812} />
          <Frame src={src} label={t.qa.laptop} width={1440} height={900} />
        </div>
        <UltraWideFrame src={src} />
      </div>
    </div>
  )
}
