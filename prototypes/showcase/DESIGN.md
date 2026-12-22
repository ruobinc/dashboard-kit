---
version: alpha
name: Dashboard Kit
description: A calm, near-monochrome design system for internal and customer-facing data dashboards. Ink on white, a 4px grid, Geist with Japanese fallbacks, tabular numerals, one blue accent, and four color-blind-safe data colors from the Okabe-Ito palette plus gray for everything else.

colors:
  light:
    background: "#ffffff"
    foreground: "#171717"
    card: "#ffffff"
    card-foreground: "#171717"
    popover: "#ffffff"
    popover-foreground: "#171717"
    primary: "#171717"
    primary-foreground: "#ffffff"
    secondary: "#f5f5f5"
    secondary-foreground: "#171717"
    muted: "#f5f5f5"
    muted-foreground: "#666666"
    accent: "#f5f5f5"
    accent-foreground: "#171717"
    destructive: "#c50000"
    border: "#ebebeb"
    input: "#ebebeb"
    ring: "#8f8f8f"
    positive: "#0072b2"
    negative: "#a65e00"
    chart-1: "#0072b2"
    chart-2: "#d55e00"
    chart-3: "#009e73"
    chart-4: "#cc79a7"
    chart-5: "#8f8f8f"
    chart-muted: "#8f8f8f"
    sidebar: "#fafafa"
    sidebar-foreground: "#171717"
    sidebar-primary: "#171717"
    sidebar-primary-foreground: "#ffffff"
    sidebar-accent: "#ebebeb"
    sidebar-accent-foreground: "#171717"
    sidebar-border: "#ebebeb"
    sidebar-ring: "#8f8f8f"
  dark:
    background: "#0a0a0a"
    foreground: "#ededed"
    card: "#111111"
    card-foreground: "#ededed"
    popover: "#111111"
    popover-foreground: "#ededed"
    primary: "#ededed"
    primary-foreground: "#0a0a0a"
    secondary: "#1f1f1f"
    secondary-foreground: "#ededed"
    muted: "#1f1f1f"
    muted-foreground: "#a1a1a1"
    accent: "#1f1f1f"
    accent-foreground: "#ededed"
    destructive: "#ff6166"
    border: "#2e2e2e"
    input: "#2e2e2e"
    ring: "#737373"
    positive: "#56b4e9"
    negative: "#e69f00"
    chart-1: "#56b4e9"
    chart-2: "#d55e00"
    chart-3: "#009e73"
    chart-4: "#cc79a7"
    chart-5: "#737373"
    chart-muted: "#737373"
    sidebar: "#000000"
    sidebar-foreground: "#ededed"
    sidebar-primary: "#ededed"
    sidebar-primary-foreground: "#0a0a0a"
    sidebar-accent: "#1f1f1f"
    sidebar-accent-foreground: "#ededed"
    sidebar-border: "#2e2e2e"
    sidebar-ring: "#737373"

typography:
  headline-lg:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.48px
  headline-md:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.27px
  headline-sm:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
  kpi-value:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 30px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.6px
    fontFeature: '"tnum" 1'
  body-md:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-md-strong:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  numeric-md:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    fontFeature: '"tnum" 1'
  label-sm:
    fontFamily: Geist, -apple-system, BlinkMacSystemFont, Segoe UI, Hiragino Sans, Hiragino Kaku Gothic ProN, Meiryo, Yu Gothic UI, system-ui, sans-serif
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  code:
    fontFamily: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px

rounded:
  none: 0px
  sm: 0.3rem
  md: 0.4rem
  lg: 0.5rem
  xl: 0.7rem
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  page-gap: 24px
  page-gap-mobile: 16px
  card-padding: 24px
  card-padding-mobile: 16px
  nav-item-gap: 4px

motion:
  hover:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
  count-up:
    duration: 700ms
    delay: 0ms
    timingFunction: cubic-bezier(0.33, 1, 0.68, 1)
  line-draw:
    duration: 900ms
    delay: 0ms
    timingFunction: ease-out
  reveal:
    duration: 280ms
    delay: 40ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)

