# Stop L — Conditional analysis: what drove the change, unusual days, concentration

Three analysis experiences that appear only when the data supports them. All three are fixed rules in kit code; a
recipe can ask for a bridge view, but never turns on or tunes the other two.

## 1. The three experiences

| Experience | When it shows | What the viewer sees | Images |
|---|---|---|---|
| What drove the change (`bridge` view form) | A recipe view `{ form: "bridge", by: { field } }`, up to 8 categories; the only form that may group by the series field | One row per category: its change from the previous period as a step that starts where the one above ended, largest rise first, down to the largest fall; then Other; the last row is the net change, a bar from zero. Change axis with signed ticks and a zero rule; steps in good/bad-news color by `measure.good` (fewer tickets is good, so a rise is orange in support-desk); thin joins between steps. Hover: "+22 ▲ +2.1%" and "Previous 28 days: 1,053" | `images/bridge/` |
| Unusual days | Daily recipe of 14+ days, on a `{ date: "day" }` bars or calendar view | A soft glow behind the day's bar (a ring on the calendar day) and a key "Unusual day" with a matching swatch, shown only when a day glows. Hover adds "▲ +61% vs a usual Tuesday" | `images/unusual/` |
| Concentration | 10+ things in the ranking field | A line under the ranking rows: "Top 8 of 45: 31% of the total" / 「上位8件（全45件中）で全体の31%」. Follows the tab and series checks | `images/concentration/` |

## 2. Number rules

- **Bridge**: the measure is always a sum (SHOWCASE.md section 2), so steps add up: the net bar equals current total
  − previous total, which equals the KPI change. Folding keeps the 8 − 1 largest *changes* (across all series under
  the tab, so checkboxes never change the fold), not the largest totals, so a big move of a small thing shows.
  `recipeProblems` allows grouping by the series field only for a bridge; date groupings, `detail` and the filter
  field stay errors as for the other forms.
- **Unusual day**: a current-period day's total (under the tab and series checks) against the same weekday's other
  days in both periods: modified z-score |0.6745 · (x − median) / MAD| ≥ 3.5, at least 4 peers, and at least 25%
  away from the median. Days before the data begins are not peers (missing, not zero). When more than one day per
  week qualifies, the series is uneven and nothing glows. New query `previousDays` (date day × filter × series,
  previous period, measure only), only when a day view exists.
  - Results on the examples (All tab): retail none (honest: the synthetic sales are even); support-desk Dec 7 and
    Dec 8 (the incident); web-traffic Dec 10–12 (the campaign); hr-monthly none (monthly). The web-traffic Tablet
    tab had 7 candidates in its noisy series; the "one per week" rule shows none there.
- **Concentration**: the sum of the top 8 shares of the ranking under the current filter.
- Tests (134 pass, +4): bridge order and net = KPI totals in every filter; bridge folds by change (checked against the
  raw rows); series-field grouping allowed only for a bridge; bridge layout (steps join, net from zero, tones by
  `good`, flat change still drawn); examples test treats the net bar separately; query list includes `previousDays`.

## 3. Other changes

- Worked examples: support-desk view `change` (bridge by ticket category), web-traffic view `change` (bridge by
  channel). Retail keeps its 6 views (the maximum), so it has no bridge.
- Ranking rows 52 px (were 56) to make room for the concentration line at 1280 × 720.
- Kit text (en/ja): `bridgeKey`, `netChange`, `unusualKey`, `unusualNote`, `concentration`.
- SHOWCASE.md section 4 (bridge row; the two automatic experiences), the closing paragraph, README, showcase skill
  (bridge in the "what to show most" step). Stage sample images (`looks/<name>.png`) retaken for the new ranking
  panel.
- Known: switching from another view to the bridge cross-fades (bridge steps are totals of other groups, so no mark
  has a partner to morph from), like the dumbbell.

## 4. Images (`images/`, 1440 × 900 unless named)

- `bridge/support-desk-en-hover.png`, `support-desk-ja-obsidian.png` (dark, hover), `support-desk-urgent-tab.png`
  (falls in blue = good), `web-traffic-swiss-poster-hover.png`, `support-desk-morph-from-team.png` (mid-switch).
- `unusual/support-desk-day-hover.png`, `support-desk-day-aurora-night.png`, `support-desk-calendar-ja-hover.png`,
  `web-traffic-day.png`, `retail-day-none.png` (no unusual day: no glow, no key).
- `concentration/retail-en.png`, `retail-ja-europe.png` (15 stores: 76%), `web-traffic-ja.png`, `retail-1280x720.png`.

## 5. Checks

typecheck OK · lint OK · lint:design 0 errors 0 warnings · check:theme OK · test 134 pass · check:showcase OK (also
with the support-desk and web-traffic data, rule 10) · build OK · check:package OK · sync-template --check OK.

## 6. Review (Claude, not Gemini)

The owner paused the Gemini review (2026-12-21). This Stop was scored against `review/RUBRIC.md` by Claude (the session that built it, so not an independent reviewer), from
the images above and the diff of c00a995.

| Item | Score | Evidence |
|---|---|---|
| 1 Layout fidelity | 5 | Panels in their slots at 1440 and 1280 × 720 (`retail-1280x720.png`); bridge rows and the unusual key inside the plot; the concentration line inside the ranking panel |
| 2 Color | 4 | Look tokens only (check:theme); bridge steps in positive/negative with signed axis and ▲▼ in the hover. Small: in some looks the negative orange is close to a series color (Obsidian "要望"), so the bridge's tone could be read as a series; the signed axis and hover tell them apart |
| 3 Spacing and type | 4 | Type steps only; ja labels fit; the bridge axis can end one step past the data (+600 with a +440 maximum), as other forms do |
| 4 Information priority | 5 | Bridge answers "what drove it" from its shape; unusual days stand out with one key and a hover note; no values on the chart |
| 5 Transitions | 4 | Switches into and out of the bridge cross-fade (`support-desk-morph-from-team.png`) like the dumbbell: its rows are changes, not series marks, so nothing has a partner to move from. No jump or blank frame |
| 6 Linking | 4 | Tabs and checkboxes drive bridge, glow and concentration (`support-desk-urgent-tab.png`). Found: a selected series did not light its bridge row (fixed in revision 1) |
| 7 Honesty | 5 | Net bar = KPI change in every filter (tests); folding by change; unusual rule fixed in code, missing days are not peers, none on even data (`retail-day-none.png`) |
| 8 Compliance | 5 | All checks pass; every new text in en and ja |

Findings, sorted:

- **Fix** (revision 1): M1 a selected series (series panel click or peek) did not light its row in a bridge grouped
  by the series field (`select.ts`). L1 at 14–20 days no weekday has 4 peers, so the documented "14 days or more"
  could never glow: the minimum is now 21 days (`UNUSUAL.minDays`, SHOWCASE.md).
- **Later**: M2 morph bridge rows from the series marks when a bridge groups by the series field (item 5); L2 a
  bridge tone close to a series color in some looks (item 2), for example an outline on steps.
- **Skip**: L3 the axis ending one nice step past the data (same rule as every form).

No Critical or High. Every item 4 or 5: **Pass** (Claude review).
