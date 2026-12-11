---
seat: content-designer
agent: claude-sonnet-5-5
round: 2
date: 2026-12-10
---

# Round two: content designer (commit e06ad9a)

## NOT TRUE

None. Every claim inside my domain holds against the strings at e06ad9a. Checked:

- 1: `logic.js` `kept()` reads `castOf`, built from all `entries` before the cap (`drawn = candidates.slice(0, BATCH * batches)`). Sharedness is judged before the cap.
- 3: the hint is `app.js:606` "Pinch to zoom." `style.css:121` sets `touch-action: auto`. `stage.js` has no pinch, touch or gesture handling (grep finds none). With the switch on (`touch-action: none`) nothing zooms either.
- 4: `logic.js` `total` is `candidates.length`, hit holders only. `leftOut` is `inScope - withHits`. `app.js:358` and `app.js:362` print both with no link between them.
- 6: `app.js:362` "... no movie at this setting." is followed by `index.html:50` `href="#lists"`. `app.js:722-723` gives a guest with no hit no row.
- 15: `app.js:544` and `app.js:607` "Select a circle for details."; `index.html:102` calls cast members cubes.
- 16: "setting" appears at `app.js:362`, `index.html:94` and `index.html:127`, for the dollar control, the episode control and both together.
- 17: the `app.js:352-354` sentence is about 38 words and the extra sentences add about 20 more. It overlaps `index.html:90`.
- 18: `app.js:639` says to reload. `app.js:804` wires "Try again" to `rebuild`, which does not reload.
- 19: `app.js:456` makes `el("option", "", "")` the first option of `#go-to`.
- 20: `index.html:102` "All cubes are the same size." and "starting zoom". No control carries that name; the button is "Reset view".

## OFF-QUESTION for my seat (layout, targets, engineering, test design, capture evidence)

- 2: scroll and focus after a tap (UX researcher)
- 5: how many titles and how large the movies show (UX researcher)
- 7: handler time and re-layout (Eng)
- 8: label placement, ellipse model (Eng and UX researcher)
- 9: test design (Eng)
- 10: key position and 4 px disc (UX researcher). The key's wording is mine and is not at issue.
- 11: label and body pairing (UX researcher)
- 12: look of the stopped state (UX researcher). The stopped-state words, claim 18, are mine.
- 13: tap radius (UX researcher)
- 14: capture width (UX researcher)
