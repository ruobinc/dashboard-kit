# Stop 1 log (showcase, hotel-bookings.csv)

## 1. Steps and results
1. Read SKILL.md. Request had data, purpose (customer demo for executives), show-most (revenue per hotel over time), a goal (JPY 180M / 28 days) -> no AskUserQuestion needed at step 1.
2. `ls`, `head`, `wc`, `node --version` -> v22.23.5 (OK), CSV 34,568 rows, columns date,hotel,region,channel,room_type,bookings,room_nights,revenue_jpy,cancellations.
3. `setup.mjs --target /home/user/hotel-demo/showcase --template=showcase --apply` -> 155 files copied. `npm ci` -> OK, 0 vulnerabilities.
4. Read SHOWCASE.md in full, examples/support-desk files, current recipe/fields/config/showcase.ts.
5. `cp` CSV to data/showcase.csv (had to `mkdir data` first); `npm run profile` -> daily, 2026-01-01..2026-12-20, 354 dates; hotel 13, region 8, channel 4, room_type 3.
6. Wrote the four files + locale ja + currency JPY. First `check:showcase` FAILED: "views[5] (roomType): grouping by the filter field leaves one bucket per tab". Removed that waffle view -> OK.
7. `npm run deal -- --purpose "Customer demo for executives" --show "Change over time" --grain daily` -> 1 Timeline/Editorial Paper (rec.), 2 Stage/Tactile Pop, 3 Timeline/Obsidian Stage.
8. `nohup npm run dev &` -> port 3000 returns 200.
9. Wrote stop1-question.md. Stopped (stop 1).

## 2. Unclear / guessed / errors
- "What to show most": user said "how chain revenue moves per hotel". That fits both "Change over time" and "Which items lead" (and arguably "what grew/shrank"). I guessed "Change over time" (first view = day bars; deal --show "Change over time") because "どう動いているか" = movement; the timeline layout then covers per-hotel movement. Real hesitation: the skill maps "which items lead" to the ranking field's view (treemap) as first view; also unclear if the string passed to `deal` must be one of the four listed options or free text (I used the option text).
- Purpose string: skill gives options as English labels; I passed "Customer demo for executives" verbatim although the user wrote Japanese. Guess: deal matches on those English labels.
- Filter choice: SHOWCASE.md wants a filter with 2–4 values; region (the natural "world") has 8 -> would fold to top 3 + Other. I used room_type (3) as filter, channel (4) as series, hotel as ranking with region as detail (one region per hotel - check passed). Guess that a less natural filter is better than a folded region filter.
- Views: skill says use different forms incl. waffle/bubbles, but the only remaining 3-8-category column was room_type (the filter) or channel (the series), both forbidden as view groupings (the first attempt failed the check). Region is used for the dumbbell, so no waffle/bubbles remain; I ended with 5 views (day bars, calendar, hotel treemap, hotel beeswarm, region dumbbell). Treemap + beeswarm on the same hotel field is what SHOWCASE.md recommends as a pair, but it means 2 of 5 views are the same field. Hotels are 13, so a hotel dumbbell would fold 1 into Other.
- Goal: `goal: { total: 180000000 }` set although it only shows on the timeline layout; the user's goal is "last 28 days", matching periodDays 28. Data ends 12-20 so "last 28 days" is 11-23..12-20 - I assume the goal refers to that.
- Currency: clear from `revenue_jpy` / ja -> no currency question. The column name carries "_jpy" so I treated it as clear.
- `ja.values` for hotel names: left as English proper names (CSV values are English, hotel names are proper names). Series names: "Travel agency" shortened to "Travel" in en (limit ~11 chars) and 旅行代理店 in ja.
- SKILL.md says paths in the deal output are inside PROJECT and to prefix with the subfolder; I wrote them as `showcase/looks/...`. Relative to where the user started (/home/user/hotel-demo).
- `data/` dir did not exist after setup; had to create it (not stated).
- The dev server is started before the user picks, at `looks=` links; the `?look=&layout=` query presumably overrides recipe; not verified in a browser yet.
- Skill says "ask the user at stop 1 for currency only if unclear": not needed.
- whatIf not decided yet (only after timeline is chosen; sensible candidate: with ["bookings","roomNights"], cancellations, since they are counts of the same activity).

## 3. Decisions for the recipe
- look: editorial-paper placeholder (left as shipped, to be set at stop 1); layout left default.
- First view: day (bars), because "Change over time".
- Views: day (bars), calendar, hotel (treemap, detail region), spread (beeswarm hotel), region (dumbbell).
- Roles: date=date, periodDays=28, measure=revenue (currency), series=channel, filter=roomType (order Standard, Deluxe, Suite), ranking=hotel (detail region).
- KPIs: bookings (sum), revenue per room night (divide), cancel rate (cancellations/bookings, good down).
- Goal: total 180,000,000 JPY. Currency JPY. Locale ja.
- Not done yet (after stop 1): look/layout, whatIf, checks, shots, rubric, report.
