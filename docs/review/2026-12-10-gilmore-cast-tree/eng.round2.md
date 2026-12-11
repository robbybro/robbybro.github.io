---
seat: staff-engineer
agent: eng (fresh instance, read-only)
round: 2
date: 2026-12-10
commit: e06ad9a (read from a git archive in a scratch folder; TMDB not called)
---

# Round two, engineering seat: claims falsified or off-question

**NOT TRUE: 14.  OFF-QUESTION: 2, 4, 5, 10, 11, 13, 15, 16, 17, 18, 19, 20.**
Claims 1, 3, 6, 7, 8, 9, 12 were tried and stand (evidence below). Nothing else was marked.

## NOT TRUE

**14. The capture is a crop, not a 688 px stage.**
- `tests/capture.js:222` shoots `07-sookie-selected-1280` with target `#drawing`, the whole section, via `page.locator("#drawing").screenshot` (capture.js:82). The section is 688 px wide: `main` is 720 px (`style.css:60`) minus 2 x 16 px padding (`style.css:61-62`).
- The stage at 1280 is 880 px and centered on that column, overflowing it by 96 px each side (`style.css:357`). The element screenshot crops the overflow, which is the clipping at both edges.
- `captures/evidence.json` records `stageBox.width = 880` at 1280, the stage as the page lays it out. `01-reset-1280-a.png` is 880 x 641 (target `#stage`, capture.js:150); `07-sookie-selected-1280.png` and `07-kirk-selected-1280.png` are both 688 px wide (target `#drawing`, capture.js:241).
- So no stage-width change on selection exists. G13 in `fix-list.md` can close as a capture artifact.
- Side note: `build.md` D14 says the stage is 688 px at 1280, which contradicts `style.css:357` at this commit. The build record is stale; the CSS is right.

## OFF-QUESTION for the engineering seat (verified only where noted)

- **2:** where the details panel sits is UX layout. Code fact verified: `select()` (app.js:562-569) neither scrolls nor focuses the details; `renderDetails` only rewrites the aria-live body. The "about 600 px" figure was not re-measured.
- **4:** whether the reader can reconcile the numbers is a content question. Counts reproduced at `bar=100&eps=1`: 40 drawn, `total` 364 (with a hit), `leftOut` 330, 694 in scope (364 + 330). The sentences are app.js:358 and :362. The 694 is never shown.
- **5:** "owner's ask not met" is a product call. Facts match `evidence.json` at 390: 2 titles labelled; movie diameters 3.97 px ($100 million key disc) to 21.6 px (Endgame).
- **10, 11, 13:** key placement, label-to-body pairing and tap ambiguity are UX. Code fact for 13: `PICK_REACH` is 22 (logic.js:29) and `pickBody` takes the nearest center, deterministic.
- **15, 16, 17, 18, 19, 20:** wording, owned by the content designer.
  - 15: the hint string is at app.js:544 and :607; `build.md` D2 shows it was kept knowingly.
  - 17: the summary and the key's lead sentence (index.html:99) do repeat.
  - 18: `onLost` text (app.js:639) and the `note-again` button wired to `rebuild` (app.js:804) do contradict each other.
  - 19: the picker's first option is blank (app.js:456).
  - 20: both strings are at index.html:104.

## Standing after attempts to falsify (in scope)

**1. Stands. Reproduced** (`logic.drawingSet` on the real data, one batch of 40, shared-only on):

| Input | Movies drawn | Movies with exactly one drawn cast member |
|---|---|---|
| `bar=25&eps=1` | 176 | 115 |
| `bar=100&eps=1` | 107 | 61 |

- Cause: `castOf`, and so `kept()` (logic.js:249-259), is computed from every cast member with a hit, before the search filter (logic.js:268) and the cap (logic.js:283). A movie shared with a cast member past the 40 is kept and drawn with one cast member.
- At `bar=100&eps=10`, with no cap active, the count is 0, so the bug appears only when the cap bites.

**3. Stands.** The hint says "Pinch to zoom." regardless of the switch (app.js:606). With the switch off, `touch-action: auto` (style.css:122) and `controls.enabled = false` for touch (stage.js:501) mean a pinch goes to the browser, which zooms the page. The viewport meta (index.html:6) allows it.

