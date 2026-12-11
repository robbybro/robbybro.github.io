# Build record: the turnable drawing of cast members and movies (2026-12-10)

Builder: `hatch-build-eng`. Not reviewed: a fresh `hatch-eng` and the other seats do that on the deployed page.

| Item | Value |
|---|---|
| Commit | One commit on `main` on top of `45b183a`: the artifact change plus this folder's seat files, `build-plan.md` and this file. Its hash is in the hand-back |
| Files | New: `logic.js`, `stage.js`, `tests/capture.js`, `vendor/three/` (`three.module.js`, `three.core.js`, `OrbitControls.js`, `LICENSE`). Changed: `index.html`, `style.css`, `app.js`, `README.md`, `tests/logic.test.js`, `tests/page.test.js`, `tests/test_fetch.py`. Untouched: `data/cast.js`, `model/fetch.py`, `tmdb-logo.svg`, `artifacts/index.html` |
| Built by | All of it by the builder; nothing delegated |
| Deploy | The commit is not pushed by hand: the `git-push` job publishes it. The live check and the live capture run are in the hand-back (this file is part of the commit, so it cannot hold them) |

## Tests (final run, after the last code change)

| Suite | Command, from the repository root | Result |
|---|---|---|
| Script | `python3 -m unittest discover -s artifacts/gilmore-cast/tests` | 61 ran, 61 passed |
| Logic, vendored files, sources | `node --test artifacts/gilmore-cast/tests/logic.test.js` | 43 ran, 43 passed, 0 skipped (20 before) |
| Browser, Chromium 149 with the GPU on, command sandbox off | `PLAYWRIGHT_PATH=<folder holding the playwright module> node --test artifacts/gilmore-cast/tests/page.test.js` | 45 ran, 45 passed, 0 skipped (25 before) |
| Capture script, against the local folder | `node artifacts/gilmore-cast/tests/capture.js http://gilmore.test/artifacts/gilmore-cast/ <folder> artifacts/gilmore-cast` | 56 stills and `evidence.json`; 0 console messages; one host asked |

Hardware WebGL in the test browser (lead row 12): `getContext("webgl2", {failIfMajorPerformanceCaveat: true})` on a blank page returns null with a default launch and "WebGL 2.0 (OpenGL ES 3.0 Chromium)" with `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`. The tests and the capture script launch with those flags; the fallback tests use a second browser launched without them. No override exists in the page.

Do the tests fail when the code breaks? Nineteen deliberate breaks on a scratch copy, each run against the named test:

| Break | Test that failed |
|---|---|
| Radius in proportion to box office instead of its square root | logic "size: radius…" |
| A 4 px size floor | logic "size: radius…" |
| A random starting angle in the layout | logic "positions: the same input…" |
| 41 cast members per group | logic "the cap: 40…" |
| Body ceiling raised to 20,000 | logic "the hard ceilings…" |
| Labels allowed to overlap | logic "labels: wrapped…" (not caught at first; a case was added, then it failed) |
| A later group moves bodies already placed | logic "a later group goes outside…" |
| One word changed in a vendored file | logic "vendor/three holds exactly…" |
| `TextureLoader` added to the imports | logic "our own scripts…" |
| `failIfMajorPerformanceCaveat: false` | browser "when the browser will not start the drawing…" |
| Switch on leaves `touch-action: auto` | browser "the drag switch…" |
| A finger turns the drawing with the switch off | browser "the drag switch…" |
| The wheel always zooms | browser "with a mouse…" |
| Camera reported as perspective | browser "the drawing appears…" |
| A frame requested after every frame (a loop) | browser "buttons and keys…" |
| A tap on a body moves the view | browser "a tap selects the body…" |
| Selection written to the address as a name | browser "a tap selects the body…" |
| `?eps=` accepts any positive number | browser "an address the page did not write…" |
| Context loss not recorded | browser "when the browser drops the drawing…" |

## Lead row 11: what is drawn and named at the starting view (local run; the live numbers are in the hand-back)

