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

## Not checked

The fixes after the second trial were not run by a third. The skill's questions were answered from the trial's instructions, not by a person. No real
phone, no Safari.
