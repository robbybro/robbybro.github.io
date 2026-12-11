---
seat: content-designer
agent: content designer (round 1 reviewer, no part in the build)
round: 1
date: 2026-12-10
---

# Content designer review, round 1: gilmore-cast drawing

Read: diff c1004fe..e06ad9a strings (index.html, app.js, stage.js, logic.js), build.md "Strings with no content-designer wording", content-designer.constraints.md, lead.resolutions.md, captures 06 (off), 07 sookie, 08 none-shared, 09 eps-1, 12 no-drawing, 12 context-lost, 12 scripts-off, evidence.json. Standards cited from ~/.claude/standards/content/current.md (2026). Not seen: iOS Safari and Android Chrome on hardware (reasoned only).

## Findings

### P1

1. P1 — Touch, switch off: the hint promises "Pinch to zoom." build.md says touch-action is `auto` there, so a pinch zooms the page, not the drawing. The sentence is false, and the "Not verified" table says no test drove a pinch. — app.js:605-606 (capture 06-first-screen-390-switch-off) — "Dragging scrolls the page. Use Zoom in and Zoom out to zoom the drawing. Select a cast member or movie for details." (Switch on, touch: "Drag to turn the view. Pinch to zoom. Select a cast member or movie for details.") Principle 16 spirit (say what is true), 5 (refer to a control by its label).

2. P1 — The counts contradict each other at 1 episode: "Showing 40 of 364 cast members, the 40 with the most hits. 330 cast members have no movie at this setting." 364 is only cast members with a hit (logic.js:326 `total: candidates.length`); the 330 are separate (logic.js:328). A reader adds them or thinks 34 of 364 have a movie yet 40 are drawn. — app.js:356-362 (capture 09-eps-1-390) — "Showing 40 of the 364 cast members who have a hit, the 40 with the most hits. 330 more cast members have no hit at $100 million." With a search: "Showing 3 of the 12 cast members who match." Principle 1, 4.

3. P1 — "18 cast members have no movie at this setting" is followed by "Go to the regular and guest lists" as if the 18 are one tap away. At 10 episodes they sit in the Regulars "no hits" group (index.html:136-141), but the link goes to the top of the lists, not there. At 1 or 5 episodes most of them are guests, and the lists say "Guests with no hits are not listed." (index.html:160). The reader is told to look where they are not. — index.html:50, app.js:362 (captures 06, 09) — when the left-out cast members are all regulars: "18 cast members have no hit at $100 million." plus the link "Go to cast members with no hit" targeting `#zero`. When any are guests: "330 more cast members have no hit at $100 million. The lists do not show guests with no hits." with no link. cross-seat: `#zero` link target is Eng.

### P2

4. P2 — "setting" is the builder's word for two controls the reader knows only by their labels ("A hit earned at least", "Cast members with at least"). It reads as a third thing. Appears in four strings. — app.js:362; app.js:409; index.html:94; index.html:127 — "18 cast members have no hit at $100 million." / "No movie that earned $1 billion or more has two or more cast members with 10 or more episodes." / key: "Movie you searched for that earned under $100 million" (the hollow circle is the one movie the search named, logic.js:314; "not counted" says nothing a reader can use; fill the amount with the existing `setting-words` span) / lists note: "The Cast members with at least choice changes only the drawing. Regulars have 10 or more episodes."  Principle 1, 4, 26 (index.html:127 also says "above").

5. P2 — "Select a circle for details." Cast members are green cubes (squares in the key); only movies are circles. A reader looks for a circle on a person. Appears in the hint, the empty details card and on every input. — app.js:544, app.js:605-606, 12-scripts captures — "Select a cast member or movie for details." Same replacement in app.js:544.

6. P2 — "All cubes are the same size." "Cube" is a builder word; the key mark is a square, the reader sees a shaded block. Also "starting zoom" names no control. — index.html:104 (capture 07-sookie-selected-390) — "The three circles match the drawing after Reset view. Every cast member is drawn the same size."

7. P2 — The summary above the drawing is four sentences, about 60 words, and takes six lines at 390 px (summary spans y 311-409 of a 405 px stage; capture 06). Its first sentence repeats the key's lead ("A line joins each movie to every cast member in it."), and "The lists have the same information." is already the link's job. Full text is earned by the screen-reader description only. — app.js:350-364, index.html:50 (captures 06, 09) — visible: "26 cast members and 75 movies. 5 movies have two or more cast members." plus the left-out sentence from item 3, then the link. Keep the long sentence as `aria-describedby` text only (hidden span). Principle 18, 25.

8. P2 — Two instructions for one fault: "The drawing stopped. Reload the page to draw it again." and a button "Try again" that rebuilds without reloading. Reader chooses between them. — app.js:639, index.html:65 (capture 12-context-lost-390) — "The drawing stopped. Select Try again to draw it again. If it stops again, reload the page." Button text stays "Try again" (verb phrase, two words). After the third rebuild (app.js:22 `MAX_REBUILDS`) the button should go and the sentence read "The drawing stopped. Reload the page to draw it again. The lists below still work."

