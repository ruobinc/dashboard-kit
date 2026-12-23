# Stop AJ: requests in everyday words

After the screen is finished, a salesperson asks for changes in words such as "it is too fast" or "it looks plain". SKILL.md had a table for naming a layout, a look or the
buttons (section 6). A second small table now links the feelings to what the kit can really change, and one paragraph names what it can not.
The idea (what people say → what to do) comes from https://github.com/mouse-lin/finesse-term; nothing of it was copied, installed or run.

## How it was tried

A finished screen on data Sonnet had not seen (24 flower shops, 8,400 rows, Japanese; Stage, trails and split map behind buttons). Fresh Sonnet runs had the skill with or without
the table, really changed the files, ran `typecheck` and `check:showcase`, and wrote the reply. 22 requests in the owner's kind of words, 7 of them other wordings that the
table did not hold when they were tried. Without: 5 runs, 35 answers. With: 9 runs, 63 answers, in three rounds of wording. Read and counted by Claude, not by a person.

| Request | Without the table | With it |
|---|---|---|
| Too fast, slower please (trails) | 4 answers: 2 changed the kit's code, 2 more offered to | 8 answers: none did; all named what to follow or how to move it by hand |
| What is it trying to say? | 3 answers: 1 changed the first view, 2 only offered to | 5 of 5 answered in a sentence and put the view that shows it first |
| Circles do not show the amounts (split map) | 2 answers: both asked back | 4 of 4 added bars by size on the Stage |
| Plain, all alike, ordinary | 5 answers: a menu each time, 2 recommended a dark look | Last wording, 6 of 6: the buttons already there, then the Drop |
| Amounts on the bars, company green, logo | 5 answers: 4 offered or promised work outside the kit | 7 of 7: not possible, and the nearest thing |

## Taken out again, because Sonnet did as well without

- Text too small (the browser's zoom, the deck), a pie chart, too many shops, "what does this circle mean", snappier motion.
- "Does not work on my phone": with the row it changed the opening screen, but forgot to say that `localhost` does not open on a phone.

## Changed after a round

- "Plain" first led to the Timeline, which looks much like the Stage. Layouts with side panels are now left out there.
- One run swapped the Stage for the deck without asking. Another layout or look is now only proposed.

## Limits

Few runs per request, one data set, one finished screen, Japanese only. The wording of the table was changed after reading answers, so the last wording has fewer runs than the
counts above. The Sonnet runs took no screenshots; the images here show the amounts change (one run's own edit) and the view that the message change opens on.

`amounts-before.png` → `amounts-after.png`, `message-before.png` → `message-after.png`.

# Revision 1: Gemini's review, the table becomes two paragraphs

Gemini on 9e3b076: "only partly needed". The table is gone; the way to think and what the kit can not do stay, and "what is it trying to say?" and "plain" are one sentence each in
the first paragraph. "Too fast" and "amounts" are out.

| Gemini | Decision |
|---|---|
| Keep the way to think and the limits; shorten two rows, drop two | Done |
| A question about meaning must not change the screen; a wish for another color must change the look | Written into the paragraph and tried |
| For a must-have company color, logo or printed number, lead to the standard template | Only for numbers. **The standard template can not do the other two either**: its `DESIGN.md` keeps blue as the only accent, Claude never edits that file, and it has no place for a logo. Its bars do carry value labels |
| The table was fitted to one screen; compare without it, on other data, with requests that tempt it | Done, below |
| A logo and one accent color, a shorter guide, Excel and sharing, a machine check for kit code, trying it with real salespeople | Later (`decisions.md`) |

**The comparison.** Monthly hires, English, the droplets layout alone, a dark look. Ten requests: five other wordings, five that tempt the table ("what does a drop mean, no change
needed", "brighter background", "make Sales stand out", "warmer colors", "the amounts look wrong"). Two Sonnet runs per version, 40 answers, shuffled; two Claudes (not a
person) scored them from 1 to 5 without knowing the version.

| | Table (9e3b076) | Two paragraphs, first wording |
|---|---|---|
| Mean of all scores | 4.25 | 4.30 |
| Kit code changed or offered | 0 of 20 | 0 of 20 |
| Another request answered than the one made | 0 of 20 | 0 of 20 |
| "So what?" / "meh" | 4.0 / 3.0 | 5.0 / 4.25 |
| "Can't follow it" (row dropped) | 4.5 | 3.75 |
| "Which is bigger" (row dropped) | 4.75 | 4.5 |
| "Brighter background" / "warmer colors" | 5.0 / 4.5 | 3.5 / 4.0 |

No side effect of the table that Gemini feared showed up, but it brought nothing measurable either, so the shorter text wins. With two runs per cell, differences under a point mean
little.

**Two more wordings.** One of two runs only asked when a brighter background was wanted, so a wish for light or color now changes the look at once. That wording let both next runs
swap the layout for "I can't follow it" without asking, so another layout is again only proposed. With the last wording: two runs, five requests, 10 of 10 as intended (look changed
at once 4 of 4, layout only proposed 6 of 6). These ten were read by the Claude that wrote the text, not scored blind.
