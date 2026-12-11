---
seat: ux-researcher
agent: hatch-ux-researcher
round: 1
date: 2026-12-10
recorded_by: lead (the seat returned its text; saved verbatim)
---

**Counts: P1 2, P2 6, P3 3.**

**Captures read:** 14-1280-light-first-screen, 14-1280-dark, 01-reset-1280-a, 01-reset-390-a, 06-first-screen-390-switch-off and -on, 07-sookie-selected-390 and -1280, 09-eps-1-390, 11-size-key-390, 12-context-lost-390, 13-390-greyscale, evidence.json. Source read: logic.js (movieRadius, pickBody, PICK_REACH), style.css (.stage), app.js (select, scrollIntoView sites).

**Platform status:** Every finding is **verified** on desktop Chromium at 390 and 1280 px in the captures. Android Chrome and iOS Safari behaviour, touch and the pinch gesture is **reasoned** from touch-action rules, and **unverified on hardware**. Standalone iOS safe-area behaviour is unverified.

**P1**
1. P1 — At 390 px the tap result is off screen. In 07-sookie-selected-390 the stage spans y 340–740 and the details panel starts at y about 1340. That is about 600 px below the stage, under the buttons, the key and the "Go to a cast member" select. Only 3 of Sookie's 14 movies get titles on the stage. `select()` in app.js never scrolls to or focuses the panel, and the `aria-live` region is below the fold. A tap shows a ring and nothing readable. Violates principle 1 (visible feedback) and Tufte direct labelling. Smallest fix: on a touch-sized layout, move the details panel directly under the stage and above the buttons and key, or add a one-line selected-name strip in the stage hint row with a "See all 14 movies" link to the panel.
2. P1 — On a phone at Reset, the owner's ask ("see the actual movies") is not met. 2 of 75 titles are shown (evidence.json), the smallest movie is 4 px across, the largest is 22 px, and cubes are 9 px (06-first-screen-390). The reader sees 26 names and unlabelled specks, so the answer to "what movies?" needs a tap per person. The build discloses this honestly; the size encoding is not what is wrong. Smallest fix: add a "Show movie titles" toggle or button beside Zoom in that trades the cast names for movie titles. Or open the phone starting view already centred on the top cluster (Sookie, Kirk, Hanlin) at zoom 1 with the other cast members off-screen. Or let a tap on a cast name pick the person and then fill the strip from finding 1.

**P2**
3. P2 — The hint under the stage says "Dragging scrolls the page. Pinch to zoom. Select a circle for details." (06-switch-off-390). With `touch-action: auto` on the canvas (style.css .stage), reasoned behaviour on Android Chrome and iOS Safari is that a two-finger pinch goes to page zoom, not the stage; build.md says pinch is untested. A hint that may be false is a control that lies. Fix: test on hardware; until then say "Turn on Drag to zoom with your fingers", or drop "Pinch to zoom" when the switch is off.
4. P2 — The size key is about 800 px below the stage at 390 px (11-size-key-390, y about 1030–1100). The key's $100 million circle is 4 px, near invisible. The honesty is real: evidence.json measures key 3.97 px against Tammy 3.98 px, and `movieRadius` has no floor with area proportional to box office. But the reader reads size on the stage and must scroll to decode it. Smallest fix: put one line in the stage hint row, "Circle area = worldwide box office", and show the largest drawn movie labelled (Avengers: Endgame, $2.9 billion) beside the stage. A tiny key dot is acceptable once the biggest one is labelled on the mark.
5. P2 — Label-to-body pairing fails in dense spots. At 1280 px (01-reset-1280-a) "Avengers: Infinity War" and "Avengers: Endgame" sit beside two touching giant circles with no leader, and "Guardians of the Galaxy" lies over a circle. At 390 px "Spy" and "The Kid" float in the Sookie cluster. With Sookie selected (07-sookie-selected-1280), "Guardians of the Galaxy", "Charlie's Angels: Full Throttle" and "Cheaper by the Dozen" print over circles and lines. The "0 over a cube / 0 label overlaps" tests do not cover label over sphere or line. Fix: a hairline leader from a label to its body when it sits more than about 6 px away or overlaps another body, and count label-over-sphere in the tests.
6. P2 — The summary says "A drawing of 26 cast members… 18 cast members have no movie at this setting." The capture shows most of the 26 with at least one movie circle, so the 18 cannot be inside the 26, and the page never says which group they belong to (Tufte lie factor, sums that do not add up). At 1 episode it reads "40 cast members… 330 have no movie" with 364 total; 364 − 40 is 324, not 330. Fix: write "N of M cast members with at least E episodes have a hit" with the same denominator in both numbers. I could not verify the counting rule from the captures, so the content designer or Eng should confirm.
7. P2 — The fallback shows dead controls. In 12-context-lost-390 the stage says "The drawing stopped. Reload the page", but the page still shows the switch, Zoom in/out, Turn and Tilt buttons (look live), the hint "Drag to turn the view", and the key and details. Principle 8, controls that look clickable and aren't. Fix: disable those buttons, with `disabled` and an explanation, or hide them while the stage is stopped. The same applies to the no-drawing state, though I did not open 12-no-drawing.
8. P2 — Tap radius. `PICK_REACH` is 22 px (logic.js:29), so a 44 px region is acceptable on the 9 px cubes and 4 px movies, and the nearest body wins. In dense clusters (Sookie, Hanlin at 390) several bodies sit within 22 px and the tap picks by nearest, so the reader cannot tell which will be selected. The ring then shows what was picked (verified in 07-sookie-selected-390). Fix: after a tap, name the pick in the strip from finding 1 so a wrong pick is visible, and let a second tap on the same spot cycle to the next body within the radius.
9. P2 — The selected view in 07-sookie-selected-1280 shows a different layout (about 688 px wide, stage clipped at both edges, "d in Manhattan" cut). The file is named 1280. It is either a wrong-width capture or a real layout at some width. I am treating it as stale until the Lead recaptures. Do not take it as evidence of a layout bug yet.

**P3**
10. P3 — The first-screen summary is 4–5 lines at 1280 px and 7–9 lines at 390 px (09-eps-1-390). It states the filter, the drawing counts, the jump link and "The lists have the same information" in one block and pushes the stage past the fold at 1 episode. Fix: keep the filter sentence and the counts; move the list link to after the stage.
11. P3 — The two selects stack full width on desktop (14-1280 light first screen, y 134–260) and push the stage to y 355 of 900. Fix: place them side by side at 1280 px.
12. P3 — The details placeholder reserves 7 rem blank (`.details-body min-height`), and "Select a circle for details" appears twice (stage hint and under "Go to a cast member"). Fix: drop one.

**Checked and holding**
- Size encoding is honest: radius ∝ √revenue, so area ∝ box office, no floor, one scale at every setting, key measured against Tammy. That passes lie factor 1 and principle 19, area coding aside.
- Cast labels are bold and movie labels plain, a good smallest-effective-difference separation.
- Greyscale (13-390-greyscale): cube vs sphere keeps the two kinds apart by shape, so meaning is not colour-alone.
- Dark (14-1280-dark) is readable, lines and labels are visible, and the hollow "under the setting" marker holds.
- The focus ring appears on the stage when dragging is on (06-switch-on).
- Cast names show for all 26 at both widths, a requirement met.

**Cross-seat:** none.

**Fix first:** 1, 2, 3. The detail panel off screen and the untitled movies make the owner's ask fail on the phone, which is where he reads. The pinch hint may be false and is cheap to correct.