**6. Stands.** `leftOut = inScope - withHits` (logic.js:328) counts guests with no hit once `eps` is under 10. `renderLists` shows only regulars in the "no hits" group (app.js:222) and guests only with a hit (app.js:211). At `bar=100&eps=1`, 330 - 18 regulars = 312 guests are counted and appear in no list. The link is `#lists`, the top (index.html:23 summary).

**7. Stands. Reproduced in node (no browser, no throttle).**
- `layoutScene` loops every group on every call (logic.js:655), and `renderDrawing` calls it from "Show more" (app.js:835-838), from every option change and from `onResize` (app.js:636). There is no debounce on the `ResizeObserver` (stage.js:547).
- `drawingSet` costs 1-3 ms. `layoutScene` at 880 x 640, `bar=25&eps=1`:

| Batches (cast drawn) | Bodies | `layoutScene` |
|---|---|---|
| 1 (40) | 468 | 25 ms |
| 5 (200) | 1146 | 174 ms |
| 9 (360) | 1432 | 532 ms |
| 12 (480) | 1602 | 999 ms |
| 13 (494, all) | 1619 | 1070 ms |

- "About 0.9 s per press" is true only for the last presses of the largest set. Press 1 to 2 costs about 40 ms.
- The 2.8 s at 4 x CPU throttle is browser-measured and not reproduced here.

**8. Stands. Mechanism confirmed; magnitudes differ because of text widths.**
- `placeLabels` models a cube as an ellipse of its `rx`/`ry` (`onACube`, logic.js:905-911) and sits labels flush on its bounding box (`flushPlaces`, logic.js:467), so a hexagonal silhouette leaves gaps and lets labels into corners.
- `page.test.js` `boxGap` (lines 98-106) uses the same ellipse model.
- `checkLabels` is called only at the starting view and after zoom (page.test.js:848, 1030, 1060, 1071, 1079). The turn and tilt tests (lines 1300-1311) check only angles. The `logic.test.js` placer tests use synthetic bodies.
- Probe (`/tmp/claude-501/probe/p8b.js`): the real layout at 880 x 640, `bar=100&eps=10`, labels placed by the real `placeLabels` with a stand-in text width, scored against the true projected cube silhouette over 11 azimuths x 9 tilts.
  - Max gap from a cube name to its own cube: 5.64 px.
  - Max label penetration into another cube's silhouette: 8.7 px (a movie title).
  - A cube-name-only run gave 2.5 px penetration.
  - The round-one figure of 4.6 px was not reproduced, because my text widths are guesses. The direction and mechanism hold.

**9. Stands.**
- `inspect().r = body.r * camera.zoom` (stage.js:600), with `body.r` the layout's own number, not a rendered size.
- The size test asserts that value against `rMax * sqrt(rev / max)` (page.test.js:907-914). The key discs come from `logic.movieRadius` (app.js:447). A change at `dummy.scale.setScalar(...)` (stage.js:151), halving the drawn sphere, fails nothing.
- No test reads canvas pixels. A grep for `getImageData|readPixels|toDataURL|screenshot` in the tests finds only `shot()` (a file dump) and a source-ban regex (logic.test.js:742). `capture.js` compares a canvas to itself after reload.

**12. Stands.** On `onLost` the buttons are neither disabled nor re-labelled. `act()` just returns on `stageLost` (app.js:585) and `onView` is no longer called, so they stay as last set.

## Commands run

- `node --test gg-e06/artifacts/gilmore-cast/tests/logic.test.js` from the scratch copy: tests 46, pass 46, fail 0, skipped 0.
- `tests/page.test.js` needs Playwright and a served page; not run in this sandbox.
- Probes: `/tmp/claude-501/probe/p1.js` (claims 1, 4), `p7b.js` (claim 7), `p8b.js` (claim 8).

Checked and found clean this round: the `drawingSet` ordering of search, shared filter and cap against the claim text; the `leftOut` definition; `cubeExtent` against the stage's cube rotation (same 35 degrees and axes); the stage's own `ResizeObserver` path (fires `onResize` only when the size changed).