components:
  page:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.body-md}"
  page-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.foreground}"
  card:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  card-mobile:
    padding: "{spacing.card-padding-mobile}"
  card-dark:
    backgroundColor: "{colors.dark.card}"
    textColor: "{colors.dark.card-foreground}"
  popover:
    backgroundColor: "{colors.light.popover}"
    textColor: "{colors.light.popover-foreground}"
    rounded: "{rounded.lg}"
  popover-dark:
    backgroundColor: "{colors.dark.popover}"
    textColor: "{colors.dark.popover-foreground}"
  text-secondary:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.muted-foreground}"
    typography: "{typography.label-sm}"
  text-secondary-dark:
    backgroundColor: "{colors.dark.card}"
    textColor: "{colors.dark.muted-foreground}"
  text-secondary-on-muted:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.muted-foreground}"
  text-secondary-on-muted-dark:
    backgroundColor: "{colors.dark.muted}"
    textColor: "{colors.dark.muted-foreground}"
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.primary-foreground}"
    typography: "{typography.body-md-strong}"
    rounded: "{rounded.md}"
    height: 36px
  button-primary-dark:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.primary-foreground}"
  button-secondary:
    backgroundColor: "{colors.light.secondary}"
    textColor: "{colors.light.secondary-foreground}"
    rounded: "{rounded.md}"
    height: 36px
  button-secondary-dark:
    backgroundColor: "{colors.dark.secondary}"
    textColor: "{colors.dark.secondary-foreground}"
  menu-item-active:
    backgroundColor: "{colors.light.accent}"
    textColor: "{colors.light.accent-foreground}"
  menu-item-active-dark:
    backgroundColor: "{colors.dark.accent}"
    textColor: "{colors.dark.accent-foreground}"
  error-text:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.destructive}"
  error-text-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.destructive}"
  kpi-value:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    typography: "{typography.kpi-value}"
  kpi-delta-positive:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.positive}"
    typography: "{typography.body-md-strong}"
  kpi-delta-positive-dark:
    backgroundColor: "{colors.dark.card}"
    textColor: "{colors.dark.positive}"
  kpi-delta-negative:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.negative}"
    typography: "{typography.body-md-strong}"
  kpi-delta-negative-dark:
    backgroundColor: "{colors.dark.card}"
    textColor: "{colors.dark.negative}"
  table-cell-numeric:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.card-foreground}"
    typography: "{typography.numeric-md}"
    height: 40px
  table-header:
    backgroundColor: "{colors.light.card}"
    textColor: "{colors.light.muted-foreground}"
    typography: "{typography.body-md-strong}"
  hairline:
    backgroundColor: "{colors.light.border}"
  hairline-dark:
    backgroundColor: "{colors.dark.border}"
  input-outline:
    backgroundColor: "{colors.light.input}"
  input-outline-dark:
    backgroundColor: "{colors.dark.input}"
  focus-ring:
    backgroundColor: "{colors.light.ring}"
  focus-ring-dark:
    backgroundColor: "{colors.dark.ring}"
  sidebar:
    backgroundColor: "{colors.light.sidebar}"
    textColor: "{colors.light.sidebar-foreground}"
  sidebar-dark:
    backgroundColor: "{colors.dark.sidebar}"
    textColor: "{colors.dark.sidebar-foreground}"
  sidebar-item-primary:
    backgroundColor: "{colors.light.sidebar-primary}"
    textColor: "{colors.light.sidebar-primary-foreground}"
  sidebar-item-primary-dark:
    backgroundColor: "{colors.dark.sidebar-primary}"
    textColor: "{colors.dark.sidebar-primary-foreground}"
  sidebar-item-active:
    backgroundColor: "{colors.light.sidebar-accent}"
    textColor: "{colors.light.sidebar-accent-foreground}"
    rounded: "{rounded.md}"
    height: 36px
  sidebar-item-mobile:
    height: 44px
    padding: "{spacing.sm}"
  sidebar-item-spacing:
    padding: "{spacing.nav-item-gap}"
  sidebar-item-active-dark:
    backgroundColor: "{colors.dark.sidebar-accent}"
    textColor: "{colors.dark.sidebar-accent-foreground}"
  sidebar-hairline:
    backgroundColor: "{colors.light.sidebar-border}"
  sidebar-hairline-dark:
    backgroundColor: "{colors.dark.sidebar-border}"
  sidebar-focus-ring:
    backgroundColor: "{colors.light.sidebar-ring}"
  sidebar-focus-ring-dark:
    backgroundColor: "{colors.dark.sidebar-ring}"
  chart-series-1:
    backgroundColor: "{colors.light.chart-1}"
  chart-series-1-dark:
    backgroundColor: "{colors.dark.chart-1}"
  chart-series-2:
    backgroundColor: "{colors.light.chart-2}"
  chart-series-2-dark:
    backgroundColor: "{colors.dark.chart-2}"
  chart-series-3:
    backgroundColor: "{colors.light.chart-3}"
  chart-series-3-dark:
    backgroundColor: "{colors.dark.chart-3}"
  chart-series-4:
    backgroundColor: "{colors.light.chart-4}"
  chart-series-4-dark:
    backgroundColor: "{colors.dark.chart-4}"
  chart-series-5:
    backgroundColor: "{colors.light.chart-5}"
  chart-series-5-dark:
    backgroundColor: "{colors.dark.chart-5}"
  chart-series-muted:
    backgroundColor: "{colors.light.chart-muted}"
  chart-series-muted-dark:
    backgroundColor: "{colors.dark.chart-muted}"
  code-block:
    backgroundColor: "{colors.light.muted}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm}"
