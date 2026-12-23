import { Check, ChevronDown, Monitor, Plus } from "lucide-react"
import * as React from "react"

import { formatDate, formatNumber, locale, t } from "@/i18n"
import { pickText } from "@/i18n/messages/pick"
import { measure } from "@/showcase/format"
import { LACKS } from "@/showcase/layoutFacts"
import { LOOKS, type LookName } from "@/showcase/looks"
import { recipe } from "@/showcase/recipe"
import { LIMITS, type LayoutName } from "@/showcase/recipe.types"

import { snapshot } from "./snapshot"

const text = pickText[locale]
const names = t.showcaseKit.layouts

type Why = { en: string; ja: string } | null
type Card = { layout: LayoutName; why: Why; recommended?: boolean; missed?: boolean }
type Candidates = {
  first: Card[]
  rest: Card[]
  weak: Card[]
  out: { layout: LayoutName; error: string; missed: boolean }[]
  looks: { name: LookName; title: string; tone: "light" | "dark" }[]
  read: {
    columns: { role: "measure" | "ranking" | "series" | "filter" | "date"; column: string }[]
    period: { unit: "day" | "month"; steps: number; from: string; to: string }
    total: number
    rows: number
    goal: boolean
    /** The user asked what made it grow or shrink. */
    drove: boolean
  }
}

const fill = (line: string, values: Record<string, string | number>) => Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), line)

/** The kit's screens are made for this size; a narrower preview is the same screen, smaller. */
const SCREEN = { width: 1280, height: 720 }

/** The layouts stand on a computer screen only: on a narrow window they come last and say so. */
const needsWide = (layout: LayoutName) => LACKS[layout].includes("phone")

/** What the screen will not show, in the user's own names; the kit's table, never written by hand. */
function lacksOf(layout: LayoutName, { goal, drove, columns }: Candidates["read"]): string[] {
  // The sides of the dice are the ratios among them.
  const missing = recipe.kpis.filter((k) => layout !== "dice" || !("divide" in k.formula))
  const kpis = missing.map((k) => t.showcase.kpis[k.id]).join(locale === "ja" ? "、" : ", ")
  const lines = LACKS[layout]
    .filter((l) => (l !== "filter" || recipe.data.filter !== undefined) && (l !== "kpis" || missing.length > 0))
    .map((l) => fill(text.lacks[l], { filter: t.showcase.filterLabel, kpis }))
  if (goal && layout !== "timeline") lines.unshift(text.goalOnly)
  // The jack-in-the-box and the stepping stones answer it for every single item.
  if (drove && layout !== "jackbox" && layout !== "hops") {
    // Only a bridge by the series answers it, and only the layouts that show the views have one.
    const bridge = (layout === "stage" || layout === "deck") && recipe.views.some((v) => v.form === "bridge" && "field" in v.by && v.by.field === recipe.data.series)
    lines.unshift(fill(!bridge ? text.drove : recipe.data.filter ? text.droveEach : text.droveWhole, { series: columns.find((c) => c.role === "series")!.column }))
  }
  return lines
}

