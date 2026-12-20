# Gallery

Approved screens from the dashboard-kit starter, each with what makes it work and when to look at it.

## How to use this gallery

- **When**: read it at two points of the workflow. In **information design**, before building, find the examples closest to the screen you are planning. In **self-review**, after building, compare against them again.
- **Copy the thinking, not the content.** Never copy the sample data, numbers, headlines or labels from these images. Headlines and annotations are computed from the real data; layouts follow the real questions.
- **In self-review**, put your screenshot next to the closest example (or two) and score your screen with the rubric. Where your screen falls short of the example, say what differs and fix it.
- If an example and `DESIGN.md` ever disagree, `DESIGN.md` wins.

Images of 1440px screens are at 1×; the 375px phone screen is at 2× (750px wide).

## 1. Sample screen, 1440px, Japanese, light

![Sample screen at 1440px in Japanese, light theme](01-overview-1440-ja-light.png)

- Reading order is KPIs → main chart → detail table, and every title states a conclusion with its number.
- Blue is the only accent; gains and losses use ▲▼ with blue and orange, never color alone.
- Every left edge lines up at the card padding: titles, y-axis labels, first table column.

**When to use**: deciding the layout of a whole page.

## 2. Sample screen, 1440px, English, dark

![Sample screen at 1440px in English, dark theme](02-overview-1440-en-dark.png)

- The same layout and tokens as light mode; only the surface and ink values change.
- Chart colors switch to their dark variants (sky blue, brighter orange) and stay readable on the dark card.
- Hairlines and one step of surface lightness separate cards: no shadows or glow.

**When to use**: checking how a screen reads in dark mode.

## 3. Linked: North selected, a date hovered

![Sample screen filtered to North with a date hovered](03-linked-north-hover-en-light.png)

- Selecting a table row narrows the KPIs, chart and headline to North; the chip above shows the filter and clears it.
- The hovered date shows in every time series at once: the tooltip here, a dot in each sparkline.
- The selected row keeps a quiet muted background, so the data stays the focus.

**When to use**: making the charts on one screen work together (filtering and shared hover).

## 4. Annotated line, English, light

![Line chart with high, low and event annotations](04-annotated-line-en-light.png)

- The title states the result and names what drove it; the description says what is compared over which period.
- Annotations mark only what matters (high, low and a dated event), with labels placed clear of every line.
- One emphasized series in blue; the comparison is gray and dashed; the axis fits the data, not zero.

**When to use**: showing change over time and what drove it.

## 5. Difference bar, Japanese, dark

![Difference bar chart of revenue change by region](05-difference-bar-ja-dark.png)

- Change only, so only positive and negative colors, growing from one zero line.
- Sorted from largest gain to largest loss, with a symmetric scale so lengths compare fairly.
- Each bar carries its ▲▼ value at the end; the title counts the winners and names the biggest drop.

**When to use**: comparing only gains and losses.

## 6. Bullet, English, light

![Bullet chart of three metrics against target](06-bullet-en-light.png)

- Three layers in one thin row: this period (blue bar), the previous period (gray band), the target (tick).
- The headline gives the verdict ("2 of 3 metrics are on target"); the bars show by how much.
- Plain HTML and CSS: a compact, readable alternative to a gauge.

**When to use**: showing progress against a target.

## 7. Small multiples, Japanese, light

![Small multiples of daily revenue for six regions](07-small-multiples-ja-light.png)

- Six small charts instead of six colors in one chart: each region gets its own panel.
- All panels share one scale, stated in the description, so the size differences between regions are real.
- Each panel leads with its name, total and ▲▼ change; hovering one date highlights it in all panels.

**When to use**: comparing the same measure across five or more categories.

## 8. Sample screen, 375px, Japanese, light

![Sample screen on a 375px phone in Japanese](08-overview-375-ja-light.png)

- KPIs stack in one column and drop their sparklines, so the main chart starts within the first screen.
- Spacing tightens to 16px but stays equal horizontally and vertically.
- Japanese uses the device's gothic font with normal letter spacing.

**When to use**: laying out a screen for phones.

## 9. Demo mode: KPI count-up at 0.06 s, 0.25 s and 1.2 s

![KPI row counting up, three frames](09-demo-count-up-en-light.png)

- One showpiece per screen: the KPI values count up once, when first shown, and nothing else moves on its own.
- Demo mode only. Standard mode shows the final values at once; a later filter change also shows the new value at once.
- With `prefers-reduced-motion`, the final value shows immediately, in demo mode too. Counts stay whole numbers mid-count.

**When to use**: building a demo-mode screen and choosing its one showpiece.
