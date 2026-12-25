# Stop AL: design polish, three layouts before and after

The owner chose to polish the design before new layouts are added (2026-12-25): a larger main figure, room when a value is far out, less text. This Stop shows it on three
layouts; the other 20 dealt layouts wait for the owner's answer. It stands on pull request 11 (not merged yet).

The images are 1180 × 600, about what Tableau leaves of a window, on real data sets of `stop-ak-tableau-showcases`.

## Was the first look right?

It came from small stills. At full size, with three data sets at 1440 × 900 and 1180 × 600:

| Layout | Seen | Found |
| --- | --- | --- |
| Balance | Small figure, wide margins | Right at both sizes |
| Hand of cards | Small figure, wide margins | Right in a low frame; at 1440 × 900 the hand took the room of the table |
| Dice | Small figure | Only in a low frame |
| Dice | A far-out value pushes the rest aside | Right |
| Magnets | The same | Not on growth, at both sizes: things are placed by rank and pushed apart. The other scenes were not looked at |
| Notes under the headline | Too long | Right for cards and dice (two lines); the balance had one |

## Changed

- **Balance**: weights on the pans fill the room under the beam, at one scale for both pans. More on a pan makes all of them smaller together. What waits on the shelf is a
  small outline. In a low frame the beam tips less, by the same rule for every pair.
- **Hand of cards**: the two cards on the table are up to about 1.5 times as wide; the hand is lower; the smaller differences are less pale.
- **Dice**: when a few values are far out, the crowded end of that axis is drawn out. Marks at even steps of the value show it, with a round value in each half where there is
  room. The order of the things and the words of the headline do not change by it. Dots are larger; in a low frame the box is wider. The rolling is unchanged.
- **Note**: one line. The rest opens at the mark beside it, under the mouse, with a press or with the keyboard. A warning that the headline could mislead (two shares of one
  whole, a relation made by the colors) stays in the line.

## Checked

typecheck, lint, lint:design, check:theme, check:showcase, build and check:package pass; 348 of 348 tests (5 new). Looked at: the three layouts at 1920 × 1080 and on a phone held
either way, a weight dragged onto a pan, all weights on the pans, the box while it rolls, the opened note.

## Open

- On an uneven axis in a low frame, the upright axis can have marks without a round value between its ends.
- Not looked at in the real Tableau, nor in Safari or on Windows. English was not looked at.
