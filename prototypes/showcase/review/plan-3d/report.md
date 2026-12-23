# Plan: comparing several things in 3D

The owner on the dice (2026-12-23): "very good, comparing several things in 3D is easy to read". These three take that further. An idea was kept only if one sentence says what the third dimension lets one read, and if it answers a question no layout of the kit answers yet.

Playable: `prototype/index.html` (one file). Pictures: `images/desktop.png`, `images/phone.png`. Nothing in the kit changed. **Rejected by the owner on 2026-12-23: the meaning does not come across.** Nothing was built.

| Idea | What the hand does | Question | Why 3D | How nothing hides |
|---|---|---|---|---|
| Slice (輪切り) | Push a pane of glass through a range of 12 countries by 28 days; turn it to cut by country; press a bar to cut the other way | On which day did one country leave the others? | The cut and the range it was cut from stand in one picture | What stands before the glass lies flat; what is behind goes quiet |
| Pull-out box (引き出す箱) | Pull a slice out of a box of country, product and weekday: up, right or left; it turns to the front | Which combination of three is unusual? | Three fields need three directions | A cube is as large as its distance from the usual, so the ordinary ones nearly vanish; a slice comes out and lies flat |
| Tilting disc (傾ける盤) | Lift a side of a disc on which the countries stand by two of their numbers | Who leads, depending on what counts? Who stays near the top whatever counts? | The tilt is the weighting, the height is the score | Balls stand on one surface seen from above; the order also stands in a list |

Recommended: the disc and the slice. The disc is closest to the dice and the only one that answers "what if we weigh it differently"; the slice explains itself within one push. The box answers the richest question but shows the most at once.

## Numbers

- The usual is the average day of that country (slice) or of that product in that country (box), over the 28 days.
- "Only Brazil": more than 0.25 away from the median of all countries that day, and the next one less than 55% as far.
- Disc: both numbers are stretched so that the lowest and the highest of the 12 lie equally far apart; size by its logarithm, because Japan is almost twice the next one. The rim is worked out for 360 directions, "among the first three whatever counts" for every mix from the one number alone to the other alone.
- The sample data got made-up events, so that there is something to find: Thanksgiving in the US, three slow days in Korea, one strong day in Brazil, bakery Wednesdays in Japan, slow sandwich Saturdays in Germany.
- Worked out again outside the page and equal: the ratios of 8 December, bakery on Wednesdays in Japan (1.8 times), 66 of 72 cells on Saturday, growth of all 12 countries.

## Checked

Mouse at 1440 x 900, touch events at 844 x 390 and 390 x 844: pushing and flicking the glass, both cuts, all three pulls, a short pull that springs back, tilting from two sides, all scenes. A cancelled touch puts the glass back. All come to rest, no page errors, reduced motion works. About 60 frames a second at 1440 x 900 on the build machine.

## Ideas not made

- Fold (before a day against after it): laid over each other the two halves read the same in 2D; only the movement would be 3D.
- Squeeze (how far outliers pull the mean): the answer is close to the water's, and it needs one direction only.
- A board on which unsteady countries slide down: a scatter says the same. Its tilt went into the disc.

## Open

- Not shown to first-time viewers, not tried with Sonnet. Not checked: a real iPhone, Safari.
- Box on an upright phone: small cubes and names; the buttons reach every slice.
- Slice needs daily or monthly data and up to about 16 things; the disc needs two numbers that do not say the same.
