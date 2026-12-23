# Plan: what the change is made of, many side by side

The owner on the jack-in-the-box and the stepping stones (2026-12-23): of little use for analysis as ways of showing, but the content is good. Both open one thing at a time, so nothing can be compared. These three set 12 countries (or stores) and 6 products side by side and answer two questions: which part matters, and is it shared by all or the work of one.

Playable: `prototype/index.html` (one file, sample retail data). Pictures: `images/desktop.png`, `images/phone.png`. Nothing in the kit changed. The owner picks before anything is built.

| Idea | What it looks like | What the hand does | Question it answers best |
|---|---|---|---|
| Turning town (回す街), 3D | A floor of countries by products, one pillar for each change, up or down | Turn it: from the front the pillars gather into towers by product, from the side into towers by country, from above it is a map of who grew | Which part matters |
| Bead curtain (玉すだれ) | One string for each country, a bead for each product, right for more | Pull a string out and the totals and averages move; press two to compare them | Does the result hang on one country |
| Tablecloth (テーブルクロス) | Bars on a cloth; the cloth is what each would have changed at the rate of the whole | Pull the cloth away and the bars drop to what is their own | What is special to one country |

Recommended: the town, then the tablecloth. The town keeps what the owner liked in the dice (several things compared in 3D) and its towers add up exactly. The tablecloth is the only one that takes the shared part out.

## Numbers

Changes are rounded to whole dollars for each store and product, so all sums agree with each other; against the unrounded data the total is off by a few dollars. The cloth is last period's sales times the growth of that product over all stores. "Shared by most" means at least three in four moved the same way.

## Checked

Mouse at 1440 x 900, real touch events at 844 x 390 and 390 x 844: turning, pulling the cloth and putting it back, pulling strings out (mouse only), changing the scene. Everything comes to rest, no page errors, reduced motion works.

## Open

- Not shown to first-time viewers. Not checked: a real iPhone, Safari.
- Town on a phone: only every second country name fits; a press shows the others. Pillars in front can hide low ones behind; the view from above shows all.
- Curtain with 45 stores: beads cover each other around zero.
- Tablecloth sorted by product: a bar's country shows on press or hover only.
