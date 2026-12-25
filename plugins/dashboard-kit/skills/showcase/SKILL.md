---
name: showcase
description: The one command for a demo dashboard. The user gives their data, says what the screen is for and what to show most, picks a layout and a look by touching them with that data on one page, and gets a finished full-screen showcase that is fun to touch. Use when the user asks for a demo, showcase or presentation dashboard, or runs /dashboard-kit:showcase, with or without a data file.
argument-hint: "[path to an Excel or CSV file] [what the demo is for]"
---

# Showcase: data in, demo screen out

One command, **two stops**: when the user picks on the pick page, and when the screen is finished. Before them there is at most one
question: step 1, only when the purpose or what to show is missing, or the file leaves something open that only the user knows. Ask nothing else. Talk in the user's language; write every file in English.

Paths below: `PLUGIN` is `${CLAUDE_PLUGIN_ROOT}`; `PROJECT` is the showcase project folder.

## 1. Read the request

From the arguments and the message, take:

- **Data**: an Excel workbook (`.xlsx`) or a CSV, as it is; never ask the user to convert or clean it. No data given → use the sample data
  and say so in one line; do not ask. **With a file, do step 2 and read it now**, before any question:
  `npm run import -- "<the file>"` in `PROJECT` (what its lines mean: `PROJECT/SHOWCASE.md` section 2). Every `ASK:` line becomes a question of the
  one call below, in the user's words and with the choices the line names; then run it again with the option that the line gives.
  Never answer an `ASK:` yourself, not even when one answer looks likely.
- **Purpose** and **what to show most**. If either is missing, ask both, together with the open points of the file, in **one** AskUserQuestion call:

  | Header | Question | Options |
  |---|---|---|
  | Purpose | What is the screen for? | Customer demo · Meeting or review inside the company · Workshop or training · Event or keynote |
  | Show | What should the audience see first? | What grew and what shrank · What the total is made of · Which items lead, and how that changed · What it would take to reach a target or pass someone |

- **Goal**: only if the user mentions one (a number for the period, or a goal column in the data). Never ask
  for it and never invent it; it shows only in the Timeline layout (`data.goal`, SHOWCASE.md section 6).
- **Language**: the user's language (`ja` or `en`). **Currency**: from the data's column names or values. When the
  data has money and the currency is not clear, do not ask now: use the language's usual currency (JPY for `ja`,
  USD for `en`) and ask at stop 1, in the same AskUserQuestion call as the choice.

## 2. Project

If the current folder has `SHOWCASE.md`, it is `PROJECT`. Otherwise set one up in a new subfolder named
`showcase` (or the next free name), without asking:

```
node "PLUGIN/skills/setup-dashboard/scripts/setup.mjs" --target "<folder>" --template=showcase --apply
```

Then `npm ci` in it. Node.js 22.18 or later is required: if `node --version` is older, tell the user and stop.

## 3. Recipe

Read `PROJECT/SHOWCASE.md` in full and follow it over this file. Then:

1. `data/showcase.csv` is there from step 1 (`npm run import`); keep its `Read:`, `Left out:` and `Note:` lines for stop 1. When it printed an `ASK:` only
   after the user's answers and still wrote the file, go on and put that point into the question of stop 1; when it did not write the file, ask now.
   Run `npm run profile -- data/showcase.csv`. Sample data:
   `npm run example -- <name>` with the example closest to the purpose (`retail`, `web-traffic`, `support-desk`,
   `hr-monthly`). Note the date grain the profile reports (`daily`, `weekly`, `monthly` or `quarterly`) and the
   period key it names.
2. Write the four files (SHOWCASE.md section 1) and `locale` and `currency` in `src/dashboard.config.ts`. Let
   **what to show most** decide the first view: change over time → the date view; what the total is made of → a
   treemap; which items lead → the ranking field's view; what grew or shrank → a dumbbell; what drove the change →
   a bridge by the series field (always include it with "what made it grow"); how two of them compare → the ranking field's view, and `versus` when
   people compare a different field than the ranked one; when the user names the two, put them in `versus.pair` (SHOWCASE.md section 6). Use different forms across the views (SHOWCASE.md section 4: bars,
   calendar, treemap, beeswarm, bubbles, waffle, dumbbell, bridge), so every switch shows something new (the timeline layout does not show the views, but the recipe still needs them;
   the particles layout turns a `{ field }` view with 3–8 values into a scene, so include one; the
   face-off splits both sides by such a view, so choose one whose values both sides can have).
   Then order the other views as a presenter would tell them;
   the deck shows them in that order. When fields nest (region, country, store), give each step its own view: the split map
   is made of them.
   `recipe.ts` comes filled in for sample data: write every role, KPI and view anew, and take out `data.goal`, `data.filterOrder`, `whatIf` and `versus`
   unless the user's data and words ask for them (SHOWCASE.md section 6).
   Keep the `look` that `recipe.ts` came with and name no `layout` and no `switcher` for now: one recipe serves every layout.
