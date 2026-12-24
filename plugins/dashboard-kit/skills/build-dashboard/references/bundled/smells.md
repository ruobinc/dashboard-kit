# Smell list

What to look for on a finished screen, and what to do instead. DESIGN.md wins where they differ (it allows a count-up in demo mode, and a
headline that states the conclusion).

| Smell | Instead |
|---|---|
| Tinted block behind each list row | 3 px bar along the row's bottom edge |
| Underline or left edge marking the selected tile | Soft tinted fill + faint ring |
| Native date inputs | Popover calendar with a band and end caps |
| Narrow centred column on a wide screen | Wide page mode, more columns |
| Sideways-scrolling tabs or nav | Shrinking segmented control; Menu grid on phones |
| Red −100% on 1 → 0 | Grey "was 1" |
| A card repeating a tile's number | Delete the card |
| Wide cards holding one small number each | Fold the number into a KPI card or a tooltip, or delete it |
| Random y-axis ticks (2,103) | Round ticks (1k, 2k), 0 baseline |
| Flat sparkline with a spike at the end | Trim to the chart's window |
| Two names for one thing ("Threads" vs "Referral") | One taxonomy, labelled source |
| A 2–3 slice donut as the main view | Ranked list with share bars |
| Glossy glass, neon gradients, 3D icons in KPI cards, a date chip on every card | Quiet surfaces, one accent, one global range |
| A sentence under every KPI number | Delta with a one-word baseline; the explanation in the tooltip |
| A row of insight sentences | Flag the problem on the data, action beside it |
| Heatmap where the worst cell is the palest | Classed tiers plus a warm "below target" tier |
| Every heatmap cell saturated: a wall of colour | Pale-to-medium tiers for healthy values; colour reserved for problems |
| Radial gauge or dial | Bullet graph: bar, target line, grey ranges |
| A rainbow of icon tiles, one colour per card | Monochrome icon squares; colour only where it means something |
| Red and green as the only signal | Add a shape, icon or label; or blue / orange |
| A card stretched half empty beside a tall neighbour | Restructure the row so cards hold similar content |
| A partial period shown as a red drop | Neutral "94% yesterday" until the period closes; dashed partial bar |
| "Nothing urgent" on an account with no data | A setup step: no data is not good news |
| Names truncated on phones while avatars and chips stay | Drop decorations first; fold their facts into the second line |
| The same error text in every card | One page-level note |
| Numbers that count up or bars that grow on page load | Final values on load; animate only later changes |
| A chart that wipes and redraws from zero on every filter | Morph each bar or line from its old value to its new one |
| A ticking number or timer that twitches sideways | Tabular figures on every number that can change |
| Rows that reshuffle under the pointer as live data arrives | Hold the order while hovered; a "3 new" pill instead |
| A compact balance rounded up ($999,999 shown as $1.0M) | Truncate: $999.9K; exact value in the tooltip |