function useWidth() {
  const ref = React.useRef<HTMLDivElement>(null)
  const [width, setWidth] = React.useState(0)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Swaps what a frame shows, in place (ShowcaseApp.tsx listens). */
const tell = (frame: HTMLIFrameElement | null, look: LookName, layout: LayoutName) => frame?.contentWindow?.postMessage({ type: "showcase:show", look, layout }, window.location.origin)

/** Pictures of the layouts on the user's data, taken one after another by one frame behind the page. */
function useStills(layouts: readonly LayoutName[], look: LookName) {
  const frame = React.useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = React.useState(false)
  const [stills, setStills] = React.useState<Record<string, string>>({})
  const next = ready ? layouts.find((l) => !stills[`${l}|${look}`]) : undefined
  React.useEffect(() => {
    if (!next) return
    let live = true
    const key = `${next}|${look}`
    tell(frame.current, look, next)
    let tries = 0
    const attempt = () => {
      if (!live || !frame.current) return
      snapshot(frame.current)
        .catch(() => null)
        .then((image) => {
          if (!live) return
          // Without a picture the card keeps its name; it is not tried for ever.
          if (image || ++tries > 8) setStills((s) => ({ ...s, [key]: image ?? "none" }))
          else window.setTimeout(attempt, 400)
        })
    }
    const id = window.setTimeout(attempt, 900)
    return () => {
      live = false
      window.clearTimeout(id)
    }
  }, [next, look])
  const camera = (
    <iframe
      ref={frame}
      src={`/?still=1&locale=${locale}&look=${look}`}
      title=""
      tabIndex={-1}
      aria-hidden="true"
      width={SCREEN.width}
      height={SCREEN.height}
      onLoad={() => window.setTimeout(() => setReady(true), 600)}
      className="pointer-events-none fixed top-0 left-0 -z-10 opacity-0"
    />
  )
  /** The latest picture of a layout, in the wanted look when it is there. */
  const still = (layout: LayoutName) => {
    const image = stills[`${layout}|${look}`] ?? Object.entries(stills).findLast(([k]) => k.startsWith(`${layout}|`))?.[1]
    return image === "none" ? undefined : image
  }
  return { still, camera: React.useMemo(() => camera, []) } // eslint-disable-line react-hooks/exhaustive-deps -- the frame loads once and is told what to show
}

export function Pick() {
  const [found, setFound] = React.useState<Candidates | "loading" | "none">("loading")
  React.useEffect(() => {
    fetch("/pick/candidates.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setFound)
      .catch(() => setFound("none"))
  }, [])
  if (found === "loading") return null
  return (
    <div data-look="swiss-poster" className="min-h-dvh bg-stage font-sans text-body text-ink">
      {found === "none" ? <p className="p-6 text-title">{text.none}</p> : <Page found={found} />}
    </div>
  )
}

function Page({ found }: { found: Candidates }) {
  const [box, width] = useWidth()
  const narrow = width > 0 && width < 640
  const order = (cards: Card[]) => (narrow ? [...cards].sort((a, b) => Number(needsWide(a.layout)) - Number(needsWide(b.layout))) : cards)
  const [all, setAll] = React.useState(false)
  const [picked, setPicked] = React.useState<LayoutName | null>(null)
  const [look, setLook] = React.useState<LookName>(found.looks.find((l) => LOOKS.includes(l.name))?.name ?? recipe.look)
  const [added, setAdded] = React.useState<LayoutName[]>([])
  const [answer, setAnswer] = React.useState<{ to: string; ok: boolean } | null>(null)
  const frame = React.useRef<HTMLIFrameElement>(null)

  const cards = [...order(found.first), ...(all ? order(found.rest) : [])]
  const layout = picked ?? cards[0].layout
  const card = [...found.first, ...found.rest].find((c) => c.layout === layout)!
  const { still, camera } = useStills(cards.map((c) => c.layout), look)
  const others = added.filter((l) => l !== layout)

  // The frame is loaded once; from then on it changes in place, so that a filter or a scene stays.
  const [opened] = React.useState({ layout, look })
  const [loads, setLoads] = React.useState(0)
  React.useEffect(() => {
    tell(frame.current, look, layout)
  }, [look, layout, loads])

  // Phones: the layouts that fit one are shown at the phone's own size.
  const real = narrow && !needsWide(layout)
  const scale = real ? 1 : Math.min(1, width / SCREEN.width)
  const frameWidth = real ? width : Math.max(SCREEN.width, width)
  const frameHeight = real ? 640 : SCREEN.height

  // What the server answered counts for the choice it was sent, not for one made in the meantime.
  const now = [look, layout, ...others].join()
  const saved = answer?.to === now ? answer : null
  const choose = async () => {
    const choice = { layout, look, switcher: others.length ? [layout, ...others] : null }
    const ok = await fetch("/pick/choice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(choice) }).then((r) => r.ok, () => false)
    setAnswer({ to: now, ok })
  }
  const lookTitle = found.looks.find((l) => l.name === look)?.title ?? look

  return (
    <main className="mx-auto flex max-w-[1680px] flex-col gap-4 p-6 max-md:p-3">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading font-semibold">{text.title}</h1>
        <ReadLine read={found.read} />
      </header>

      {/* The large screen stays in sight while the cards scroll beside it (below it on a narrow window). */}
      <div className="flex items-start gap-5 max-lg:flex-col">
      <div ref={box} className="sticky top-4 flex min-w-0 flex-1 flex-col gap-3 max-lg:static max-lg:w-full max-lg:flex-none">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 className="text-heading font-semibold">{names[layout]}</h2>
            <p>{text.layouts[layout].tells}</p>
          </div>
          <LookPicker looks={found.looks} look={look} onLook={setLook} />
        </div>
        {/* The user's own data, live: everything can be touched. */}
        <div className="overflow-hidden rounded-panel border border-panel-border" style={{ height: frameHeight * scale }}>
          <iframe
            ref={frame}
            src={`/?locale=${locale}&look=${opened.look}&layout=${opened.layout}`}
            title={names[layout]}
            onLoad={() => window.setTimeout(() => setLoads((n) => n + 1), 300)}
            width={frameWidth}
            height={frameHeight}
            style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <dl className="flex min-w-0 flex-1 basis-80 flex-col gap-0.5">
            <Fact label={text.touch}>{text.layouts[layout].touch}</Fact>
            {card.why && <Fact label={text.why}>{card.why[locale]}</Fact>}
          </dl>
          <div className="flex flex-col items-end gap-2 max-md:w-full max-md:items-stretch">
            <Lacks lines={lacksOf(layout, found.read)} />
            <button
              type="button"
              onClick={choose}
              className="h-12 cursor-pointer rounded-full bg-accent px-8 text-title font-semibold text-on-accent outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              {text.choose}
            </button>
            {others.length > 0 && <p className="text-caption text-ink-muted">{fill(text.switchNote, { names: [layout, ...others].map((l) => names[l]).join(locale === "ja" ? "｜" : " | ") })}</p>}
          </div>
        </div>
        {saved && (
          <p role="status" className="fixed top-4 left-4 z-10 max-w-3xl max-md:right-4 rounded-panel border-2 border-accent bg-panel p-4 text-title font-semibold shadow-lg shadow-ink/20">
            {saved.ok ? `${fill(text.chosen, { layout: names[layout], look: lookTitle })} ${text.back}` : fill(text.failed, { layout: names[layout], look: lookTitle })}
          </p>
        )}
      </div>

      <div className="flex w-90 shrink-0 flex-col gap-3 max-lg:w-full">
      <ul className="grid grid-cols-2 gap-3 max-lg:grid-cols-3 max-md:grid-cols-2">
        {cards.map((c) => (
          <LayoutCard
            key={c.layout}
            card={c}
            still={still(c.layout)}
            shown={c.layout === layout}
            added={others.includes(c.layout)}
            full={others.length >= LIMITS.switcher[1] - 1}
            narrow={narrow}
            onShow={() => {
              setPicked(c.layout)
              if (narrow) box.current?.scrollIntoView({ block: "start", behavior: "smooth" })
            }}
            onAdd={() => setAdded(others.includes(c.layout) ? others.filter((l) => l !== c.layout) : [...others, c.layout])}
          />
        ))}
      </ul>
      {found.rest.length > 0 && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="flex h-11 cursor-pointer items-center gap-2 self-center rounded-full border border-panel-border bg-panel px-6 font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {all ? text.showFewer : fill(text.showAll, { count: found.rest.length })}
          <ChevronDown aria-hidden="true" className={`size-4 ${all ? "rotate-180" : ""}`} />
        </button>
      )}
      <NotSuited found={found} />
      </div>
      </div>
      {camera}
    </main>
  )
}

/** One line: which column was read as what, and the total, so a wrong one is seen at once. */
function ReadLine({ read }: { read: Candidates["read"] }) {
  const label = { measure: t.showcase.measureTitle, ranking: t.showcase.rankingTitle, series: `${text.seriesColumn}（${t.showcase.seriesTitle}）`, filter: t.showcase.filterLabel, date: text.period }
  const day = (d: string) => (read.period.unit === "month" ? formatDate(`${d}-01`, { year: "numeric", month: "short" }) : formatDate(d))
  return (
    <p className="text-ink-muted">
      {text.read}{" "}
      {read.columns.map((c) => (
        <span key={c.role} className="mr-3 inline-block">
          {locale === "ja" ? label[c.role] : label[c.role].replace("（", " (").replace("）", ")")} = <span className="font-medium text-ink">{c.column}</span>
          {c.role === "date" && ` (${day(read.period.from)} – ${day(read.period.to)})`}
        </span>
      ))}
      <span className="mr-3 inline-block font-medium text-ink">{fill(text.total, { measure: t.showcase.measureTitle, value: measure.full(read.total) })}</span>
      <span className="mr-3 inline-block">{fill(text.rows, { count: formatNumber(read.rows) })}</span>
      <span className="inline-block">{text.readFix}</span>
    </p>
  )
}

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex gap-3">
    <dt className="w-26 shrink-0 text-ink-muted">{label}</dt>
    <dd>{children}</dd>
  </div>
)

function Lacks({ lines }: { lines: string[] }) {
  if (lines.length === 0) return null
  return (
    <p className="flex max-w-xl flex-wrap items-center justify-end gap-1.5 text-caption max-md:justify-start">
      <span className="text-ink-muted">{text.lacksTitle}</span>
      {lines.map((l) => (
        <span key={l} className="rounded-full border border-panel-border bg-panel px-2.5 py-0.5">
          {l}
        </span>
      ))}
    </p>
  )
}

/** Three looks to start with, one of them dark; the others on request. They change the large screen in place. */
function LookPicker({ looks, look, onLook }: { looks: Candidates["looks"]; look: LookName; onLook: (look: LookName) => void }) {
  const [all, setAll] = React.useState(false)
  const dark = looks.find((l) => l.tone === "dark")
  const few = [...looks.filter((l) => l !== dark).slice(0, 2), ...(dark ? [dark] : [])]
  const shown = all ? looks : [...few, ...looks.filter((l) => l.name === look && !few.includes(l))]
  return (
    <div role="group" aria-label={text.look} className="flex flex-wrap items-center gap-2">
      <span className="text-ink-muted">{text.look}</span>
      {shown.map((l) => (
        <button
          key={l.name}
          type="button"
          aria-pressed={l.name === look}
          onClick={() => onLook(l.name)}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-panel-border bg-panel pr-3 pl-1.5 outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-accent aria-pressed:ring-1 aria-pressed:ring-accent"
        >
          <span data-look={l.name} aria-hidden="true" className="flex h-7 items-center gap-0.5 rounded-full border border-panel-border bg-stage px-2">
            <span className="size-2.5 rounded-full bg-series-1" />
            <span className="size-2.5 rounded-full bg-series-2" />
            <span className="size-2.5 rounded-full bg-series-3" />
          </span>
          {l.title}
        </button>
      ))}
      {!all && looks.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="h-10 cursor-pointer rounded-full px-2 text-accent underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent">
          {text.moreLooks}
        </button>
      )}
    </div>
  )
}