3. Run `npm run check:showcase` and fix the four files until it passes. When it says that a file of the kit was changed (rule 11), copy that
   file back from `PLUGIN/skills/setup-dashboard/template-showcase/` and solve it in the four files; when it says that the last month (week, quarter)
   is not over yet, take its rows out of `data/showcase.csv` now and say so at stop 1; when it only may not be over, or looks cut off, ask
   with the question of stop 1. Rows that change after `npm run pick` need `npm run pick` again: the order may change with them.

## 4. The pick page → stop 1

Prepare it only after the four files pass `check:showcase`:

```
npm run pick -- --purpose "<purpose>" --ask <id> --show "<what to show most>" --grain <daily|weekly|monthly|quarterly>
```

`--ask` says what the user's sentence asks of the data, and decides the order. Read the sentence for its meaning, not its words, and
pass every id that it holds, at most three, the most important first (`--ask parts --ask what-if` for "where the bill comes from and what it
would take to bring it down"). Pass none when none fits:

| id | The user wants to see |
|---|---|
| `change` | how the total or the ranking moved through the period |
| `parts` | what the total is made of, where it comes from |
| `through` | where it comes from and where it goes: which of one field run into which of another |
| `repeats` | whether something comes back, and how often: every week, every season |
| `relate` | which two numbers of the items go together: whether the large ones also grow |
| `lead` | which items are the largest |
| `grew` | which items grew and which shrank, what stands out |
| `drove` | what made it grow or shrink: which parts added, which took away |
| `common` | whether a change is common to all items or the work of one, and who went against the rest |
| `what-if` | what it would take: to pass someone, reach a target, bring something down |
| `compare` | how two of them compare |
| `gap` | when one caught up with or overtook another, how the gap moved |
| `differ` | how the mix inside each item differs |
| `alike` | which items are alike, and in what |
| `together` | which move together, which follow later |
| `add` | what any of them come to together |
| `without` | what is left when one part is taken out, and who depends on it |
| `weigh` | which of them together come to as much as another |
| `above` | how many days or items lie above a level, and which |
| `sort` | sorting or playing with the items by hand |
| `present` | telling it scene by scene from a big screen |
| `guess` | letting people guess before they see |

`--purpose` and `--show` take the option labels of step 1 **in English, as written in the table**, **then a full stop and the user's own
words as they wrote them**, in their language: the words decide which look comes first, and the layouts when there is no `--ask`. When no option fits, pass only their words. When they
named two things to show, repeat `--show`, the first one first, each with its own part of the sentence; a part that no label fits stands alone.

The script tries every layout on the data and prints them by group: `recommended` (three), `first` (shown at once with them), `on request`
(they fit too; one press on the page shows them), and those that say little or do not fit, with the reason. **Never re-order, add or
drop any yourself**, and never write a reason of your own: the page has its own words for what each one tells and what it cannot do.

Start `npm run dev` in the background and keep it running until the user is done. It serves port 3000 and stops
with an error when that one is taken; then start it with `npm run dev -- --port <a free one>`. Use the address that it prints. Open `<address>/pick/` for the user if you can, and then write, in their language:

1. The link to the pick page, and how it works in one sentence: touch the large one, press a card to swap it, change the look above it, and
   press the button that decides. More than one can be kept: the finished screen then has buttons to switch between them.
2. One line on what was read, from the `Read:` line: "I read `<column>` as the amount, `<column>` as the things, …, `<from>` to `<to>`.
   Tell me if that is wrong." With a file of the user's, add what `npm run import` said, in plain words and only what applies: which sheet, which rows or
   columns were left out as sums, whether the rows add up to the file's own total, what was filled, multiplied or could not be read.
   A column that `import` had to name itself (`value`, `date`) means nothing to the user: name the sheet and what its numbers are.
3. Every "Note:" line, in plain words.
4. When the wish has two halves and the first recommended layout answers only one of them: say which half is missing and which layout of
   the page answers it, and that both can be kept with buttons. When none answers it, say that.

Then **stop** and ask with AskUserQuestion: "Which one?" with "I decided on the page (Recommended)" first and then the
recommended layouts by name, for someone who would rather answer here. These go into the same
call when they are open: the **currency** (step 1), and whether to leave out a **last month (week, quarter) that may not be whole** (step 3). Never pick for the user. When a column is wrong, fix the four files, run `check:showcase` and `npm run pick` again, and ask again.

If the user cannot open the address (a cloud session, a phone), take a screenshot of the pick page (the cards get their pictures one after another: wait about 12 seconds) with `?locale=` set to their
language, show it, and let them answer by name.

Write the answer into the recipe:

- Decided on the page: `npm run pick -- --apply`. If it says that nothing was picked, the button was not pressed: ask once.
- Answered by name: `npm run pick -- --layout <layout> --look <look>`; without a look named, the first one of the "Looks" line.

Read the pages that the command names: `layouts/<name>.md` of the chosen layout and of every one behind a button (what it takes from the
recipe, how it is touched, what to tell the user), and the chosen look's `looks/<name>.md`. Where the four files do not yet do what a page asks (the length of a name, a title without the
total, the order of a field), change them now. When it advises against the user's purpose, say so in one line and go on. Run `npm run check:showcase` again: it compares the numbers of the chosen layout,
and of every one behind a button, with the CSV. When the Timeline is among them, also decide `whatIf` (`layouts/timeline.md`): add it with the
fields that move with the measure when an assumption makes sense for the data, or leave it out.