| Width | Stage drawing area | Cast members drawn | Named | Movies drawn | Titles shown | Lines |
|---|---|---|---|---|---|---|
| 390 px | 356 × 355 px | 26 | 6 | 75 | 4 | 80 |
| 1280 px | 686 × 530 px | 26 | 18 | 75 | 18 | 80 |

**At 1280 px, 18 of 75 movie titles are visible at the starting view: under half (24%).** At 390 px, 4 of 75. This is the number the lead asked to be told about. Every title is in the details of its cast member and in the lists. Why so few: a label is drawn only where it touches no other label and no body, and has its own body nearer than any other of its kind; the bodies and the 26 names already take most of a stage this size. Zooming shows more of the part in view (three presses of Zoom in on Kirk Gleason at 1280 px: 8 titles and 3 names in view).

UX 4.2's own test ("at the Reset view every cast member is labelled") is **Not met**: 18 of 26 at 1280 px, 6 of 26 at 390 px. At 390 px it cannot be met with the sizes the same file fixes: 26 cubes of 20 px with their movies (largest 48 px across) cover more than the 356 × 355 px stage would hold side by side, before any 14 px label.

## Acceptance

### Request
| # | Point | Status | Evidence |
|---|---|---|---|
| R1 | Cast members and movies as two kinds of body | Met | Cubes and spheres; browser test "the drawing appears" counts both against the data file |
| R2 | A line from each movie to every cast member in it | Met | Logic test "lines join each drawn movie…": 80 lines at the default, every credit, none on the hollow movie |
| R3 | Size shows worldwide box office | Met | Radius = R_max × √(box office ÷ largest). Logic and browser tests check every drawn movie; measured spread of area per dollar across all drawn movies 0.4% (rounding of the reported px) |
| R4 | Titles in the drawing without a tap | Changed | As many as fit: 18 of 75 at 1280 px, 4 of 75 at 390 px at the starting view (section above) |
| R5 | Filter by episodes | Met | Picker "Cast members with at least": 1, 5, 10, 50, 100 episodes |
| R6 | three.js, 3D, drag to turn, zoom | Met | three 0.187.0 vendored; browser tests "the drag switch" (touch) and "with a mouse" |
| R7 | Lists stay below | Met | Unchanged behaviour; the existing list tests pass on the new markup |

### Lead resolutions
| # | Status | Evidence |
|---|---|---|
| L1 strings | Changed | Content strings verbatim where they stay true. Departures in "Decisions" below (D2, D3, D7). Logic test "the page never says film, 3D, WebGL…" reads `index.html` and every string in `app.js` |
| L2 drag switch | Met | Off on every load; on sets `touch-action: none` on the stage; `aria-pressed` and the drawn check mark of "Include guests". Browser test drives real touch events: off, the page scrolled 185 px and the view did not turn; on, the view turned and the page stayed at 0; a drag from the buttons still scrolled the page |
| L3 strings with no content string | Met | Listed below for the content review |
| L4 selection in the address | Met | `#p<id>`, `#m<id>`, digits only, must be drawn. The view is never written. Browser tests "an address the page did not write…" and "the address changes only when the state does" |
| L5 query string | Met | `bar`, `eps` (1, 5, 10, 50, 100, a constant list), `guests=1`; `?cam=` and anything else ignored |
| L6 one search field | Met | "Find a character, actor or movie"; see D10 for the lists |
| L7 filter scope | Met | Browser test "the episode picker changes who is drawn, not the lists" |
| L8 two selects | Met | Native selects above the stage; no counts in the options |
| L9 caps | Met | 40 per group, "Show 40 more cast members"; 2,000 bodies, 10,000 lines, 150 labels checked in `logic.js` before layout and again in `stage.js` before any object is made. Browser test with 2,440 synthetic bodies: nothing drawn, the stage says so |
| L10 no layout library | Met | `vendor/three/` holds four files |
| L11 titles | Changed | Under half at 1280 px: stated above |
| L12 software rendering | Met | No override in the page; tests run on the GPU |

