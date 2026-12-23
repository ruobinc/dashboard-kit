# Stop AH — changes side by side: turning town, bead curtain, tablecloth

The owner chose all three prototypes (`plan-compare/`) after the jack-in-the-box and the stepping stones were set aside: right content, too little help for analysis.

| Layout | Grab | Reads |
|---|---|---|
| `town` | turn the plane of pillars | the pillars pile up by part or by thing: is a change common to most, or the work of one |
| `curtain` | pull a string of beads out | what every sum and average is without that thing |
| `cloth` | pull the cloth off the bars | what is left of a change once the growth its part had everywhere is taken off |

Images: `town.png`, `town-by-part.png`, `curtain-pulled.png`, `cloth-half.png`, `cloth-bare.png`, and one of each on an upright phone.

## Checked

- Every number the three draw against the rows of the CSV, in the four example data sets (`reconcile.mjs`).
- Turning, pulling out, pulling off and back, by mouse (1440 × 900) and by touch (844 × 390, 390 × 844); the scene bar's button, playing, reduced motion, the keyboard.
- All eight looks in English (`looks/*.town.png`, `*.curtain.png`, `*.cloth.png`).

## Tried by Sonnet

Two made-up files it had not seen, from the entry to the finished screens with all three layouts and their switch buttons: jobs of 9 garages (daily, English) and loans of 14 libraries (monthly,
Japanese). Both were finished without a change to the kit's code, all checks passed, and the figures agreed with the file, except one that was rounded £1 off (fixed). Turning town was recommended
first for the garages, tablecloth for the libraries.

Two fresh Sonnet viewers, told nothing, after the first round of fixes. Both read the right answer off the screens (tyres up in 8 of 9 garages, battery only at Quayside; children's books down in
13 of 14 libraries, up only at one). The second round came after them and was not shown to a new viewer.

| Score (1–5), the two viewers | Clear at rest | Knew what to grab | Told me about the data | Fun |
| --- | --- | --- | --- | --- |
| Turning town | 3, 2 | 3, 2 | 4, 4 | 4, 4 |
| Bead curtain | 2, 3 | 4, 3 | 4, 4 | 4, 3 |
| Tablecloth | 2, 2 | 5, 3 | 3, 3 | 3, 4 |

## Found and fixed, two rounds

| Finding | Severity | Decision |
| --- | --- | --- |
| Cloth: with the cloth off, bars and headline read as real growth ("up" for what fell) | High | Fixed: the headline says "against the pace of all …", the note the change itself, the line above the bars what they show |
| Town: what fell was pale under the floor, so the largest fall was easy to miss | High | Fixed: the floor lets it show |
| Town and cloth: 14 libraries were too many, so the screen opened on the districts, where the answer looked different | High | Fixed: up to 16 |
| Town from above: only what grew was counted | High | Fixed: the count of whichever way most went, in its color |
| Water was left out of data with closed days | High | Fixed: the average of the days that have rows |
| Curtain opened on what grew in most places, not on what moved most | Medium | Fixed |
| Cloth: no name before it was pulled; £1 off by rounding | Medium | Fixed |
| Town: no word for the two colors; nothing said about the data at rest | Medium | Fixed |
| "Common to most" when it was all; stiff wording in Japanese | Medium | Fixed |
| Two fields with three values were left out of curtain and cloth | Medium | Fixed: three are enough |
| Panel titles are put into sentences, the guide did not say so | Medium | Fixed in SHOWCASE.md |
| Curtain: the difference of two strings looked like a gain | Medium | Fixed: without a sign |
| Upright phone: hairline bars under the cloth, counts close to the beads | Low | Later |
| `npm run shots` takes only the first layout of a switcher | Low | Later, belongs to the skill |

## Not checked

A real phone, Safari.
