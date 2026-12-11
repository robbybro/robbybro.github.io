---
seat: eng
agent: hatch-eng (fresh instance, no part in the build)
round: 1
date: 2026-12-10
range: c1004fe..e06ad9a, artifacts/gilmore-cast only (the range also carries 8 coffee-dialin refresh commits, not reviewed)
---

# Eng review, round 1: gilmore-cast drawing and label pass

Counts: P1 1, P2 3, P3 10.

## Findings

### P1

1. P1 — "Only movies with two or more cast members" draws movies that have one cast member whenever the 40-cast cap bites. `kept()` judges sharedness against everyone in the episode range (`castOf`, all 494 at 1 episode), then the cap keeps 40 of them, so a movie whose second cast member fell past the cap is drawn with one line. Reproduced in Chromium 149 at `?eps=1&bar=25`, switch on: the page says "A drawing of 40 cast members and 176 movies ... 61 movies have two or more cast members" (115 of the 176 have one drawn cast member). Same at $100 million / 1 episode: 107 movies, 61 single. Correct at the default and wherever 40 or fewer are in scope, which is the only place the tests look (`logic.test.js:392` uses default settings; `page.test.js:1422` the default). — `logic.js:257-259, 263, 283` — apply the shared test after the cap: choose the 40, then drop each movie with fewer than two drawn cast members, then drop cast members left with none (and rank the cap by shared hits when the switch is on, or "Show 40 more" will keep adding people whose only movies are not shared). Add the failing test first: `drawingSet({minRevenue: 25e6, minEpisodes: 1, sharedOnly: true})` must have `movies.every(m => m.cast.length >= 2)`.

### P2

