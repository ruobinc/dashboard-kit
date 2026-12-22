---
name: showcase
description: The one command for a demo dashboard. The user gives their data, says what the screen is for and what to show most, picks one of three templates (a layout and a look) by their images, and gets a finished full-screen showcase that is fun to touch. Use when the user asks for a demo, showcase or presentation dashboard, or runs /dashboard-kit:showcase, with or without a data file.
argument-hint: "[path to a CSV file] [what the demo is for]"
---

# Showcase: data in, demo screen out

One command, **two stops**: when the user picks a template, and when the screen is finished. Ask nothing else unless
this file says so. Talk in the user's language; write every file in English.

Paths below: `PLUGIN` is `${CLAUDE_PLUGIN_ROOT}`; `PROJECT` is the showcase project folder.

## 1. Read the request

From the arguments and the message, take:

- **Data**: a CSV path (an Excel file: ask the user to save it as CSV, UTF-8). No data given → use the sample data
  and say so in one line; do not ask.
- **Purpose** and **what to show most**. If either is missing, ask both in **one** AskUserQuestion call:

  | Header | Question | Options |
  |---|---|---|
  | Purpose | What is the screen for? | Customer demo for executives · Product or technical demo · Workshop or training · Event or keynote |
  | Show | What should the audience see first? | Change over time · What the total is made of · Which items lead · How two of them compare |

- **Goal**: only if the user mentions one (a number for the period, or a goal column in the data). Never ask
  for it and never invent it; it shows only in the timeline layout (`data.goal`, SHOWCASE.md section 6).
- **Language**: the user's language (`ja` or `en`). **Currency**: from the data's column names or values. When the
  data has money and the currency is not clear, do not ask now: use the language's usual currency (JPY for `ja`,
  USD for `en`) and ask at stop 1, in the same AskUserQuestion call as the template.

## 2. Project

If the current folder has `SHOWCASE.md`, it is `PROJECT`. Otherwise set one up in a new subfolder named
`showcase` (or the next free name), without asking:

```
node "PLUGIN/skills/setup-dashboard/scripts/setup.mjs" --target "<folder>" --template=showcase --apply
```

Then `npm ci` in it. Node.js 22.18 or later is required: if `node --version` is older, tell the user and stop.

## 3. Recipe

Read `PROJECT/SHOWCASE.md` in full and follow it over this file. Then:

1. Copy the CSV to `data/showcase.csv` and run `npm run profile -- data/showcase.csv`. Sample data:
   `npm run example -- <name>` with the example closest to the purpose (`retail`, `web-traffic`, `support-desk`,
   `hr-monthly`). Note the date grain the profile reports (`daily` or `monthly`). Weekly or quarterly dates do not
   fit: say so and stop.
2. Write the four files (SHOWCASE.md section 1) and `locale` and `currency` in `src/dashboard.config.ts`. Let
   **what to show most** decide the first view: change over time → the date view; what the total is made of → a
   treemap; which items lead → the ranking field's view; what grew or shrank → a dumbbell; what drove the change →
   a bridge (it may group by the series field); how two of them compare → the ranking field's view, and `versus` when
   people compare a different field than the ranked one; when the user names the two, put them in `versus.pair` (SHOWCASE.md section 6). Use different forms across the views (SHOWCASE.md section 4: bars,
   calendar, treemap, beeswarm, bubbles, waffle, dumbbell, bridge), so every switch shows something new (the timeline layout does not show the views, but the recipe still needs them;
   the particles layout turns a `{ field }` view with 3–8 values into a scene, so include one; the
   face-off splits both sides by such a view, so choose one whose values both sides can have).
   Then order the other views as a presenter would tell them; when the user picks the deck, put the date view first, because the deck
   shows them in that order. When fields nest (region, country, store), give each step its own view: the split map
   is made of them.
   Keep the `look` that `recipe.ts` came with and name no `layout` for now.
3. Run `npm run check:showcase` and fix the four files until it passes.

## 4. Deal three templates → stop 1

```
npm run deal -- --purpose "<purpose>" --ask <id> --show "<what to show most>" --grain <daily|monthly>
```

