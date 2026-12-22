# Stop AC: pick by touching

The skill no longer deals three templates by sample images. `npm run pick` works out every layout that fits the data, and `/pick/` on the dev server
shows them with the user's own numbers. Decisions and Gemini's sorted review of the plan: `../decisions.md`, "The new flow of the skill".

| Image | What it shows |
| --- | --- |
| `pick-page.png` | The page as it opens: the best layout runs large, the others are stills of this data |
| `pick-chosen.png` | Stage chosen, the split map kept behind a button |
| `pick-phone.png` | The page on a phone |
| `finished-stage.png`, `finished-splitmap.png` | The finished screen and its buttons between layouts |

All images are on made-up data (visits to 12 branches of a gym), the file of the trial below.

## What is new

- `reconcile.mjs` adds up the CSV on its own and compares every number a layout shows. The tests do it for 17 layouts on four data sets; `check:showcase` for the
  chosen layout and every one behind a button.
- `layoutFacts.ts` says what each layout cannot show; a test holds it against the parts the layout has.
- `recipe.switcher`: two or three layouts with buttons on the finished screen. A filter tab stays where the next layout has tabs, else it comes off and a line says so.
- `npm run pick -- --layout / --look / --switch` changes them from words, also after the screen is finished.

## The trial

Sonnet had the skill, a file it had not seen (14,753 rows, Japanese) and one sentence with two wishes: which branches grew or fell, and thanks to which program. It went from
the entry to the finished screen, chose on the page, and took the buttons away again when asked. Its checks passed; the headline, the KPIs, and values of both
layouts agreed with a script of its own.

| Finding | Severity | Decision |
| --- | --- | --- |
| Neither chosen layout answers "thanks to which program", and nothing said so before the choice | High | Fixed: `--ask drove`, a line beside the button on layouts that cannot tell, and the skill names the missing half |
| "Which program made one branch grow" stands on no layout, only the whole and each tab | Medium | Said on the page; a layout for it is Later |
| The note "circles stand in one row" though they are 41 points apart | Medium | Fixed: the note also looks at the whole range |
| The "chosen" message covered the button | Medium | Fixed: it stands at the top |
| Purposes had none for a meeting inside the company | Medium | Fixed |
| `detail` on a dumbbell is an error SHOWCASE.md did not mention; two rules on the first view disagreed | Low | Fixed |
| Which layout to score when there are two; a look that advises against the purpose; days the screen leaves out | Low | Fixed in the skill |
| The buttons of an earlier choice stood inside the pick page | Low | Fixed |

The layout thread fixed what the trial found in its files: a name covered by a neighbor's circle in the split map, the magnets' growth without a mark for what
fell, the doubled "if" of the balloons, and `npm run shots` counting the layout buttons as scenes.

## The second trial, after the fixes

Another fresh Sonnet run: return costs of nine plants over 24 months, English, "which plants cost more than before, and which cause is behind it". It went all the way,
all checks passed and its numbers agreed with a script of its own. This time the user was told before the choice that the split map does not show the cause and that Stage does, for the
whole and each tab only; it kept both, then changed the look and swapped a button from words.

| Finding | Severity | Decision |
| --- | --- | --- |
| The balloons' limits did not say that the change since before shows only for the thing one touches | High | Fixed, for the balance too |
| A thing picked in the ranking does not change the bridge: "which cause is behind Coventry" stays open | Medium | Later: the bridge for the picked thing. Both trials asked for it |
| The series panel's title is cut after about 11 characters, SHOWCASE.md said 20 | Medium | Fixed in SHOWCASE.md |
| How to join labels and the user's words; how to swap a button; earlier screenshots overwritten; a total with many decimals | Low | Fixed |
| The "chosen" message covers the line on the columns for as long as it stands | Low | Not: the choice is made by then |

Later: SHOWCASE.md is long (about 46 KB).

## Gemini's code review of the pull request

27 points, "passes once fixed". Each was tried in the code, with real input or in the browser, before and after. 21 fixed (two of them in part), 5 not, 1 later.
The severities are ours where they differ.