2. P2 — "Show 40 more" re-lays out every group and the cost grows with the square of the cast count; the last presses freeze the page for seconds. Measured, Chromium 149 at 390 px, `?bar=25&eps=1`, handler time of each of 12 presses: 68, 89, 125, 176, 241, 328, 388, 490, 597, 743, 891, 931 ms; with CPU throttled 4x: 186, 259, 361, 513, 703, 904, 1144, 1431, 1780, 2181, 2580, 2781 ms (sum 14.8 s). Node, 13 groups: 1.13 s and 1.50 s (builder's 1.3 s confirmed), 1,619 bodies. Profile (`--cpu-prof`): `discClashes` 2,897 ms of ~3,150 ms (92%), `pack` 113 ms. It is the spiral scan testing every candidate spot against every placed disc (`pack` -> `discClashes(one, packed)`, O(spots x placed)). The same code runs on every container resize (`stage.js:547` -> `onResize` -> `renderDrawing(false)`, unthrottled) once more than one group is shown. Not measured on a phone (a phone is slower than a throttled laptop only by recall: unverified). Per-frame label placement is not the problem: `placeLabels` with 1,619 candidates is 2.6 ms (node), 0.1 ms zoomed in; the profiler over 20 turns at 13 groups shows JS idle apart from 19 ms in `free`. — `logic.js:567-572, 583-622` — put placed discs in a uniform grid keyed by `scanStep` (O(1) clash test); or, since earlier groups never move, keep the packed list from the previous call and lay out only the new group. Add a test with a time budget at 13 groups (for example under 300 ms in node) so a regression fails.

3. P2 — Labels lie over a cube and sit more than 4 px from their body once the view is turned or tilted; the build says "Met" and tests only azimuth 0. The placer and both test files treat a cube as an ellipse inscribed in its bounding box (`dx*dx + dy*dy < 1`), but a cube is a hexagon whose corners reach past that ellipse; the corner places are cut from the same box. Independent check (three.js `OrthographicCamera` and the real cube matrix, hull of the 8 projected corners, 72 views = 2 stage sizes x 6 azimuths x 3 tilts x 2 zooms at the default settings, placer fed real positions): 0 label-label overlaps in all 72; 0 over any cube and 2.3 px farthest at the starting view (matches the builder); at azimuth 0.6 or -0.6 rad / tilt 20 / zoom 1 and in 6 other views, 1 to 2 labels lie over a neighbour cube's corner by up to 4.6 px; at tilt 70 or azimuth 90 degrees the farthest label is 4.4 to 5.5 px from its cube (limit 4). The builder's tests (`page.test.js:75-82` `boxGap`, `logic.test.js:594`) use the same ellipse, so they cannot see it. — `logic.js:905-911` (`onACube`), `467-479` (`flushPlaces`) — pass the cube's projected hull (or at least `rx + ry` as a diamond-and-box test) to `placeLabels`, and add a browser test that turns to 35 degrees and tilts to 70 before `checkLabels`.

4. P2 — The browser test for size cannot fail on a drawing bug: it reads `inspect().r`, which is `body.r * camera.zoom` from the data record (`stage.js:600`), not what was drawn. Mutation on a scratch copy (stage.js:151 `setScalar(body.r)` -> `setScalar(body.r * 0.5)`, integrity value updated): "size: a movie's disc area...", "the drawing appears" and "a tap selects..." all passed (3 of 3). Today's rendering is right: measured from screenshot pixels at 1280 px, hardware GL, unoverlapped spheres: predicted vs measured diameter 64.00/64, 53.44/54, 39.56/40, 37.78/38, 34.68/35, 32.80/33 px at $500 million; 64/64, 53.44/54, 39.56/40 at $1 billion / 100 episodes. The logic-level break table (radius linear, floor) is real; the drawn-size half is unguarded (principle 20). — `stage.js:588-607`, `page.test.js:898` — have `inspect()` return the radius from the instance matrix (`meshes.movies.getMatrixAt(i)`), or add one pixel-measure test on the $1 billion / 100 episodes page (three isolated spheres, as above).

### P3

5. P3 — The size key matches the drawing only at the starting zoom (`renderKey` uses `layout.fit`, never the live zoom); the page says so in a sentence ("The three circles match the drawing at the starting zoom"). After one Zoom in press the $2 billion circle in the key is 1.5x too small. Ratios inside the drawing stay right (measured: r 216.0 / 180.4 / 133.5 px at 3.375x = 32 x 3.375 x sqrt ratio). — `app.js:445-452`, `index.html` key sentence — pass the current `camera.zoom` through `onView` and redraw the three discs (cap the largest at the key's box), or leave and accept.

6. P3 — A selection that a filter removes leaves its `#p<id>` or `#m<id>` in the address. Reproduced at 1280: `?eps=1#p17039` (Nick Offerman selected) then eps -> 10: details clear, `location.hash` still `#p17039`. `renderDrawing` nulls `state.selection` (line 342) and `render` re-writes the old hash (`writeUrl(window.location.hash)`, line 708). A shared link then sends the reader to the lists instead of the drawing. — `app.js:342, 705-709` — after nulling, call `writeUrl("")` when the hash is `#[pm]\d+`.

7. P3 — The rebuild counter never resets: three successful context restores in one tab's lifetime, days apart, and the fourth replaces the drawing with the text block for good (`rebuilds` is incremented in `rebuild()` and never cleared). The plan (T7.4) says "three rebuilds"; how often a phone loses the context when backgrounded is recalled, unverified, so P3. — `app.js:22, 284, 656-664` — reset `rebuilds` to 0 once a rebuilt stage has drawn and stayed up for, say, 30 s.

8. P3 — A resize or orientation change relayouts and throws away the reader's turn, tilt and zoom (`onResize` -> `renderDrawing(false)`); confirmed at 390 -> 844 wide with a cast member selected: turn -15 -> 0, zoom 1.5 -> 1, selection kept, not re-centred. Toggling the drag switch does not trigger it (hint height unchanged at 320, 360, 390, 430, 600, 700 px). A DPR change with no size change (window moved between screens) is not seen at all (`resize()` only runs from the size observer). — `app.js:636`, `stage.js:477-493, 547` — on a size change keep the view (`renderDrawing(true)` after relayout, or at least refocus the selection).

9. P3 — `window.matchMedia(...).addEventListener("change", ...)` at load (`app.js:862`) throws on a browser whose MediaQueryList only has `addListener` (Safari 13 and older, recalled, unverified); the throw happens before `show($("app"))`, so the lists would not render at all there. The old page had no `matchMedia`. — `app.js:286-287, 862` — wrap in `if (coarse.addEventListener)` else `addListener`, or drop the live update.

10. P3 — Label DOM churn: a label that has no place in one frame has its `div` removed and deleted from the pool (`stage.js:392-394`); one that returns builds a new `div` and spans. While turning, up to 150 nodes can be created and removed per frame. Measured JS is small at 390 px (27 labels), not measured on a phone. — `stage.js:367-372, 392-394` — hide (`hidden`) instead of remove, drop nodes only on `setScene`.

11. P3 — A mouse jitter under the 8 px tap slop both turns the view (OrbitControls rotates by any movement, 8 px = 5 degrees at 530 px high) and selects the body under it, so "a tap never moves the view" holds only for a motionless tap. — `stage.js:30, 509-520` — treat a pointerdown-to-up movement under the slop as a tap by restoring the azimuth and polar angle saved on pointerdown.

12. P3 — `fold()` strips combining marks only, so "soren" does not find "Søren Hellerup" (1 of 9 names/titles in the data with a character that survives folding; the others are symbols). — `logic.js:99-101` — add a map for ø, đ, ł, ß or use `localeCompare(..., {sensitivity: "base"})` for matching.

13. P3 — Every visit downloads and parses about 2.17 MB of unminified three.js (130 KB + 292 KB + 9 KB gzipped = about 430 KB on the wire), including when `app.js` has already decided not to draw (expired or broken data) and for a reader who never scrolls to the drawing. Known and recorded by the builder. — `index.html` module script — not now; if the page is slow on a phone, load `stage.js` when the drawing nears the screen, or vendor the min build and keep the unminified one as the reviewed source.

14. P3 — `layoutScene` is one 300-line function holding 14 tuned constants (`OPEN_STEPS`, `ROOM`, `TITLE_ROOM`, `SCAN_STEP`, ...) and nine nested closures that share mutable `packed`, `spheres`, `nameRoom`, `scale`; tuned to this data and to one font. A data refresh or another device's font changes the picture (the README admits it). Not a defect today. — `logic.js:526-830` — when next touched, split into pack / room / walk-clear modules with their own tests; principles 5, 6, 10.

## Questions asked, in order

### 1. Correctness of the math

| Check | Result |
|---|---|
| Independent count from `data/cast.js` (own script, not `drawingSet`), all 30 pairs, all groups shown | 30 of 30 match on cast members, movies, lines, shared movies and "left out" |
| Default ($100 million, 10 episodes) | 26 cast members, 75 movies, 80 lines, 5 shared; page: 102 bodies = 26 + 75 + 1 hollow (browser `inspect`) |
| $25 million, 1 episode | 494 cast members, 1,125 movies, 1,692 lines, 348 shared; first group 40 / 428 / 497 (468 bodies); after 12 presses 494 + 1,125 = 1,619 bodies (browser), 13th group is 14 people ("Show 14 more cast members") |
| $1 billion, 100 episodes | 2 cast members, 3 movies, 3 lines, 0 shared |
| Expected 2026-12-08 numbers at $100 million | McCarthy 14, Gunn 9, Graham 3, Bledel 1: independent count equals page logic equals expectations |
| Cap | 40 per group, `slice(0, 40 x batches)`; hard ceilings 2,000 / 10,000 / 150 never reached by real data (max 1,619 bodies, 1,692 lines) |
| Sphere radius, rendered | Pixel-measured diameters within 1 px of 2 x R_max x sqrt(revenue / 2.94 billion) x zoom (numbers in item 4); R_max 32 desktop, 24 phone; orthographic, so depth changes nothing; the 16 x 12 sphere mesh is at most 2% narrower than its radius (area 4%), not measured |
| `project()` vs three.js camera | 72 views x about 100 bodies: largest difference 1.2e-10 px; `cubeExtent` vs the true 8-corner hull: 3.6e-13 px |
| Key vs drawing | Matches at the starting zoom only (item 5); phone start measured 0.45 in the builder's run, my mock-font run 0.35 (font dependent, by design) |
| Determinism | Two layouts of the same input: identical JSON for default, 1, 3, 6 and 13 groups at both stage sizes; page loads identical (builder's capture) |
| Bodies hidden at the reset view, all 30 pairs, group 1, mock font widths | Desktop stage: 0 hidden in 24 of 30 pairs, worst 5 of 468 ($25 million, 1 episode). Phone stage: 0 hidden in 21 of 30, worst 10 of 468. Nothing crosses the stage edge. The builder did not recount these |
| Shared-only with the cap | Wrong: item 1 |

### 2. Label placement

| Check | Result |
|---|---|
| Overlaps between labels | 0 in 72 views (cell grid keeps a 2 px margin, conservative) |
| Over a cube / within 4 px | Met at the starting view (0; 2.3 px). Not met when turned or tilted: item 3 |
| Cost per camera change | 0.0 to 2.6 ms per `placeLabels` call (node, up to 1,619 candidates; limit 150 placed); browser profile at 13 groups: JS idle apart from about 1 ms per frame. Placement runs in the one rAF-coalesced frame and is not otherwise throttled; it does not need to be |
| Where the 1.3 s goes | Layout, not placement: `discClashes` 92% (item 2). A phone does not freeze on a turn; it can on "Show 40 more" 8 to 12, and on a resize while many groups are shown |

### 3. Input

| Check | Result |
|---|---|
| Touch, switch off | `onPointerDown` disables OrbitControls for touch; page scrolls (builder's test, passes 3 of 3 runs). OrbitControls' `pointercancel` handler runs unguarded and calls `releasePointerCapture` on a pointer never captured: no console message in any run |
| Drag released outside the window | No stuck drag: turn unchanged after moving with no button (my probe) |
| Wheel | Page scrolls unless Ctrl, Cmd or the switch is on; `enableZoom` is reset by each pointerdown and wheel, so no stale state; OrbitControls does not `preventDefault` when zoom is off |
| Tap vs drag | 8 px slop; item 11 |
| Label hit test | Boxes from the last frame; a label wins over the body under it; first box in priority order, labels never overlap |
| Keyboard | One tab stop; handler ignores events from buttons inside the stage; arrows, plus, minus, 0, Escape; no keyboard way to select a body on the stage itself (the select and the details buttons do it) |
| Selection and URL | Item 6; `#p`/`#m` validated digits-only (1 to 12) and checked against what is drawn; undrawn `#p<id>` scrolls to the lists row (to 13,065 px for a guest) by design |
| Search + selection | Each keystroke relayouts (`state.batches` reset to 1, so about 30 ms in node) and resets the view; one match selects and re-centres; no stuck state found |
| Shared-only + selection | Selection removed when its body goes; details clear (verified) |
| Pinch | Not driven by any test; OrbitControls `DOLLY_PAN` with pan off; unverified |

### 4. Lifecycle

| Check | Result |
|---|---|
| Render on demand | One `requestAnimationFrame` in `invalidate()`; `queued` cleared before `draw()` so a throw cannot wedge it; 0 frames idle (builder's test) |
| Resize / orientation | Item 8 |
| DPR cap | `min(dpr, 2)` and 4M buffer pixels; measured 390 x 405 css at DPR 3 renders, 0 console messages |
| Tab hidden / off screen | Remembered in `pending`, drawn on return; both visibility and IntersectionObserver paths covered by the builder's tests |
| Context lost, Try again | `preventDefault`, note, rebuild keeps the view; three rebuilds only (item 7); the old canvas's context is not force-lost on rebuild (at most 4 live contexts, below any browser limit) |
| three.js fails to load | Lists render in every case the builder tested (missing, altered, unparseable, throws): yes; text block shown |
| Disposal on relayout | `clearScene`: material and geometry disposed, `InstancedMesh.dispose()` fires the renderer's attribute cleanup (checked in the vendored `onInstancedMeshDispose`); shared sphere and box kept and disposed at `dispose()`; label nodes pooled by key and removed. No leak found by reading; not measured with `renderer.info` |

### 5. Earlier page

Lists, the four expected numbers, the selects in place of the radio grid and `bar=` in the address all pass (browser tests 48 of 48, three runs; independent counts above). The "lists note", the 10-episode split and "Include guests" are unchanged.

### 6. Platforms

| Platform | Status |
|---|---|
| Chromium 149 on macOS, hardware GL, desktop mouse, emulated touch at 390 | Verified (test suite 3 runs x 48; my probes) |
| Android Chrome | Unverified on hardware. Reasoned: pointer events and `touch-action` with `overflow: hidden` on `.stage` rely on the intersection rule; `svh` has a 360 px fallback; soft keyboard does not change `svh` |
| iOS Safari | Unverified. Reasoned: `touch-action: none` and pointer events (iOS 13+, recalled), `svh` (15.4+, fallback present), `inset:` used on three drawing rules (`style.css:125, 126, 130`; Safari before 14.1 lacks it, recalled), module script with `integrity` (support recalled, unverified; the browser applying or ignoring it both leave the page working), page pinch vs `touch-action: none` on a pinch (unverified), WebGL context loss when backgrounded (recalled, item 7) |
| Firefox | Unverified. `paint-order` with `-webkit-text-stroke` on HTML text (text-shadow is the fallback), wheel `deltaMode` lines under Ctrl-zoom: recalled, unverified |
| Desktop Safari | Unverified. Trackpad pinch arrives as ctrl-wheel (handled) but may also zoom the page (unverified) |

### 7. Tests

Run results are below. What the 46 and 48 do not cover: shared-only under the cap (item 1); labels against a cube's real outline and at any azimuth other than 0 (item 3); layout time (item 2); the drawn size (item 4); pinch; pointer cancel mid-drag with the switch on; the rebuild counter over a long session; a stale address after a filter removes the selection (item 6); resize and orientation behaviour (item 8); `fold` on non-decomposing letters (item 12). `inspect()` is read-only and exposes positions and label boxes only, but it is the single source for the size test (item 4) and `GilmoreCastPage.attach` is a writable global (CSP keeps foreign script out; no finding). Flakiness: 3 full runs, 144 of 144 browser tests passed; the builder's earlier one-off (touch drag started below the fold) is fixed by scrolling the button into view first. The mutation table in `build.md` is credible for the logic tests; the label-over-cube break passes because both sides use the same ellipse.

### 8. Scope drift against `lead.resolutions.md` and the deviations list

| Row | Drift |
|---|---|
| 13 (labels) | Built: all 26 named at both widths, 47 of 75 titles at 1280 px (63%), 2 of 75 at 390 px; selecting Sookie St. James titles 14 of 14 at 1280 and 3 of 14 at 390. Builder says so. The phone default is a 0.45 zoom with 9 px cubes and a 22 px largest movie: owner item 4 ("the movie titles are on the page") is met on desktop only (cross-seat: ux) |
| 6 (search) | Matches character, actor, title as written; the drawing keeps matches only |
| 7 (episode filter scope) | Lists untouched, as written |
| 9 (caps) | 40 / 2,000 / 10,000 / 150 asserted twice; the 40-cap breaks the shared-only meaning (item 1), not the row |
| 10 (no layout library) | Four vendored files; a hand-written layout (item 14) |
| 12 (software rendering) | `failIfMajorPerformanceCaveat: true`, no override; tests use GPU flags |
| Narrowings the builder logged (D1 to D14, F1 to F4) | Read; D5 (hollow movie drawn) and D11 (ribbons for lines) are widenings of UX scope with reasons; none changes a decision of the owner |

## Dependencies (question 7 of the checklist): three.js 0.187.0 (vendored, 4 files)

| Item | Value (fetched 2026-12-10 from api.github.com and api.npmjs.org) |
|---|---|
| Last release | r187, 2026-10-30; r186 2026-09-24; r185 2026-07-01; r184 2026-04-16 (about every 5 to 10 weeks); last push 2026-12-10 |
| Maintainer | `mrdoob/three.js` is a user-owned repository (owner login `mrdoob`), with more than one committer per `build.md` (mrdoob, mugen87); not an organisation, not one person |
| Adoption | 120,849 stars; 41,679,263 npm downloads, week 2026-12-03 to 2026-12-09; 408 open issues |
| Peer ranges | None (no React; no build tool) |
| Cost of being stranded | One file (`stage.js`) imports 18 names plus `OrbitControls`; `logic.js` and `app.js` import nothing |
| Gate | Passes. Pinned copy means a new release or advisory needs a human (documented procedure, no scheduled job): cross-seat, ciso |

## Operability

Deploy is the `git-push` job after commit (live at 6:38pm for the label pass per `build.md`); rollback is `git revert` of `e06ad9a` then `ab4824c`, which restores the radio-grid page; no server, no logs, no state; nothing prints on success and nothing needs to; Robby re-runs the tests from the mini only (Chromium needs the sandbox off). The browser suite is ordered by 58 s of wall clock and needs `PLAYWRIGHT_PATH`; the README says so.

## Test commands run

| Command | Count |
|---|---|
| `python3 -m unittest discover -s artifacts/gilmore-cast/tests` | 61 ran, 61 passed |
| `node --test artifacts/gilmore-cast/tests/logic.test.js` | 46 ran, 46 passed, 0 skipped |
| `PLAYWRIGHT_PATH=/Users/robby/.npm/_npx/e41f203b7505f1fb/node_modules/playwright node --test artifacts/gilmore-cast/tests/page.test.js`, in the command sandbox | Did not start: Chromium `FATAL ... bootstrap_check_in ... Permission denied (1100)` (sandbox, not the page) |
| The same, sandbox off (permission gate approved), three runs | 48 ran, 48 passed, 0 failed, 0 skipped, each run (about 58 s) |
| Own probes, not committed, in `/tmp/claude-501/eng-probe` | independent count (30 pairs), layout timing and `--cpu-prof`, `placeLabels` timing, three.js projection and hull check (72 views), pixel measurement of rendered spheres, stale-hash, CPU-throttled "Show more", orientation, drag release, shared-only reproduction, one mutation run on a scratch copy of the artifact |
| TMDB API / `model/fetch.py` | Not called |

## Checked and found clean

Independent counts for all 30 setting pairs; sphere sizes in pixels at 1x and 3.4x; `project()` and `cubeExtent` against three.js; determinism; the four 2026-12-08 numbers; no label-label overlap in 72 views; no stuck drag; context-loss path, fallback paths and disposal by reading; `controls.enabled` and `enableZoom` reset on every pointerdown and wheel; replaceState only, and only on change; `?bar=` and `?eps=` validated against constants.

## The one thing I would not have shipped

Item 1: a switch whose label ("Only movies with two or more cast members") is false on the first screen anyone reaches by choosing "1 episode" and turning it on; the tests only ever exercised it where the cap does not apply. After that, item 2's unindexed scan: it turns a button that is meant to be pressed 12 times into a freeze.

## cross-seat

- cross-seat: ciso — `integrity` on `stage.js` covers only that file; the vendored files it imports are pinned by test hashes, not by the browser.
- cross-seat: ux — at 390 px the phone starts at 0.45 zoom: 9 px cubes, a 22 px largest movie, 2 of 75 titles; the screen answers the owner's "see the actual movies" mostly on desktop.
- cross-seat: ux — while the drag switch is on, the whole stage including its hint bar is `touch-action: none` (about 405 px of a phone screen); the page scrolls only from outside it.