`--ask` says what the user's sentence asks of the data, and decides the layouts. Read the sentence for its meaning, not its words, and
pass every id that it holds, at most three, the most important first (`--ask parts --ask what-if` for "where the bill comes from and what it
would take to bring it down"). Pass none when none fits:

| id | The user wants to see |
|---|---|
| `change` | how the total or the ranking moved through the period |
| `parts` | what the total is made of, where it comes from |
| `lead` | which items are the largest |
| `grew` | which items grew and which shrank, what stands out |
| `what-if` | what it would take: to pass someone, reach a target, bring something down |
| `compare` | how two of them compare |
| `gap` | when one caught up with or overtook another, how the gap moved |
| `differ` | how the mix inside each item differs |
| `alike` | which items are alike, and in what |
| `together` | which move together, which follow days later |
| `add` | what any of them come to together |
| `without` | what is left when one part is taken out, and who depends on it |
| `weigh` | which of them together come to as much as another |
| `above` | how many days or items lie above a level, and which |
| `sort` | sorting or playing with the items by hand |
| `present` | telling it scene by scene from a big screen |
| `guess` | letting people guess before they see |

`--purpose` and `--show` take the option labels of step 1 **in English, as written in the table**, even when the
user writes in another language, **followed by the user's own words as they wrote them**, in their language: the words
decide the looks, and the layouts when there is no `--ask` (`--show "Which items lead. どの店舗が大きく伸びたか"`). When no purpose
option fits, pass only their words, and the same for `--show`. When they named two things to show, repeat `--show`, the first one first. When the
recipe has a goal, the deal puts the timeline first and ends with a note that only the timeline shows the goal and
the What-if.

It prints three templates with a line on what each layout does, the recommended one first: each is a layout (`stage`: one chart that morphs between
views; `timeline`: the ranking races through the period with a time scrubber; `particles`: the total as dots that fly into
new groups; `faceoff`: two halves, one thing against another; `deck`: the views as full-screen
scenes with one huge figure each; `splitmap`: circles by size and growth that split from region into country into store;
`drop`: every thing a ball that falls into bins and can be grabbed and thrown;
`magnets`: things drawn to magnets that stand for growth, size, a ratio or a share, and that the viewer moves; `guess`: the
viewer draws the second half of the period, then the real line answers; `zipper`: two running totals that open as they drift
apart; `cards`: mixes laid on one another until only the difference is left; `strings`: lines that ring together when they
move alike; `balloons`: things pulled up to see whom they would pass; `droplets`: groups that run together into any sum;
`knockout`: towers that lose one part at a time and change places; `balance`: any things against any others on two pans; `water`: a level
that the viewer moves to count what stays above it)
and a look (always one dark), with a fixed sample image (`looks/<look>.png` or `looks/<look>.<layout>.png`) and a one-line summary. The deal tries every layout on
`data/showcase.csv`: it leaves out those that do not fit (amounts below zero, too few or too many things; it says
why), and between layouts that the user's words do not decide, the data does. "In this data" is what it measured.
So deal only after the four files pass `check:showcase`. Start `npm run dev` in the background so the user can
also see their own data in each template at `http://localhost:3000/?look=<look>&layout=<layout>`.

Show the three: give each image as a path the user can open from where they started (the deal prints paths inside
`PROJECT`; prefix them with the subfolder when step 2 made one), or show it if this app can show images, with its
layout, title and summary, one short clause on why it fits this data (from "In this data", in plain words), and the live link.
Pass on every "Note:" line. When the deal printed the goal note, say in one line that only the
Timeline shows the goal (and the What-if). Then **stop** and ask with AskUserQuestion: one question, the three
templates as options in the deal's order, the first marked "(Recommended)"; add the currency question here when
step 1 left it open. Never pick for the user, never add a fourth.

Read only the chosen look's `looks/<name>.md`, then set `look` and `layout` in `src/showcase/recipe.ts` (leave
`layout` out for `stage`, the default). Run `npm run check:showcase` again: a timeline needs a period of 6 or more
days or months and 6 or more things to rank. For a timeline, also decide `whatIf` (SHOWCASE.md section 6): add it
with the fields that move with the measure when an assumption makes sense for the data, or leave it out.

## 5. Finish

1. Every command in the Checks table of `PROJECT/CLAUDE.md`. All must pass. Act on the notes `check:showcase`
   prints (shorten a name; choose a field with fewer values).
2. With the dev server running (keep it running until the user is done: the report links to it):
   `npm run shots -- --out qa-screenshots/showcase`. If Playwright is missing,
   take the screenshots another way (built-in browser, agent-browser), or ask the user to open the page. Open
   every image.
3. Open the chosen template's sample image next to yours and score with `PROJECT/review/RUBRIC.md`. Pass: every item 4
   or higher. Otherwise change the four files (shorter text, other roles or views) and score again, **at most two
   rounds**. Never change the look's files, the Stage, the parts, the chart or `globals.css` for a data set.

## 6. Completion report → stop 2

In the user's language: the live link (`http://localhost:3000`), the screenshots (attach them), what each view
shows in one line, the check results, the score table with evidence, the notes from `check:showcase`, and
anything under 4 after two rounds as a remaining issue. Then **stop**.

After the report, take change requests directly ("bigger title", "another view", "the dark look after all"): make
the change, run the checks again, and show the new screenshots. To change the template, deal again only if the
user asks for other candidates; otherwise set the layout or look they name. When a change leaves the timeline for
another layout, tell the user that the goal and the What-if leave the screen (keep them in the recipe, for a way back).

Publishing as a Tableau Data App is optional: when the user asks, hand over to the `tableau-data-app-authoring`
skill (tableau-plugin) with `npm run build` into `dist/` and `tableauDataSourceName` in `src/lib/data/fields.ts`.
