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

Later: a name covered by a neighbor's circle in the split map (English "Shibuya"); the magnets' growth has no line between rise and fall; `npm run shots` takes the same
scene twice when a layout has fewer scenes than the recipe has views; SHOWCASE.md is long (about 46 KB).

## Not checked

The fixes after the trial were checked on its data, not by a second fresh run. The skill's questions were answered from the trial's instructions, not by a person. No real
phone, no Safari.