---

# Dashboard Kit design system

> **Ownership.** People own this file. AI agents read it and follow it, but never edit it. If a request conflicts with this file, follow this file and tell the person.
>
> **Where values live in code.** Every color value exists exactly once in code: as a CSS variable in `src/globals.css` (`:root` for light, `.dark` for dark). Token names here match those variable names (`colors.light.background` → `--background`). Components use the variables through Tailwind classes (`bg-background`, `text-positive`, `var(--chart-1)`), never raw values.

## Overview

A quiet, engineered surface for reading numbers. Ink-near-black text on white, a single gray scale for structure, and color used only where it carries meaning: one blue accent, a blue/orange pair for good and bad change, and color-blind-safe series colors in charts. Density is moderate; whitespace separates groups, hairlines separate rows.

The system runs in two modes that share every token:

- **Standard mode** (internal use): nothing moves on its own. Only small, quick responses to the viewer's own actions (hover, focus, tooltips).
- **Demo mode** (customer-facing): the same layout plus one showpiece per screen, such as KPIs counting up (see Motion & Micro-interaction).

Both modes ship light and dark themes, and English or Japanese display text.

## Colors

All tokens come in a `light` and a `dark` group with identical names. The names follow the shadcn/ui CSS variables, plus three additions: `positive`, `negative` and `chart-muted`.

### Structure (neutrals)

- **background / foreground**: page surface and default text. Light `#ffffff` / `#171717` (17.9:1). Dark `#0a0a0a` / `#ededed` (16.9:1).
- **card, popover**: same as the background in light; one step up (`#111111`) in dark so surfaces stay distinct.
- **muted-foreground**: secondary text such as labels, captions and table headers. Light `#666666` (5.7:1 on white). Dark `#a1a1a1` (7.3:1 on `#111111`).
- **border, input**: 1px hairlines. **ring**: focus outline, at least 3:1 against the surface.
- **primary**: ink. Used for the one primary action on a screen, never as decoration.
- **sidebar-***: the navigation rail. One step off the page background.

### Change (positive / negative)

`positive` means *good* change and `negative` means *bad* change. They are blue and orange so they stay distinguishable with red-green color blindness.

| Token | Light | Contrast on card | Dark | Contrast on card |
|---|---|---|---|---|
| positive | `#0072b2` (Okabe-Ito blue) | 5.19:1 | `#56b4e9` (Okabe-Ito sky blue) | 8.18:1 |
| negative | `#a65e00` (darkened Okabe-Ito orange) | 4.97:1 | `#e69f00` (Okabe-Ito orange) | 8.38:1 |

Okabe-Ito orange `#e69f00` reaches only 2.25:1 on white, so light mode uses a darker orange of the same family for text.

### Data (charts)

Charts use **four colors at most**. `chart-1` to `chart-4` come from the Okabe-Ito palette, and in light mode only colors with at least 3:1 against the card are used (sky blue, orange and yellow fail on white). `chart-5` is the same gray as `chart-muted` and is reserved for **Other**.