function LayoutCard({ card, still, shown, added, full, narrow, onShow, onAdd }: { card: Card; still?: string; shown: boolean; added: boolean; full: boolean; narrow: boolean; onShow: () => void; onAdd: () => void }) {
  const { layout, recommended } = card
  const { tells } = text.layouts[layout]
  return (
    <li className={`flex flex-col overflow-hidden rounded-panel border bg-panel ${shown ? "border-accent ring-1 ring-accent" : "border-panel-border"}`}>
      <button type="button" aria-pressed={shown} onClick={onShow} className="flex flex-1 cursor-pointer flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset">
        <span className="relative block aspect-[8/5] w-full bg-grid">
          {still && <img src={still} alt="" className="size-full" />}
          {recommended && <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-caption font-semibold text-on-accent">{text.recommended}</span>}
        </span>
        <span className="flex flex-col gap-0.5 p-3 pb-1">
          <span className="text-title font-semibold">{names[layout]}</span>
          <span className="text-caption">{tells}</span>
          {narrow && needsWide(layout) && (
            <span className="flex items-center gap-1 text-caption text-ink-muted">
              <Monitor aria-hidden="true" className="size-3.5 shrink-0" />
              {text.wide}
            </span>
          )}
        </span>
      </button>
      {!shown && (
        <button
          type="button"
          aria-pressed={added}
          disabled={full && !added}
          title={full && !added ? text.switchFull : undefined}
          onClick={onAdd}
          className="m-1 flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2 text-left text-caption text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:text-ink-muted"
        >
          {added ? <Check aria-hidden="true" className="size-3.5 shrink-0" /> : <Plus aria-hidden="true" className="size-3.5 shrink-0" />}
          {added ? text.added : text.addSwitch}
        </button>
      )}
    </li>
  )
}

/** The layouts that are not offered, and why: closed, unless one of them is what the user asked for. */
function NotSuited({ found }: { found: Candidates }) {
  const why = (layout: LayoutName, error: string) => {
    if (/below zero/.test(error)) return text.belowZero
    if (/the screen has/.test(error)) return text.numbersOff
    const limits = (LIMITS as Record<string, unknown>)[layout]
    const numbers = typeof limits === "object" && limits !== null ? (limits as Record<string, number>) : {}
    return fill(text.layouts[layout].needs ?? "", numbers)
  }
  const rows = [
    ...found.weak.map((c) => ({ layout: c.layout, why: c.why?.[locale] ?? "", missed: c.missed })),
    ...found.out.map((o) => ({ layout: o.layout, why: why(o.layout, o.error), missed: o.missed })),
  ].sort((a, b) => Number(b.missed) - Number(a.missed))
  if (rows.length === 0) return null
  return (
    <details open={rows.some((r) => r.missed)} className="text-ink-muted">
      <summary className="cursor-pointer">{fill(text.others, { count: rows.length })}</summary>
      <ul className="mt-2 flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.layout}>
            <span className="font-medium text-ink">{names[r.layout]}</span> {r.why}
            {r.missed && <span className="text-ink"> {text.missed}</span>}
          </li>
        ))}
      </ul>
    </details>
  )
}
