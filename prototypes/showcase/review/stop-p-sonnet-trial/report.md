# Stop P — Can Sonnet build the three new layouts from scratch?

The owner's worry: layouts that work here may not be reproducible through the skill. Kit under test: `7b19d91`.

## 1. How it ran

Two fresh Sonnet sessions got only the plugin, a CSV they had never seen and one sentence from a user, and followed
`skills/showcase/SKILL.md`. Each built the layout the user picked, then the other two as change requests. The main
session played the user and wrote the CSVs (`project-files/generate-data.mjs`, seeded, with known stories in them).

| | Music streaming | Clinics |
|---|---|---|
| Data | daily, 56,700 rows, 30 artists | monthly, 13,440 rows, 14 clinics, Japanese column names |
| Request | keynote: how plays break down, which artists lead | directors' meeting: compare clinics (in Japanese) |
| First dealt | Particles, Scene deck, Stage | Face-off, Stage, Timeline |
| Built | deck, face-off, particles | face-off, particles, deck |
| Time | 11 min | 12 min |

## 2. Result

**Yes, with fixes to the kit.** All six screens were built without touching the kit (diffed against the template), all
eight checks passed on each, and no build needed more than one round. Totals and changes equal sums made straight from
the CSVs (plays 5,504,849 against 4,798,615; visits 457,576, +12,208; 168,488 aged 65 or more).

Neither builder scored every rubric item 4 or higher. The items at 3 came from the kit or from the rubric, not from the recipes.

## 3. Findings

Fixed:

| # | Severity | Finding | Fix |
|---|---|---|---|
| P1 | High | Particles: a view with a `detail` line got no rows, so its scene vanished without a word. "Which artists lead" had no answer on that screen | The scene asks for the right rows; a test on every example fails without it |
| P2 | High | Particles: with a `filter`, one place is left for a field; it went to the first view, not to the ranked things | The ranking field goes first |
| P3 | Medium | Face-off opened on 12 months to 0, although a clinic that grew 80% was in a close race further down | The contest is looked for among ten, not six |
| P4 | Medium | Face-off: artists have one genre each, so the split by genre was almost empty | That split goes when things share no series |
| P5 | Medium | Rubric: 0.9 s and checkboxes were asked of layouts that have neither | The rubric says what to score in each layout |
| P6 | Medium | Guide silent on `YYYY-MM` dates, columns of one's own, and counts of different people | SHOWCASE.md section 2 |
| P7 | Low | Deck: seven bubbles in a row were small | A row only when it makes them larger |
| P8 | Low | 1920 px deck shots were taken before the names were back | The shots wait for the deck |
| P9 | Low | The user named two things to show, `--show` seemed to take one | The skill says to pass both |

Later (`decisions.md`): the word that counts things in Japanese (件 for clinics), a note when one thing's change stands
far out and no view shows it, a tooltip on the deck's bridge that covers a row name, two close navies in Editorial Paper.

Not taken: dots that cross the headline in flight. That is the motion the owner picked.

## 4. Images

`music-as-built.png`, `clinic-as-built.png`: Sonnet's screens, untouched. `after-fixes.png`: the same recipes on the
fixed kit (the music recipe without its `versus` line, a workaround for P4).

## 5. Checked

typecheck, lint, lint:design, check:theme, test, check:showcase, build, check:package, sync-template --check: all pass.
The builders have not run again on the fixed kit. Not checked: a real iPhone, Safari, a screen reader, Tableau's view.
