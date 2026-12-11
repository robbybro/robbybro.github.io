# Fix list after round one on the 3D drawing (lead, 2026-12-10)

Round one on `c1004fe..e06ad9a`: 6 P1 (ux 2, content 3, eng 1, security 0), 17 P2 (ux 6, content 8, eng 3, security 0). Every P1 came with a capture, a line number or a reproduced input. Readers: ux-researcher.md, content-designer.md, security.md, eng.md. Each row is tagged with its seat. Strings from the content designer's file are verbatim; where a row here moves something, this file decides the place and the content designer's file decides the words.

## Fix now

| # | Fix | Seat |
|---|---|---|
| G1 | The details sit directly under the stage's hint row, above the buttons and the key, at every width. Nothing selected = one line, no reserved blank space, and that sentence appears once on the page. Something selected = its name is the first line, so a wrong pick is visible at once. A second tap on the same spot selects the next body within the tap radius. | ux P1-1, ux 8, ux 12 |
| G2 | A switch in the button row: "Show movie titles" (label constant, `aria-pressed`, visible check mark; lead-composed, for content review). On: movie titles are placed first, biggest box office first; cast names are placed after them with what room is left, except the selected cast member, who is always named. Off (default): today's order. Report titles shown at 390 px and 1280 px with it on. | ux P1-2 |
| G3 | Every P1 and P2 replacement string in content-designer.md, items 1 to 11, verbatim, including: the touch hint with the switch off (no "Pinch to zoom"), the counts sentences (one denominator; "N more cast members have no hit at {amount}"), the no-hit link that lands on `#zero` when all are regulars and no link when guests are among them, "setting" replaced, "Select a cast member or movie for details.", the key sentences, the shortened summary, the stopped-drawing message, the select's first option, the key lead, the lists heading. Content P3 items 12, 15 and 16 too. | content 1–11, 12, 15, 16; ux 3, ux 6 |
| G4 | Above the stage: the two selects (side by side from 900 px wide), the status sentence, the shortened summary. The link to the lists moves below the stage. | ux 10, ux 11, content 7 |
| G5 | The largest movie drawn always carries a label with its amount ("Avengers: Endgame, $2.9 billion"; format lead-composed), placed right after the selected body's labels, so size can be read on the stage without scrolling to the key. | ux 4 |
| G6 | A movie title never lies over a sphere that is not its own (cast names still may, with the halo). Tests count title-over-sphere at the Reset view and with Sookie St. James selected, at both widths. No leader lines. | ux 5 (accepted in part) |
| G7 | When the drawing has stopped or cannot be shown, the switch and the zoom, turn and tilt buttons are `disabled` and the hint row shows the state's message, not a drag instruction. | ux 7, content 8 |
| G8 | "Only movies with two or more cast members" is judged on the cast members actually drawn (after the cap). Test at `?bar=25&eps=1` with the cap active: every drawn movie has two or more drawn cast members. | eng P1 |
| G9 | "Show 40 more" and resize: no press over 300 ms of handler time at 4 times CPU throttle at `?bar=25&eps=1` through all twelve presses (measure and report; lay out only what was added, or replace `discClashes` with a spatial grid). A resize or rotation keeps the reader's turn, tilt and zoom. | eng 2, eng 8 |
| G10 | The label placer and its tests model a cube as its projected outline (a hexagon), and the "no label over a cube, label within 4 px of its body" tests run at turned and tilted views, not only the Reset view. | eng 3 |
| G11 | The browser size test measures drawn pixels (from a Playwright screenshot of the stage, not `inspect().r`): a mutation that halves the drawn radius must fail it. | eng 4 |
| G12 | A selection that a filter removes also leaves the address; the rebuild counter resets after a successful rebuild has stayed up; `matchMedia` listener guarded so the lists render on a browser without `addEventListener` there; a press that moves less than the tap slop does not turn the view; search folds ø, đ, ł, ß. | eng 6, 7, 9, 11, 12 |
| G13 | `07-sookie-selected-1280.png` shows a stage about 688 px wide with labels clipped at both edges. Reproduce at 1280 px; if it is a real state (the stage width changing on selection), fix it; if it was a stale capture, say so. | ux 9 |

## Not fixing (dispositions)

| Finding | Disposition |
|---|---|
| Leader lines from labels to bodies (ux 5, second half) | Rejected: labels are flush to their body (4 px rule); G6 removes the title-over-sphere cases. |
| The key follows the live zoom (eng 5) | Punt: the key states that it matches the Reset view (content 6). |
| Label element churn while turning (eng 10); three.js loads on every visit, 430 KB on the wire (eng 13); `layoutScene` is one 300-line function (eng 14) | Punt: P3, no reader error shown; recorded. |
| Switch label "Scroll to zoom" on a mouse; order of the two halves of the status sentence (content 13, 14) | Punt: P3. |
| No provenance attestation for three; no runtime integrity on vendored modules; GitHub Pages headers (security P3s) | Accepted, recorded. |