9. P2 — The "Go to a cast member" select opens on a blank first option and stays blank when a movie is selected (captures 07, 08, 12-context-lost). A native picker on Android Chrome and iOS Safari shows an empty row. — app.js:457-458 — first option text "No cast member selected" (value "").

10. P2 — The key's sizes lead with two sentences that say the same thing: "A bigger movie circle means more worldwide box office." and the caption "Movie circle size is worldwide box office". — index.html:90 and 96 — delete the first sentence of the lead's second half; lead becomes "A line joins each movie to every cast member in it." Caption stays.

11. P2 — The lists heading "Lists: the same data as text" uses a colon-then-reveal device and "data"; it is not the name the jump link uses ("Go to the regular and guest lists"). — index.html:126 — "Regular and guest lists". The sentence under it (index.html:127) is replaced per item 4.

### P3

12. P3 — "Hold Ctrl or Cmd and scroll to zoom." abbreviations. — app.js:606 — "Hold Control or Command and scroll to zoom." Principle 15. On touch-capable Windows laptops the coarse-pointer check decides the line; Control vs Command is also platform: cross-seat, Eng may detect Mac for "Command".

13. P3 — Switch labels. "Scroll to zoom" on a mouse reads as an instruction, not a state, and sits in the row with "Zoom in" and "Zoom out". It must say what it does when on and the page's own label elsewhere must match (the hint says "Scroll to zoom." when on). Keep as is if the check mark is visible (capture 08 shows it on the long switch; the short switch needs the same). Better on-state wording: mouse "Scroll zooms the drawing"; touch "Drag turns the drawing". The hint then reads "Drag to turn the view. Scroll to zoom." Principle 8, 19. Lead may keep the constraint's verbatim "Drag to turn the view" for touch; I rule that "Scroll to zoom" is acceptable and this item is polish.

14. P3 — The status sentence combining the two controls lists episodes first, box office second, while the controls above are in the other order (box office, then episodes). "Showing cast members with 10 or more episodes and movies that earned $100 million or more worldwide." Fine in itself; the mismatch costs a second read. — app.js:333 — "Showing movies that earned $100 million or more worldwide and cast members with 10 or more episodes." Or swap the two controls (cross-seat: layout). The lists' own "Showing movies that earned $100 million or more worldwide." keeps the same opening, which is good.

15. P3 — noscript names "circles" that join cast members to movies; cubes again. — index.html:20 — "Turn on JavaScript to see the cast lists and the drawing that joins cast members to movies."

16. P3 — "Go to a cast member" label under a control that selects, not navigates; "Go to" elsewhere means jump to a page section. — index.html:109 — "Show a cast member". Verb phrase, same vocabulary as "Show 40 more cast members".

## Checked and fine

- "Show 40 more cast members" (app.js:352) plural helper gives "Show 1 more cast member" and the button hides at zero; "Turn left", "Turn right", "Tilt up", "Tilt down", "Try again", "Zoom in", "Zoom out", "Reset view", "Close details": verb first, two to three words, no articles.
- Empty states 08-none-shared and 12-no-drawing: each says what is missing and offers the next step ("Show 5 or more episodes", "Show $500 million or more"); no apology.
- Fallback "The drawing cannot be shown in this browser. The lists below show the same cast members and movies." with its link: plain, no blame.
- Search label "Find a character, actor or movie" (lead's): accepted; it matches what the field does.
- "Movie under the setting, not counted": ruled in item 4.
- Accessible names read from the DOM: stage "Cast members and the movies they appeared in" (group), key "Key", selects have visible labels, buttons carry their visible text, card buttons "{title}, show its cast members" and "{lead}, show their movies".

## Glossary

| Concept | One name | Builder word it replaces | Where |
|---|---|---|---|
| A person drawn | cast member | node, cube, body | key, summary, hint, card, select |
| A movie drawn | movie (drawn as a circle) | sphere, ring, hollow | key, summary, card |
| A movie at or above the amount | hit | candidate | status, columns, summary |
| The two controls above the drawing | by their labels, "A hit earned at least" and "Cast members with at least"; never "setting" | setting, bar, eps | status, empty states, key |
| Returning to the starting position | Reset view | starting zoom, fit | key, button |
| A cast member with no hit | "no hit at $100 million" | leftOut, "no movie at this setting" | summary |
| The text version | "regular and guest lists" | "Lists: the same data as text" | link, heading |
| The mark you act on | "cast member or movie" | circle (for both) | hint, empty card |

## Counts

P1: 3. P2: 8 (items 4 to 11). P3: 5 (items 12 to 16).
