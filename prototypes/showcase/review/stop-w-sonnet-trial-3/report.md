# Stop W — Can Sonnet build Drop, Magnets and Guess from scratch?

The same trial as Stops P and S, for the three newest layouts. Kit under test: `56644ee`.

## 1. How it ran

Two fresh Sonnet sessions got the plugin, a CSV they had never seen and one sentence from a user. The main session wrote
the CSVs (`project-files/generate-data.mjs`, seeded, with known stories in them) and gave the user's answers.

| | Bike share | Farm shipments |
|---|---|---|
| Data | daily, 10,071 rows, 20 stations in 4 areas | monthly, 5,880 rows, 14 farms in 4 areas, Japanese column names |
| Dealt | Timeline, Drop, Guess | Particles, Magnets, Face-off |
| Picked | Guess | Magnets |
| Also built | Drop, Magnets | Drop, Guess |
| Time | about 13 min | about 22 min |

## 2. Result

**The screens: yes.** All six were built without touching the kit, the checks passed, and the totals agree with the CSVs
(97,881 rides, −3.2%; ¥1,826,477,520, +10.4%). Guess met the rubric on both data sets. Drop and Magnets did not, for reasons
in the kit, found by the builders. Those are fixed here.

## 3. Findings

Fixed:

| # | Severity | Finding | Fix |
|---|---|---|---|
| W1 | High | Magnets: the thing strongest in a property was often not the closest to its magnet (right in a third of 192 simulated cases) | Places are given strongest first (`magnetSlots`): closest in 192 of 192, touching or within 12 px; order against value 0.99 on average, 0.88 at worst; no overlap |
| W2 | High | Magnets: a farm that is new looked like one that did not grow | A thing with no value for a placed magnet has a dashed outline |
| W3 | Medium | Magnets: pull by rank alone hid outliers | Half rank, half amount |
| W4 | Medium | Drop: a bin named "Strawberries" read as "all strawberries" | "More strawberries": what stands out against the total |
| W5 | Medium | Names missing on large balls and things | Names take two lines |
| W6 | Medium | The deal did not say what a layout does, and "guess first" brought nothing | Every layout has a one-line summary; venue words count once, the question's words double |
| W7 | Low | A monthly `YYYY-MM` column was not recognized as a date by the profile | Recognized |
| W8 | Low | Guess had too many value ticks on low plots; no shot of a hovered answer or of a ratio magnet; `check:showcase` could test only the recipe's layout | Fixed; `--layout <name>` |
| W9 | Low | The rubric had no items for the three layouts | Added |

Later: see `decisions.md`, "Sonnet trial 3".

## 4. Images

`before.png`: Sonnet's screens, untouched. `after.png`: the same recipes on the fixed kit, in the same order.

## 5. Checked

typecheck, lint, lint:design, check:theme, test (198), check:showcase, build, check:package: all pass. Interactions of the
three layouts pass in headless Chromium. With the users' sentences the deal now puts Guess and Magnets first. The builders
have not run again on the fixed kit. Not checked: a real iPhone, Safari, a screen reader, Tableau's view.
