# Showcase path

For a project made from the showcase template (it has `SHOWCASE.md`). The look is fixed; this path puts the
user's data into it. The project's `SHOWCASE.md` holds every rule for choosing the recipe: read it in full first,
and follow it over anything here. The same three stops apply: after the interview, when the spec is written, and
at the completion report.

## 1. Interview → stop

Ask with AskUserQuestion, in the user's language, only what the request has not answered:

| Header | Question | Options |
|---|---|---|
| Data | Where is the data? | A CSV or Excel file (ask for its path) · A published Tableau data source · Use the sample data |
| Purpose | What will the screen be shown for? | A customer demo · A workshop or training · An internal review |
| Language | Which language is shown first? | Japanese (`ja`) · English (`en`) |
| Palette | Which look? | Dusk (slate blues with rose and mauve) (Recommended) · Harbor (cool and calm) · Coast (navy, coral and greens) |
| Currency | (only when the data has money) Which currency are the amounts in? | JPY · USD · EUR |

For the palette, point the user to the images in `docs/gallery/` before asking: the terminal cannot show images,
so give each palette's files as paths the user can open (Dusk: `docs/gallery/retail-*.png`; Harbor:
`docs/gallery/web-traffic-*.png` and `docs/gallery/support-desk-*.png`; Coast: `docs/gallery/coast-*.png`) with
the one-line description from the table. If the user would rather see it live, start `npm run dev` in the
background and give http://localhost:3000/?palette=dusk (or `harbor`, `coast`). For an Excel file, ask the user to save it as CSV (UTF-8). For a Tableau data source, ask for its
name and, if the Tableau MCP is connected, read its fields with it; the dev server still needs a CSV extract of
the same columns in `data/showcase.csv`.

Summarize the answers in a short table and **stop**: ask whether to look at the data and write the spec.

## 2. Spec → stop

1. Copy the CSV to `data/showcase.csv` and run `npm run profile -- data/showcase.csv`. If the user chose the
   sample data, run `npm run example -- <name>` instead (`retail`, `web-traffic`, `support-desk` or `hr-monthly`,
   whichever is closest to their work), then go on from step 3 with that example's choices.
   The profile says whether the dates are daily or monthly: that decides `periodDays` or `periodMonths`
   (`SHOWCASE.md` sections 2–3). Weekly or quarterly dates do not fit: say so and stop.
2. Choose the roles, views, KPIs and palette by `SHOWCASE.md` sections 2–6.
3. Fill in `docs/dashboard-spec.md` (the showcase spec template) with the choices and one reason each.

Show the user the spec's recipe tables and **stop** for approval. Change the spec until they approve it.

## 3. Build

Write what `SHOWCASE.md` section 1 lists and nothing else: the four files (`data/showcase.csv` is already there,
then `src/lib/data/fields.ts`, `src/showcase/recipe.ts`, `src/i18n/messages/showcase.ts`) and `locale` and
`currency` in `src/dashboard.config.ts`. Never edit the Stage, the parts, the chart, `globals.css`, `DESIGN.md`
or the checks.

## 4. Quality checks and self-review

1. Every command in the Checks table of `CLAUDE.md`. All must pass. Act on the notes `check:showcase` prints
   (shorten a long name; choose a field with fewer values) and copy the ones that stay into the spec's last
   section.
2. Start `npm run dev` in the background (it keeps running), run `npm run shots -- --out qa-screenshots/showcase`,
   then stop the server. If Playwright is missing, take the screenshots another way (built-in browser →
   agent-browser → ask the user to open http://localhost:3000 and look). Open every image.
3. Open the images in `docs/gallery/` next to yours and score with `review/RUBRIC.md`. Pass: every item 4 or
   higher. Otherwise change the four files (shorter text, other roles or views) and score again, **at most two
   rounds**.

## 5. Completion report → stop

Report the screenshots (attach them), the check results, the score table with evidence, the notes from
`check:showcase`, and the Tableau captions still to confirm. An item under 4 after two rounds is a remaining
issue: say so plainly. Then **stop**.