| Token | Light | Contrast on card | Dark | Contrast on card |
|---|---|---|---|---|
| chart-1 (the accent) | `#0072b2` blue | 5.19:1 | `#56b4e9` sky blue | 8.18:1 |
| chart-2 | `#d55e00` vermillion | 3.87:1 | `#d55e00` vermillion | 4.88:1 |
| chart-3 | `#009e73` bluish green | 3.42:1 | `#009e73` bluish green | 5.52:1 |
| chart-4 | `#cc79a7` reddish purple | 3.06:1 | `#cc79a7` reddish purple | 6.17:1 |
| chart-5 (Other) | `#8f8f8f` gray | 3.23:1 | `#737373` gray | 3.98:1 |
| chart-muted | `#8f8f8f` gray | 3.23:1 | `#737373` gray | 3.98:1 |

## Typography

One family for everything: **Geist** for Latin text, and the viewer's own gothic (sans-serif) faces for Japanese. The full stack is `"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", "Hiragino Kaku Gothic ProN", Meiryo, "Yu Gothic UI", system-ui, sans-serif`.

- **Bundled**: only Geist, Latin subset, variable weight (one ~29KB woff2 file, OFL-1.1). No Japanese web font is bundled: the app must stay small enough for a Tableau Data App package.
- **Japanese**: drawn with the device's gothic faces, in this order: Hiragino Sans, Hiragino Kaku Gothic ProN (macOS, iOS), Meiryo, Yu Gothic UI (Windows, Meiryo first), then `sans-serif`.
- **If Geist does not load**, Latin text falls back to the system UI faces (-apple-system, Segoe UI, system-ui), never to a serif.
- **Never Mincho, and serif only in one place**: every stack ends in `sans-serif`. The one exception is the showcase look Editorial Paper, whose Latin headings use **Geist Serif** (`--heading-font`, falling back to this sans stack, so Japanese headings stay gothic). No other rule may name a serif or Mincho face.
- Code, if any, uses the system monospace stack. No mono web font is bundled.
- Screenshots for checks are taken where a Japanese gothic face (for example Noto Sans CJK) is installed on the machine. That font is for the check environment only and is never added to the app.

- **Weights**: 400 for body text, 500 and 600 for emphasis and headings. Never use more than these three.
- **Numerals**: every number that can be compared (KPIs, table cells, axis ticks, tooltips, deltas) uses tabular numerals (`tabular-nums`).
- **Tracking**: in English, headlines and KPI values get slightly negative tracking. **In Japanese (`:lang(ja)`), letter spacing is always `normal`** and body line height is about 1.7.
- **Case**: use sentence case. Never use all-caps headings.

## Layout

- 4px base grid. Spacing tokens run from `xxs` (4px) to `2xl` (48px).
- **Page**: navigation rail plus content. One spacing value, `page-gap`, is used for the page padding and for the gaps between cards, **the same horizontally and vertically**: 24px from 768px up, 16px (`page-gap-mobile`) below.
- **Cards**: inner padding is `card-padding` (24px; 16px below 768px). Everything inside a card starts at that edge: the title, the first table column, and the y-axis labels of a chart. Nothing sticks out to the left of the title.
- **Navigation items**: 36px high on desktop and 44px high in the mobile menu, with 4px (`nav-item-gap`) between items.
- **Reading order**: KPIs first (one row, 1 to 4 columns), then the main chart, then the detail table.
- **Breakpoints**: check every screen at 375px (phone), 1440px (laptop) and 3440px (ultra-wide).
- **Max width**: page content is at most 1800px wide and centered, so charts keep a readable aspect ratio and table columns stay close together on ultra-wide screens. KPI rows stay at most 4 across.
- Touch targets are at least 40px high on mobile.

## Elevation & Depth

Flat. Surfaces are separated by a 1px `border` hairline and, in dark mode, by one step of surface lightness. A single subtle shadow (`shadow-xs`) is allowed on cards. Never use heavy drop shadows, glows or glassmorphism.

## Shapes

Corner radius comes from one base, `--radius: 0.5rem` (8px). `sm` is 0.3rem, `md` 0.4rem (buttons, inputs), `lg` 0.5rem (cards, popovers) and `xl` 0.7rem. Pills (`full`) are for badges only.

## Motion & Micro-interaction

Motion is set by `mode` in `dashboard.config.ts` (`"standard"` or `"demo"`), copied to `<html data-mode>`. Components ask `useMotion()` (`src/lib/motion.ts`) what is allowed; CSS effects are scoped to `[data-mode="demo"]`.