## 5. Finish

1. Every command in the Checks table of `PROJECT/CLAUDE.md`. All must pass. Act on the notes `check:showcase`
   prints (shorten a name; choose a field with fewer values).
2. With the dev server running (keep it running until the user is done: the report links to it):
   `npm run shots -- --out qa-screenshots/showcase` (add `--url <address>` when the server is not on port 3000). With buttons, every other layout gets a folder of its own there. If Playwright is missing,
   take the screenshots another way (built-in browser, agent-browser), or ask the user to open the page. Open
   every image.
3. Open the sample image of the chosen layout and look (`looks/<look>.png`, or `looks/<look>.<layout>.png`) next to yours and score with `PROJECT/review/RUBRIC.md`. Pass: every item 4
   or higher. Otherwise change the four files (shorter text, other roles or views) and score again, **at most two
   rounds**. With buttons, score the layout that opens first, and look at the images of the others for names cut off and wrong numbers. Never change the look's files, the Stage, the parts, the chart or `globals.css` for a data set.

## 6. Completion report → stop 2

In the user's language: the live link (the address of the dev server), the screenshots (attach them), what each scene of the chosen layouts
shows in one line, the check results, the score table with evidence, the notes from `check:showcase`, and
anything under 4 after two rounds as a remaining issue. Say which dates of the file the screen leaves out, when it does. When the screen has no buttons to switch layouts, suggest **one**
second layout in one sentence: the first of the pick page's list that answers what the chosen one cannot (`LACKS` in
`src/showcase/layoutFacts.ts`; the pick page says it in words). Add it only when the user says yes. Then **stop**.

After the report, take change requests directly ("bigger title", "another view", "the dark look after all"): make
the change, run the checks again, and show the new screenshots. Layouts, looks and buttons change without touching the rest:

| The user says | Do |
|---|---|
| "As a split map instead", "the dark one" | `npm run pick -- --layout splitmap`, `npm run pick -- --look obsidian-stage` |
| "I want to switch between the two" | `npm run pick -- --layout splitmap --switch splitmap,timeline` (two or three layouts) |
| "Swap the second one for the balloons" | `npm run pick -- --switch splitmap,balloons` (the whole new list; the look and the rest stay) |
| "Take the buttons away" | `npm run pick -- --switch none` |
| "Show me the others again" | `npm run pick` with the words of step 4 again, and the link to the pick page |

A new layout has a page of its own to read first (`layouts/<name>.md`; the command names it).
Take the new screenshots into a folder of their own, so the earlier ones stay, and score again only what the change touches. When a change leaves a layout, say what leaves the screen with it, above all when no layout that stays answers what the user first asked for (then offer to keep both with buttons): the goal and the What-if are only in the Timeline, and a filter tab
comes off where a layout has none (the screen says so too). Keep them in the recipe, for a way back.

Publishing as a Tableau Data App is optional: when the user asks, hand over to the `tableau-data-app-authoring`
skill (tableau-plugin) with `npm run build` into `dist/` and `tableauDataSourceName` in `src/lib/data/fields.ts`.