| # | Point | Gemini | Ours | Decision | What we saw, and what changed |
| --- | --- | --- | --- | --- | --- |
| 1 | `withChoice` breaks a recipe with a list over several lines, CRLF or other indentation | Critical | High | Fix | Happens: the rest of the list stayed in the file; CRLF stopped with an error. The kit's own recipes have none of it. All three shapes work now |
| 2 | `--switch "stage,"` lets an empty name through | Critical | Medium | Fix | Happens; `check:showcase` stops on it later. Empty names are refused at once |
| 3 | Balance with a target of 0 or less | Critical | None | Not | Cannot be reached: things at 0 or less are left out before they get a weight |
| 4 | Water with only zeros shows NaN | Critical | None | Not | Cannot be reached: a period of zeros gives no data and the empty screen. Tried with all zeros, one thing at zero, blanks |
| 5 | Knock-out, balance and water are not checked for missing things; the average divides by the screen's own count | Critical | High | Fix | The gap was real, no number was wrong. How many things there are, what the shown ones add up to and the divisor now come from the CSV, for the balloons too |
| 6 | A swipe never changes the water's scene on a phone | High | Medium | Fix | Happens (the tabs worked). A drag that starts sideways is a swipe |
| 7 | A second finger takes over the first one's drag | High | High | Fix | Happens: the water jumped from $39,854 to $56,337. Only the first finger counts, in all eight layouts that share `usePress` |
| 8 | An empty button group on a phone | High | High | Fix | Happens with Stage and Timeline. Without two layouts that fit a phone, all buttons stay |
| 9 | The hidden keyboard controls show no focus | High | Medium | Later | True, and for every canvas layout of the kit, not for these three only; one solution for all |
| 10 | With reduced motion a running frame goes on, and the rest is not announced | High | Medium | Fix | Follows from the code |
| 11 | KnockoutChart, line 133 (the point itself was lost in the copy) | High | Low | Fix | Found on that line: a part that adds up to 0 counted as one of the last, so one part too many stayed |
| 12 | The dev server takes one button, or one twice | High | Low | Fix | Happens only without the page, which never sends it |
| 13 | A script started by another spelling of its path does nothing | High | High | Fix | Happens through a link: `check:showcase` would pass without checking. `is-main.mjs` compares real paths. Windows itself not tried |
| 14 | The skill says the dev server finds another port; it stops | High | High | Fix | True. The skill says how to start it on another port |
| 15 | The model gets the recipe without the shown layout | High | Low | Fix | True, but only `check:showcase` reads it, with the right one |
| 16 | No way back from a load error | High | Low | Not | A failed load is forgotten, so another button and back, or a reload, asks again |
| 17 | The page says "chosen" for a choice that changed meanwhile | High | Medium | Fix | Happens with a slow answer. The line shows only for the choice that was sent |
| 18 | Timeline KPIs are compared only at the end and with everything on | Medium | Medium | Fix | Three steps, with hidden series too; all agree |
| 19 | Dates that are none | Medium | Medium | Fix | The check stopped, but with "Invalid time value". It now names the value and the form it wants |
| 20 | The handle says "average" while the water is at 0 | Medium | Medium | Fix | Happens for about a second. The handle comes with the water; with reduced motion the water stands there at once |
| 21 | Of two peaks of one height, the first one's name is shown | Medium | High | Fix | Happens: a press on Seattle Central said "Above Austin Square". A wrong name by a number, and likely with counts |
| 22 | Balance: no turn left; pans reset when the motion setting changes | Medium | Low | Fix / Not | The missing turn is caught. The setting is not changed in the middle of a talk |
| 23 | A tiny box turns the scale over | Medium | Low | Fix | At least 1 px, with a test |
| 24 | Fetches on the pick page; state set in an updater; scene out of range | Medium | Low | Fix / Not | The pick page fetches no more than it shows. The other two do no harm: scenes are fixed per layout |
| 25 | Gaps in the tests | Medium | Medium | Fix | Five tests added |
| 26 | `"black"` in the water's shading | Low | Low | Not | A shadow at 22%, as "white" is a gloss elsewhere |
| 27 | Timers of the pick page | Low | Low | Not | They end by themselves on a page that is closed |

## Not checked

No real phone with two fingers: that was tried with touch events in Chromium.
The fixes after the second trial were not run by a third. The skill's questions were answered from the trial's instructions, not by a person. No real
phone, no Safari.