- **Standard mode: feedback only, no entrance effects.** Small responses to the viewer's own actions are allowed: hover, focus, pressed states and tooltips, at most 200ms (`hover`, 150ms). Nothing animates when it appears: charts draw at once (`isAnimationActive={false}` on every Recharts line, bar, area and tooltip), numbers show their final value, and loading placeholders don't shimmer.
- **Demo mode adds these effects:**
  1. **Count-up** (`count-up`): a KPI value counts from 0 to its value once, when first shown. Later changes (a filter) show the new value at once.
  2. **Line drawing** (`line-draw`): a line draws from left to right once (Recharts `isAnimationActive` on that `<Line>`, in demo mode only).
  3. **Staggered reveal** (`reveal`): cards fade in and rise 8px, each 40ms after the previous one (`.demo-reveal` with `--reveal-index`).
  4. **Dim the others**: hovering a legend item fades the other series to about 25% opacity (`hover` timing).
- **One showpiece per screen.** Pick one of 1 to 3 for each screen; the sample screen uses the KPI count-up. Dimming answers the viewer's pointer, so it may go with the showpiece.
- Animate only `opacity` and `transform` (the count-up changes text; line drawing is Recharts' own stroke animation). Never loop, and never animate for decoration.
- **`prefers-reduced-motion: reduce` stops all of it, in both modes**, feedback included: `useMotion()` returns false for everything, and `globals.css` cuts every CSS animation and transition to an instant.
- In demo mode, use only components that are built on Base UI.
- **The showcase screen has its own motion** (kit code in `src/showcase/`, not chosen per data set), outside the two modes: views morph in the chosen look's time (0.6–0.9 s) with marks starting left to right; data updates (a filter, a series turned off) glide in 280 ms; KPI figures roll to each new value in 280 ms; selecting a series or a thing dims everything else to about 22%. The Particles layout has two longer moves: a scene change takes the look's time plus 0.2 s, because the dots start over a longer stagger and curve on their way, and the dots fly in once when the screen opens (1.5 s). The Face-off layout: when an opponent changes, the bars glide and the winner pushes the center line, which settles back in the middle (the look's time plus 0.1 s); when the breakdown changes, the bars close into the spine (0.2 s) and new ones open (0.42 s); they open once with the screen (1.1 s). Its left half is filled with the look's accent (a dark look: 24% of it over the stage). Both layouts use one more type step, `hero` (32–72 px with the screen's height). The Scene deck: between views of different things the marks first join into one band per series (0.48 s), then leave it in the look's time; marks without a series sink into the floor and rise from it; the first view rises once from below (1.1 s). It uses one type step of its own, `display` (48–208 px, by the smaller of the screen's height and width), for one figure per scene. The Mosaic: between scenes the columns level out to the overall mix (0.42 s), are cut anew unseen and part again in the look's time; they rise once when the screen opens (1.1 s); widening a column takes 280 ms. The Split map: when the level changes, every thing flies from its group's circle to its own (or back) on a slight curve, in the look's time plus 0.25 s; circles shrink before they part and grow after they join; they grow in place once when the screen opens (1.1 s). The Drop layout: its marks obey weight, not the look's time: balls fall into their bins, push one another and lie still after about four seconds; when the scene changes they fly up and fall into the new bins; a held ball follows the finger, and one thrown out of its bin flies home. The Magnets layout: the things glide to the magnets, past one another, and lie still after about a second; a dragged magnet is followed at once. The Guess layout: the line glides from scene to scene in the look's time (same days, same marks); the drawn line follows the finger; the real line then runs over it in 1.9 s and the gaps grow as it passes. The Zipper, Hand of cards, Strings, Balloons, Droplets, Knock-out, Balance and Water layouts obey their own physics, not the look's time: what is held follows the finger, what is let go springs, rings, rises, falls, tips or runs together and lies still within about four seconds; each does this once by itself when it opens. At rest nothing moves. Reduced motion still shows every end state at once.

## Voice & Content Strategy

Short, neutral and factual. Labels are nouns ("Revenue", "売上"). Every number names its unit and its period ("vs previous 30 days", "前の30日比"). Display text comes from the locale message files, never from inline strings. Numbers and dates are formatted with `Intl.NumberFormat` / `Intl.DateTimeFormat` for the active locale.

The **currency is a data setting, not a language setting**: it comes from `dashboard.config.ts` (or the data), so a Japanese screen can show US dollars. Compact units follow the language only when they suit the currency. English may shorten any currency (`$60K`). Japanese shortens with 万/億 only for yen (`¥6万`). Other currencies use K/M even in Japanese (`$60K`), never mixed like `$6万`.

## Components

Built on shadcn/ui (Base UI), shadcn/ui charts (Recharts) and TanStack Table. The component tokens above record the color pairs each component uses, so contrast can be checked.

- **KPI card**: label (`text-secondary`), value (`kpi-value`), delta (`kpi-delta-positive` / `kpi-delta-negative`), and comparison period.
- **Line chart**: the series that matters is drawn in `chart-1`. Comparison series are drawn in `chart-muted`, dashed. Every line is at least 2px. Use horizontal gridlines only, in `border`. Date ticks are evenly spaced at a fixed interval (for example every 7 days) that is the same in every language. Y-axis labels get **their own column, outside the plot**: the column is as wide as the longest label plus 8px. Labels are left-aligned at the card padding edge and vertically centered on their gridline, and the lines and gridlines start to the right of the column, so no line ever passes under a label. No halo or background behind labels: it would hide data. Use about 5 y-axis ticks on desktop and 3 on phones.
- **Data table**: the first and last columns line up with the card padding edge. Numeric columns are right-aligned with tabular numerals. Header text is `muted-foreground`. Rows are separated by hairlines, without zebra stripes.

## Data Presentation

- **Change always carries a symbol and a sign**: `▲ +12.5%` and `▼ −3.1%`, using the true minus sign `−`. Color is never the only cue.
- **Change in a rate is shown in points, not percent**: when the metric is itself a percentage (churn rate, conversion rate, margin), show the difference in percentage points (`▲ +0.4pt`). Use a relative percentage (`▲ +12.6%`) for amounts and counts.
- **Color follows meaning, not direction**: rising revenue is `positive`, and rising churn is `negative`. No change is neutral (`±0%`) in `muted-foreground`.
- **One emphasized series per chart**: draw it in `chart-1`, and everything else in `chart-muted`.
- **At most four colors**: when categories must be told apart, use `chart-1` to `chart-4`. Group the fifth and later series into **Other** and draw it in gray (`chart-5`). If five or more categories really must be told apart, use small multiples (a row of small charts) or a table instead.
- **Charts that color change use only `positive` and `negative`**: a bar of differences is `positive` or `negative`, never `chart-1` to `chart-4`. Don't mix the two color sets in one chart.
- **Lines are at least 2px** wide.
- Label units and periods on every chart and KPI.
- **Axis baselines**: bar charts always start at zero, because bar length encodes the value. Line charts don't have to: fit the axis to the data range plus a small margin (about 10% above and below), so changes stay visible.
- Prefer direct labels over legends when there are two series or fewer.
- **Every section has loading, empty and error states**, shown inside its own card at the content's height so the layout does not jump. Loading: static `muted` placeholders where the values will be (labels stay visible; no shimmer in standard mode). Empty: an icon and "No data for this period." Error: an icon in `destructive`, a plain message and what to do next. Never show raw error text, stack traces or server names on screen; details go to the browser console.
- **KPI row without data**: the cards and their labels always stay (all four, in place). When there is no data or the query failed, the value and the change read `—`. If only the KPI query failed, one error line goes under the card row, not one per card.
- **When the whole data source fails** (it cannot be reached at all), show **one** error message at the top of the page instead of one per section. KPIs read `—`, and the chart and table keep empty frames at their usual loading height, without messages of their own.
- **A missing value is an em dash (—)** in `muted-foreground`, never `0` or blank. A change with no baseline (previous value 0 or missing) is also a dash.

## Chart Selection

Pick the chart from what the viewer needs to see. One sample of each lives in `samples.html` (dev server only): copy it rather than building a general-purpose chart component.

| To show | Use | Rules |
|---|---|---|
| One number and its change | KPI card with a sparkline | The sparkline has its own range (shape, not level) and is hidden on phones. |
| Change over time | Line | The main series in `chart-1`; the comparison gray and dashed. Fitted axis. |
| Compare categories | Horizontal bar, sorted | Starts at zero. Value labels at the bar ends instead of an axis. |
| Categories with a natural order (weekdays, months) | Column (vertical bar) | The bar that carries the conclusion in `chart-1`, the others in `chart-muted`. |
| Composition over time | Stacked bar | At most four colors plus Other in gray. The legend is a filter. |
| Gain or loss per category | Difference bar | `positive` and `negative` only, from a zero line, symmetric range. |
| The top few items | Ranking list | Rank, name, value, and a thin bar against the first item. |
| Exact values across several measures | Table | Bars and sparklines inside cells show shape next to the number. |
| Progress against a target | Bullet | Bar: this period. Gray band: the previous period. Tick: the target. |
| One measure across five or more categories | Small multiples | One small chart per category, all on **one shared scale**, stated in the description. |
| Patterns across two cycles (weekday × hour) | Heatmap | One hue: `color-mix(in oklab, var(--chart-1) N%, var(--card))`, N from 8 to 100, with a Fewer → More scale. No new color tokens. |
| Daily pattern over weeks | Calendar heatmap | Weeks as columns, Monday first, same color rule as the heatmap. |

**Never use** pie, donut, radar, gauge, 3D or Sankey charts. Use a bar, a stacked bar or a bullet instead.

## Headlines and Annotations

- **A chart title states the conclusion**, with its number: "Revenue is up 6.1% on the previous 30 days, led by West" (「売上は前の30日比 +6.1%、西部がけん引」). It is computed from the data shown, never typed in, and follows the active filter ("North revenue is up 13.2%…"). Until the data is ready, the title is the plain name of the chart ("Daily revenue").
- **Naming what drove the change**: name the category with the largest absolute gain. When the runner-up's gain is within **5%** of the leader's (`(leader − runner-up) ÷ leader ≤ 0.05`), name both, largest first: "led by West and North" (「西部と北部がけん引」). Never name more than two. Name no driver when nothing grew, when the total fell, or when the chart is filtered to one category.
- **The description says what is compared, over which period**: "Daily revenue, last 30 days against the previous 30 days".
- **Annotations** mark what the title talks about. At most three kinds per chart:
  - **High and low**: a dot on the line, with a short label and the value ("High $49.9K"), preferably above the high and below the low.
  - **Target**: a dashed `foreground` line, labelled ("Target 650") outside the plot on the right, so it never covers the line.
  - **Events**: a dotted vertical line in `muted-foreground`, labelled beside the line near the top. Dated events live in `src/lib/data/events.ts`.
- **Labels never cover a data line.** No halo or background behind any label: the position does the work. Each label tries these spots in order and takes the first that stays inside the chart and touches no data line, no dot and no other label: its preferred side (above a high, below a low), the opposite side, right, left, then the four corners, first right next to the point (6px) and then a step further out each time (14, 24, 36, 52px). Reference lines (a target, an event) are avoided too when there is room. High and low labels are placed first; event labels then take the first free spot beside their line (right, then left, at the top or one or two rows lower). The starter does this in `ChartAnnotations` (`src/components/chart-annotations.tsx`), from the lines exactly as drawn.

## Linking

Charts on one screen work together. The sample screen implements both of these; copy it.

- **Select to filter**: selecting a table row (or a legend item) narrows the KPIs and the charts to that item; selecting it again clears the filter. The selected row has the `muted` background, and the filter in effect shows above the KPIs as a button ("Showing North ×") that clears it. Rows are selectable from the keyboard (a button with `aria-pressed` in the first cell).
- **Shared hover**: hovering a date shows it in every time-series chart on the screen: the tooltip in the chart under the pointer, a dot in the others (Recharts `syncId`, matched by date).
- Filtering happens in the browser on data already loaded per category, so it is instant and needs no new query. This works for metrics built from sums; others need their own query.

## Do's and Don'ts

### Do

- Use the CSS variables (`bg-card`, `text-muted-foreground`, `text-positive`, `var(--chart-1)`) for every color.
- Keep blue as the only accent hue.
- Use tabular numerals for every comparable number.
- Check light and dark, English and Japanese, at 375 / 1440 / 3440px.

### Don't

- Don't use gradients, anywhere.
- Don't use emoji as icons. Use lucide icons.
- Don't introduce a second accent color.
- Don't write color values (hex, rgb, oklch, Tailwind palette classes like `text-blue-600`) in components. Colors live only in `globals.css`.
- Don't tighten letter spacing for Japanese text, and don't let text fall back to serif or Mincho.
- Don't add entrance effects or self-starting motion in standard mode.
