# Stop Y: dive in, and the rubber band as a shared tool (2026-12-22)

Two of the adopted ideas become part of what is there instead of layouts of their own (Gemini's advice, the owner's order of 10:00).

## Dive in: the Split map's zoom

- Pressing a circle that stands alone goes inside it: its parts take the whole chart on their own scales, the rest leaves the screen the way it stands.
  Region, then country, then stores. Two fingers apart, or the wheel, do the same; that also works where circles lie on one another.
- A line over the chart says where one is and how much of the total that is ("Asia: $544,288, 36.1% of the total"). Pressing it goes one step out,
  Esc goes all the way out, two fingers together or the wheel one step.
- On a touch screen the first press still shows the values and says that another one opens the circle.
- Another level (bar, swipe, arrow keys, play) starts from outside again.

## Rubber band: circle some for a sum

- In the Split map, the Drop and the Magnets layout. A loop drawn around things snaps tight; a label says how many, their sum, their share and
  their change. The rest dims.
- What lies in the tight band counts, so the picture and the sum agree. The line can be pulled to take in more.
- No mode and no button: a loop is told from a swipe by its shape. A press on a ball or a magnet still grabs it.
- When balls move on after the loop, the band closes around them again once they rest.

## Checked

Desktop (1440 × 900) and phone held sideways (844 × 390, touch events) in Chromium; dive in also upright (390 × 844). In and out by press, Esc, wheel and
two fingers; loop, pull, swipe and Esc on all three layouts. Unit tests for the geometry and for the groups adding up.

Not checked: a real iPhone, Safari.

## Left out

- Particles: its dots are equal amounts, not things, so a loop would name no one. Later, if asked for.
- In a crowded Magnets chart on a phone the loop has to begin on an empty spot; a press on a circle grabs it.

Images: `dive.png`, `band.png`, `phone.png`.