### Security
| # | Status | Evidence |
|---|---|---|
| T1.1 source and scratch | Met | `npm pack three@0.187.0 --ignore-scripts` into `~/.cache/gilmore-cast/vendor-fBGR03/tarball/`; 1,277 entries, all under `package/`, none with `..`; extracted into its own folder; no package manager run in the repository; `git status` lists only intended paths |
| T1.2 pin | Met | 0.187.0 exactly |
| T1.3 cooling-off and health | Met | Published 2026-10-30T08:09:24Z; maintainers `mrdoob`, `mugen87`; `repository.url` `git+https://github.com/mrdoob/three.js.git`; MIT; no `deprecated` field |
| T1.4 integrity | Met | Tarball sha512 = registry value fetched 2026-12-11T01:00Z = the value in the constraint file. `npm audit signatures`: "1 package has a verified registry signature". `npm audit`: "found 0 vulnerabilities". Tag `r187` exists (tag object `456a78fd…`); `OrbitControls.js`, `three.module.js`, `three.core.js` and `LICENSE` at that tag are byte-identical to the tarball's |
| T1.5 byte-identical | Met | sha256 of scratch and committed equal for the three unpatched files; `diff` of `OrbitControls.js` prints line 12 only |
| T1.6 provenance | Met | README "Vendored library"; logic tests recompute the four sha256 values and the integrity value against it |
| T1.7 greps | Changed | Sink grep on the three script files: 0 lines. `https?://`: every hit is in a comment except one code line, `three.core.js:1865`, `document.createElementNS('http://www.w3.org/1999/xhtml', name)`: a namespace name, never fetched. Recorded in the README. The constraint says such hits "must all sit on comment lines"; this one does not |
| T1.8–T1.10 | Met | Update procedure and advisory rule in the README; no scheduled job; `vendor/three/LICENSE` |
| T2.1 file set | Met | Four files; `CSS2DRenderer` not used (labels are placed by the page's own script) |
| T2.2 module loading | Changed | No bare specifier, no import map, one-line patch: Met. But the module is `stage.js`, and `app.js` stays a classic script: see D-arch |
| T2.3 size | Met | Unminified, 2,132 KB on disk |
| T2.4 script tags, fail closed | Changed | `data/cast.js`, `logic.js` (classic), `stage.js` (module, `integrity`), `app.js` (classic). Browser test: a missing vendored file, a missing or altered `stage.js`, a vendored file that will not parse or throws as it starts: the lists render in every case and the text block replaces the drawing. Nothing of the page's own throws; for the two "arrives broken" cases the browser itself reports the broken file's error |
| T2.5, T2.6 imports | Met | Eighteen names, pinned by a logic test. Added to the allowlist: `BoxGeometry`, `BackSide`, `DoubleSide` (none on the barred list). Literal greps on `app.js`, `stage.js`, `logic.js`: 0 lines |
| T3.1–T3.4 CSP | Met | Meta CSP byte-for-byte unchanged (browser test); 0 console messages on every load in the tests and the capture run; the "policy is enforced" test still passes |
| T4.1–T4.4 labels | Met | Labels are `div` and `span` elements with `textContent`; class names from a fixed list; widths and positions are numbers. A 2D canvas context is used only to measure text, with a fixed literal font; nothing is drawn into it. Browser test with markup in every name and title |
| T5.1–T5.5 layout | Met | Hand-written, no simulation, no timer. Layout builds its own body records; logic and browser tests check the data file's records keep exactly their fields. Every number passes `clamp` (finite, bounded) in `logic.js` and again where `stage.js` writes a matrix or buffer. Unknown box office is never drawn (only hits are) |
| T6.1, T6.2 | Met | Greps 0 lines. `getExtension` appears only in the tests and the capture script, to force a context loss |
| T7.1 caps | Met | See L9 |
| T7.2 pixel ratio | Met | `Math.min(devicePixelRatio, 2)`, lowered further if width × height × ratio² would pass 4,000,000; `failIfMajorPerformanceCaveat: true`; `powerPreference: "low-power"` |
| T7.3 render on demand | Met | One `requestAnimationFrame` call, in `invalidate()`, which does nothing while the tab is hidden, the stage is off screen or the context is lost. Browser test: 0 frames in 1.2 idle seconds, 1 frame per change, 0 frames for a change made while scrolled away, drawn on return. Capture run: 0 frames in 5 idle seconds at both widths. Not checked in DevTools Performance by a person |
| T7.4 context loss | Met | `preventDefault`, a line and "Try again", rebuild keeps the view, three rebuilds then the text block. Browser test forces four losses |
| T7.5 pick | Met | On `click` only, by projected distance; no raycaster |
| T8.1–T8.4 | Met | `controls.dispose()` in `dispose()`; no `listenToKeyEvents`; zoom and tilt clamped; a pick reaches the data as a kind and a safe integer, then a `Map` lookup; no clipboard, share or `window.open` |
| T9.1 language | Met | Grep on `app.js`, `index.html`, `stage.js`, `logic.js`: only `OrbitControls` |

### UX
| # | Status | Evidence |
|---|---|---|
| U1.1 stage size | Met | 405 px at 390 × 844 (48svh), 300 px floor, 560 px at 1280, in flow, 360 px fallback before the `svh` rule |
| U1.2, U1.3 scrolling | Met | See L2; no `preventDefault` of the page's own on any move; no scroll container in the stage; viewport meta unchanged |
| U2.1–U2.3 size, camera | Met | √ scale, no floor, orthographic. R_max 24 px on a stage under 600 px wide, 32 px otherwise |
| U2.2 ring on small movies | Changed | A 1.5 px ring on movies under 4 px radius at the starting view ("small" is the builder's number: under about $82 million at 390 px). None at the default setting |
| U2.4 cubes | Met | 20 px, one size, turned 35 degrees so a corner faces the reader |
| U2.5 size key | Changed | Three CSS circles at the drawing's scale (measured: $100 million key 8.84 px across, Tammy at $100.4 million 8.86 px). Amounts are the content designer's ($100 million, $500 million, $2 billion), not UX's |
| U3.1 deterministic | Met | Same picture after a reload: identical body list and identical pixels (capture run) |
| U3.2 shape | Changed | Cast members sit along a spiral over an egg-shaped shell around the middle, not a single helix or ring: a ring at a 20 degree tilt left the middle of the stage empty and named 6 of 26 at 1280 px. Sharers are adjacent (logic test). No hub, no rings drawn. The camera turns about the middle of the bodies' bounding box, not their mean |
| U3.2 nothing hidden at the start | Changed | 0 hidden at the default at both sizes (logic test). Across all 30 setting pairs: 0 hidden in 21 at phone size and 23 at desktop size; the rest are the crowded ones (worst: 18 of 468 bodies at $25 million and 1 episode on a phone) |
| U3.2 camera limits | Met | Tilt ±80 degrees, zoom 0.5 to 8 times, starting tilt 20 degrees, 16 px margin (logic test over all 30 setting pairs and both sizes) |
| U3.3, U3.4 | Met | One-cast-member movies drawn by default; the switch; cast members with no hit are not drawn and are counted: "18 cast members have no movie at this setting." |
| U4.1 labels | Met | HTML over the canvas, 14 px at every zoom, wrapped by words to two lines, never cut; `aria-hidden` |
| U4.2 priority | Changed | Order as specified; never overlapping (0 overlaps measured). Movie labels are the title only (D4). "Every cast member labelled" Not met (above) |
| U4.4 tap | Met | Within 22 px, or inside a large disc; ties to the cast member, then the larger movie. No hover behaviour was built |
| U4.5 details | Changed | In page flow under the key, `aria-live`. Content designer's card, so no "Shares a movie with" lines (D9); "Close details" for "Clear selection"; the picker has an empty first option so nobody is preselected |
| U4.6 recentre | Met | From the details, the picker, the search and the address: at once, no tween. Never on a tap |
| U4.7 | Changed | By lead row 4 |
| U5.1, U5.2 identity, key | Met | Cube and sphere; one tone each; hollow movie for the named one under the setting |
| U5.3 selection | Met | 3 px ring, 2 px on neighbours, the rest faded two thirds toward the background, labels never faded. Lines are flat ribbons 1.5 px wide at every zoom, 3 px when they touch the selection |
| U5.4 search | Met | Non-matching bodies go; matches ringed and labelled; one match is selected; "Showing 2 of 26 cast members." |
| U6.1 buttons | Met | Eight `button`s, 48 px, 8 px apart, at least 80 px wide; `aria-disabled` at a limit, never removed |
| U6.2 keyboard | Met | Stage is one stop; arrows, plus, minus, zero; Tab leaves. Escape: D12 |
| U6.3 motion | Met | None without input; no inertia; one frame per button step |
| U7.1 selects | Changed | Episode steps and words are the content designer's (1, 5, 10, 50, 100); no live counts (lead row 8) |
| U7.2 order | Changed | H2, pickers, status, summary, stage, buttons, key, details, search, switch, lists. The content designer's lead sentence sits at the top of the key, not under the H2: there it pushed the stage off the first phone screen |
| U7.3 cap | Met | See L9; earlier bodies and the view do not move (0 moved, measured) |
| U7.4 lists note | Met | "The lists always split at 10 episodes; the drawing follows the episode setting above." |
| U8.1 screen reader path | Changed | As specified, except the summary gives the count of shared movies, not their titles (D6) |
| U8.2 fallback | Met | Text block, link, lists; the episode picker and everything that speaks only of the drawing go too |
| U8.3 context lost | Met | See T7.4. The selection is in the address; the view is restored from memory |
| U8.4 lists heading | Met | H2 "Lists: the same data as text"; the three list headings are now H3 and movie titles H4 |
| U8.5 type, zoom | Met | 14 px floor; no sideways scroll at 390, 320 and 200% text |
| U9.1 first screen, 390 × 844 | Met | Stage 417 to 822 px; the first button starts at 830 px, 14 px above the fold |
| U9.1 first screen, 390 × 667 | Not met | 250 px of the stage is visible; 300 asked. The status sentence and the summary, both the content designer's verbatim, take 140 px |
| U9.3 must-nots | Met | 1 to 15, with 10 as in D6 |
| U10 capture set | Changed | `tests/capture.js`: every item except the option labels with live counts (not built, lead row 8). Zoom is 3.4 times, not 4 (steps are 1.5 times). Greyscale is a CSS filter applied by the script |

### Content
| # | Status | Evidence |
|---|---|---|
| C0 names | Changed | "movies" throughout; no banned word. Cast members are cubes, so "circle" in two strings is not literally true of them (D2) |
| C1 heading, lead | Changed | H2 verbatim. Lead verbatim, placed at the top of the key (U7.2). No jump line (D1); both link texts used |
| C2 key | Changed | `aria-label` "Key"; "Cast member", "Movie"; caption and three amounts verbatim; billing sentence under it. Third mark and two sentences added (D5, D2, D7). The perspective line is deleted (no depth effect) |
| C3 filter and status | Met | Verbatim |
| C4 labels | Met | First character for a regular, actor for a guest; title, with the year when two drawn movies share it; never shortened |
| C4 cards | Changed | Verbatim lines and button names. Added: the lists' "under" sentences in a cast member's card. The zero-hits card cannot occur (cast members with no hit are not drawn) |
| C5, C13.4 summary | Met | Name, description (the C13.4 sentence), link "Go to the regular and guest lists". The link goes to the lists heading, one line above the Regulars heading |
| C6 switch | Met | Verbatim; not in the address |
| C7 empty states | Met | All three, with the step buttons; focus moves to the status sentence |
| C9 existing strings | Changed | Search label is the lead's (row 6). No-script line verbatim. "Showing movies that earned…" now sits at the head of the lists |
| C11 plurals | Met | "1 movie has", "0 movies have" through one helper |
| C13.1 instruction line | Changed | Touch lines verbatim. Mouse line: D3 |
| C13.2 buttons | Met | "Zoom in", "Zoom out", "Reset view" as words |
| C13.3 fallback, stopped | Met | Verbatim. "Try again" sits beside "Reload the page to draw it again." (lead row 3) |
| C13.5 no solar system words | Met | Logic test |
| C13.6 loading line | Changed | "Arranging {N} cast members and {M} movies." shows only if the drawing's files take over a second to arrive; the layout itself is instant |

## Decisions the builder made where the seats' files did not meet

| # | What | Why |
|---|---|---|
| D-arch | `app.js` stays a classic script; the one module is `stage.js` (with `integrity`); the pure code moved to a third file, `logic.js` | T2.2 says `app.js` becomes the module, T2.5 bans dynamic `import()`, and T2.4 requires the lists to render when a vendored file is missing. A static import that fails stops the whole module, so the lists cannot live in the module. The security greps written for `app.js` were run on all three files and are pinned by a test |
| D1 | Jump line removed | U9.2 removes it; C9.11 keeps it. Structure is UX's; it also costs 44 px of the first screen |
| D2 | "Select a circle for details." kept verbatim although cast members are cubes; key says "All cubes are the same size." | The content file assumed circles for both kinds; UX fixed cubes. The key sentence's own condition ("if cast circles are all one size") has no circles to apply to, so UX's words are used there |
| D3 | On a fine pointer the switch reads "Scroll to zoom", and the mouse line with the switch off reads "Drag to turn the view. Hold Ctrl or Cmd and scroll to zoom. Select a circle for details." | With a mouse a drag always turns the drawing (U1.2), so "Drag to turn the view" as an unpressed switch would be false. What the switch changes there is the wheel. Content's "Scroll to zoom." is used when it is true (switch on) |
| D4 | Movie labels are the title only | C4 against U4.2; content owns strings. Shorter labels also fit more often |
| D5 | The one movie the owner named is drawn hollow beside Rory Gilmore when it is under the setting, with no line | U4.5, U5.1 and capture item 7 ask for it; C0.5 says it is not drawn. What is drawn is UX's. Easy to remove: `hollow` in `drawingSet()` |
| D6 | Summary keeps the content designer's count sentence | Lead row 1. U9.3.10 wants the titles; they are in "Movies they share" |
| D7 | Key sentence added: "The three circles match the drawing at the starting zoom." | U2.5: the key must not claim a size it does not have after zooming |
| D9 | No "Shares a movie with" lines | The content designer's card is the whole card; a movie's title in it opens that movie's cast |
| D10 | In the lists, a row also matches when one of that person's hits matches by title, and a shared movie matches by its own title | Lead row 6 says the field matches movie titles and the lists keep "the existing rule". Read literally, typing a title would empty all three lists under a label that invites it |
| D11 | Lines are one `Mesh` of ribbons, not one `LineSegments` | WebGL lines are one device pixel wide: 0.5 CSS px at 2×, under U5.3's 1.5. Still one geometry and one draw call |
| D12 | Escape closes the details if any are open; otherwise it turns the switch off | U6.2 and C13.1 each give Escape one job |
| D13 | Colors: movies blue `#257de0` / `#338ced`, cast members green `#008a17` / `#0aac23` (palette slots 1 and 6) | Slots 1 and 2 are the palette's order, but orange is 2.88:1 on white, under U5.1's 3:1. The two do not differ much in lightness; shape carries the difference in greyscale (capture `13-390-greyscale`) |
| D14 | Stage is 688 px wide at 1280 (the 720 px column), not 880 | U1.1 "as wide as the content column, capped at 880 px". A wider stage would show more titles; that is a layout decision for UX |

### Strings with no content-designer wording (lead row 3), for the content review

"Turn left", "Turn right", "Tilt up", "Tilt down", "Try again", "Show {n} more cast members", "Go to a cast member", "Scroll to zoom" (the switch on a fine pointer), "Hold Ctrl or Cmd and scroll to zoom.", "Lists: the same data as text", "The lists always split at 10 episodes; the drawing follows the episode setting above.", "Showing {n} of {N} cast members, the {n} with the most hits.", "Showing {n} of {N} cast members.", "{n} cast members have no movie at this setting.", "Movie under the setting, not counted", "The three circles match the drawing at the starting zoom. All cubes are the same size.", "Find a character, actor or movie" (the lead's).

## Palette validator (dataviz `scripts/validate_palette.js`, `--pairs all`)

```
Palette (light, surface #ffffff, categorical): 2 slots   "#257de0,#008a17"
  [PASS] Lightness band         all 2 inside L 0.43–0.78
  [PASS] Chroma floor           all 2 >= 0.1
  [PASS] CVD separation         worst all-pairs #008a17↔#257de0 ΔE 27.2 (deutan) · tritan 7.4
  [PASS] Normal-vision floor    worst all-pairs #008a17↔#257de0 ΔE 29.2 (normal)
  [PASS] Contrast vs surface    all 2 >= 3:1
  → ALL CHECKS PASS
Palette (dark, surface #191919, categorical): 2 slots   "#338ced,#0aac23"
  [PASS] Lightness band         all 2 inside L 0.48–0.7
  [PASS] Chroma floor           all 2 >= 0.1
  [PASS] CVD separation         worst all-pairs #0aac23↔#338ced ΔE 28.3 (deutan) · tritan 5.1
  [PASS] Normal-vision floor    worst all-pairs #0aac23↔#338ced ΔE 30.9 (normal)
  [PASS] Contrast vs surface    all 2 >= 3:1
  → ALL CHECKS PASS
```

Also tried: blue and orange (light: orange 2.88:1 on white, a warning; dark passes), blue and violet (fails separation in both), blue and red (passes; not used, red reads as a fault). The bodies are shaded, so a face turned from the light is darker than the validated value: darker than these on the light surface, and still over 3:1 on the dark one by calculation (about two thirds of the value's luminance). Not measured from pixels.

## Drift from the plan

| Plan | Built |
|---|---|
| Cast members on a helix | A spiral over an egg-shaped shell (U3.2 above) |
| Small movies: ring under 6 px | Under 4 px |
| Labels: no overlap with labels, bodies, edges | Plus: own body nearest of its kind; a name may sit just outside its cube's own movies, at most 48 px from the cube |
| `tests/test_fetch.py` only if a pinned string moves | Changed: it reads `logic.js` for the three shared numbers and the picker for the settings; `logic.js`, `stage.js` and `capture.js` added to its plain-ASCII check |
| `artifacts/index.html` regenerated if it changes | Not touched: `build.py` wanted to reorder another artifact's card, which is not this change |

## Not verified

| What | Status |
|---|---|
| Android Chrome on a phone | Not run. Reasoned: `touch-action`, pointer events, native pickers, `svh`. The touch tests drive Chromium's touch pipeline on a desktop, at 390 px |
| iOS Safari (tab and installed) | Not run. Reasoned, same list. `integrity` on a module script: not checked there |
| Desktop Safari, Firefox | Not run |
| Pinch to zoom | Not driven by any test (single-finger drags and the wheel are) |
| A real context loss on a phone returning from the background | Forced with `WEBGL_lose_context` only |
| Screen readers | Not run; roles, names and descriptions are asserted from the DOM |
| DevTools Performance check for frames (T7.3) | Replaced by the frame counter the stage keeps |
| Contrast of shaded faces and of dimmed marks | Calculated for the flat values only |
| Advisories for three beyond `npm audit` on 2026-12-10 | Not searched elsewhere |
| Live page | In the hand-back |

## Outside the constraints, not in the diff

| Item | Note |
|---|---|
| A stage wider than the column at 1280 px | Would raise the share of titles shown (D14) |
| `docs/review/README.md` line for this run, and the captures | The lead's |
| The three.js download when the data has expired or failed to load | The module is still fetched (about 2.1 MB before compression) and then does nothing |
| `window.GilmoreCastPage.inspect()` | A read-only hook for the tests and the capture script: what is on screen now (positions, radii, labels, frame count, camera kind). Nothing about the device |
