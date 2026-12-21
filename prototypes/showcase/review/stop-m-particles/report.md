# Stop M — Particles, the third layout

The first of the three layouts of `review/plan-layouts/` (Particle field; the owner liked the prototype, Gemini
reviewed the plan twice). `recipe.layout: "particles"`: no panels; the period's total is up to about 1,600 dots, each
one the same round amount, that fly into new groups scene by scene.

## 1. What the viewer gets

- **Scenes** (five at most), from the recipe as it is: the whole, the filter's values, the series, up to two
  `{ field }` views, then the days or months. Arrow keys step through them; play shows one every 3.2 s; a press on the
  chart stops it there.
- **Touch**: holding or dragging pushes the dots aside and they spring back. Passing the mouse over them moves
  nothing. A hover or a tap shows group, series, value and share; a click on a dot or on a name in the key lights that
  series in every scene; Esc clears.
- **Headline**: title, total, change, the KPIs and what one dot is worth.
- **A phone**, held either way: half as many dots, no KPI row, the key under the headline when upright.

## 2. How it is built

- **Commit 1, no visible change**: `stage/skeletons.ts` names one skeleton per layout; `check:showcase` asks for a
  sample image per look and per layout in `LAYOUTS`. A Stage sample image retaken after it is identical, pixel by pixel.
- **Commit 2**: `stage/WideStage.tsx` (the skeleton without panels, also meant for Face-off and Scene deck),
  `data/particles.ts` (scenes, dot counts), `chart/particleLayout.ts` (where dots rest), `chart/particleEngine.ts` (how
  they move), `chart/ParticleChart.tsx` (the canvas, names, hover, a list for screen readers), three parts.
- **No new recipe entry.** The layout's name is the only thing Sonnet writes, so there is nothing new to fill in wrongly.

## 3. Honest numbers

- The dots per series are rounded once and are the same in every scene, so a dot never changes color. Each scene
  splits those dots so that its group totals are right as well (a small flow problem). Test: 200 random tables with
  2–31 groups; every series keeps its count and no group is as much as two dots off its exact share.
- One scale for all groups in a scene: area is amount.
- Groups under 1/300 of the total share Other. A field whose Other would hold more than half gets no scene (45 stores).

## 4. Images

`motion`: `morph-frames-1440.png` · scenes: `view-*.png` · hover, lit series: `hover-view-2-1440.png`,
`filtered-ja-1440.png` · eight looks: `looks.png` · phone: `phone.png`, `phone-upright-ja.png`, `act-push.png` ·
support desk, web traffic and monthly HR, with only the layout's name set: `other-data.png`.

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase (also on the three other data sets), build,
check:package, sync-template --check: all pass. In a browser: 60 fps with 1,506 dots at 1440 × 900 in headless Chromium
without a graphics card; tap, drag, play, stop, arrow keys, the key and reduced motion.

**Not checked:** a real iPhone, Safari (only Chromium is installed here), a screen reader, Tableau's view. The owner's
look on an iPhone covers the first two. No fresh Sonnet run was made: the recipes of the three other data sets were
written by Sonnet in earlier stops, and this layout adds nothing to a recipe.

## 6. Also changed

- The deal shows three different layouts when all fit; "what the total is made of" puts Particles first.
- `DESIGN.md`: the two longer moves and the `hero` type step. `RUBRIC.md` item 1: a layout without panels.
- Timeline sample images retaken: they still showed the goal in the format from before Stop K.
