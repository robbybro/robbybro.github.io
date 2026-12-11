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

## Live check (added after the commit; this section is not in commit `ab4824c`)

| Item | Result |
|---|---|
| Commit | `ab4824cb2a2cebb75f1d9366b6e674c4da0f4708`, committed 5:59pm Pacific on 2026-12-10; `origin/main` matched it by 6:01pm (the `git-push` job; no push by hand) |
| Live | `https://robbybro.com/artifacts/gilmore-cast/` served the new `index.html` at 6:01pm |
| Served files | `index.html`, `stage.js`, `logic.js`, `app.js`, `style.css`, `vendor/three/three.module.js`, `three.core.js`, `OrbitControls.js`, `LICENSE`: HTTP 200 each, and each one's sha256 equals the committed file's. The three vendored script hashes equal the README table |
| Integrity value | The drawing started on the live page, so the browser accepted `stage.js` against the value in `index.html` |
| Capture run | `tests/capture.js https://robbybro.com/artifacts/gilmore-cast/ docs/review/2026-12-10-gilmore-cast-tree/captures`: 56 stills and `evidence.json`, taken 2026-12-11T02:02Z, Chromium 149.0.7827.55 with hardware WebGL. Not committed |
| Console and requests | 0 console messages on every page of the run except the one line three.js logs when the script forces a context loss; the only host asked was `robbybro.com` |
| Starting view, 390 px | 26 cast members drawn, 6 named; 75 movies drawn, 4 titles shown; 80 lines |
| Starting view, 1280 px | 26 cast members drawn, 18 named; 75 movies drawn, 18 titles shown (24%); 80 lines. Sookie St. James and Kirk Gleason, the two with the most movies, are among the 8 not named: their own movies leave no clear place beside their cubes |
| Same picture after a reload | Identical body list and identical pixels, both widths |
| Idle frames | 0 in 5 seconds, both widths |
| Phone, switch off | `touch-action: auto`; a finger drag over the stage scrolled the page 185 px and did not turn the drawing |
| Phone, switch on | `touch-action: none`, 3 px outline; a finger drag turned the drawing and the page stayed at 0; a drag from the buttons scrolled the page |
| 390 × 667 | 250 px of the stage on the first screen (300 asked) |

## Label fix pass (2026-12-10, after the first build; lead rulings L1 to L6, `lead.resolutions.md` row 13)

The lead looked at the two share stills and ruled that names and titles come before UX 4.1's "hidden, not shifted". This pass changes how labels are placed and how the drawing is laid out. Where it differs from the tables above, this section is the current state. Its commit hash and live numbers are in the hand-back; the numbers below are a local run of `tests/capture.js`.

| Width | Starting zoom | Cast members drawn | Named | Movies drawn | Titles shown | With Sookie St. James selected: her 14 movies titled |
|---|---|---|---|---|---|---|
| 390 px | 0.45 of full size | 26 | 26 | 75 | 2 | 3 |
| 1280 px | full size | 26 | 26 | 75 | 47 (63%) | 14 |

| Ruling | Status | What was built, and the evidence |
|---|---|---|
| L1 every cast member named at both widths | Met | 26 of 26 at 390 and 1280 px (browser test "names and titles at the starting view"; logic test "every cast member's name has its place"). The layout keeps a place for each name: when it packs the stage it gives each cube one of the eight flush places that is on no other cube and no other name, and the label placer takes that place first. Order: selection and neighbours, search matches, cast members by hits, movies by box office |
| L1 a label may lie over a movie; halo | Met | A label avoids other labels and cubes only. Each letter has a 3 px outline in the surface color (`-webkit-text-stroke` with `paint-order: stroke fill`) and the soft shadow stays as the fallback. Movies are walked out from under names where a clear place exists |
| L2 at least half the titles at 1280 px | Met | 47 of 75. The browser test asserts 47 or more |
| L2 titles at 390 px | Reported | 2 of 75. The 26 names take the stage |
| L2 selected: all that person's movies titled | Met at 1280 px, Not met at 390 px | 1280 px: 14 of 14 for Sookie St. James (browser test). 390 px: 3 of 14 |
| L3 room so siblings do not hide each other | Met | A cube's movies stand further out the more of them there are and the bigger they are (ring radius squared is twice the room they take; six more px per movie where the stage has room at full size). Each cast member's movies stay inside a disc that no other's overlaps at the starting view, and two who share movies keep the room those movies need between them. 0 bodies hidden at the default at both widths (browser test, measured on screen). Stage at 1280 px: 880 by 640 px, centered on the 720 px column, from 960 px of screen width up. At 390 px the stage height is unchanged |
| L4 labels placed again after every view change | Met at 1280 px, Not met at 390 px | Placement runs in the one on-demand frame; no loop. 1280 px, three presses of Zoom in on Sookie St. James: 11 of her 14 movies are on the stage and all 11 are titled, selected or not (browser test). 390 px: all 14 are on the stage; 9 are titled with her selected, 5 with nothing selected |
| L5 a tap on a label selects its body | Changed | Built as a hit test in the stage's one click handler against the label boxes, not as pointer events on the label elements: the label layer still takes no pointer events, so a drag that starts on a label turns the drawing and a finger on a label scrolls the page as before. The result is the lead's: a tap or click on a name or a title selects what it names (browser test, both widths). `textContent` only |
| L6 a label touches its own body | Met | Flush places only, 2 px from the body's outline. Measured on screen: the farthest label is 2.3 px from its body; 0 lie over a cube; 0 overlap another label (browser tests at both widths, the starting view, selected, zoomed) |

### What changed in the code

| Area | Change |
|---|---|
| Layout (`logic.js`) | The spiral over a shell is gone. Cast members are packed outward from the middle of the stage as it looks at the starting view, in the same order as before (sharers first and adjacent, then by hits), each a disc sized to its own movies, discs never overlapping, with the name's place kept clear; in depth they sit on a dome, the middle nearest the reader. The starting zoom is the largest, in steps of a twentieth, at which this fits. Later groups ("Show more") go outside and move nothing already placed |
| Starting zoom on a phone | 0.45 of full size at the default settings, so the largest movie is about 22 px across at the starting view, not 48, and cubes are 9 px. This is what naming 26 cast members on a 356 by 355 px stage costs. The size key follows the starting zoom. UX 2.2's "24 px at the Reset view at 390 px" is Changed by this ruling |
| Label placement (`logic.js`) | Eight flush places; avoids labels and cubes; may cover a movie not its own, preferring a place over none; a title first tries the side facing away from its cube; a title with no place on one line is tried on two lines of about equal length. The rule that a label's own body must be the nearest of its kind, and the places set apart from the body, are removed |
| Stage (`stage.js`) | The cube's outline on screen is computed for the current view so labels sit flush against it; label boxes are kept for the tap test; `inspect()` also reports label boxes, each body's on-screen extent and depth |
| Styles | Stage 880 by 640 px from 960 px of screen width; label outline |
| Time to lay out | At most 67 ms across all 30 setting pairs at both stage sizes in node on this machine; 8 ms at the default. Each "Show more" lays everything out again: about 70 ms with three groups, 190 ms with five, and about 1.3 s with all thirteen groups (494 cast members at $25 million and 1 episode). Not measured on a phone |

### Departures from the rulings as written

| # | What | Why |
|---|---|---|
| F1 | L1's fixed order of the eight places is kept as the default, but two labels try another place first: a cast member's name tries the place the layout kept for it, and a title tries the side facing away from its cube | Without the first, 26 names do not fit on a phone; with the second, 47 titles fit at 1280 px where 40 did, and Sookie St. James's 14 are all titled when she is selected (11 before) |
| F2 | L5 by hit test, not pointer events on the labels | Above |
| F3 | L4's test at 1280 px counts her movies that are on the stage at that zoom (11 of 14) | The wider ring that makes room for her titles puts three of her movies outside a 3.4 times view |
| F4 | A label over a movie that is its own cube's (a name over that cast member's own movie) is allowed when the movie cannot be moved clear | L1 speaks of spheres "not its own body"; a name's own body is the cube |

### Tests (final run of this pass)

| Suite | Result |
|---|---|
| Script | 61 ran, 61 passed |
| Logic, vendored files, sources | 46 ran, 46 passed (43 before) |
| Browser, Chromium 149 with the GPU on | 48 ran, 48 passed (45 before). One step of "the drag switch" failed once in a full run before it was changed: it began a touch drag on a button that was below the fold. It now scrolls the button onto the screen first; 6 of 6 passes after |
| Capture script, local | 60 stills and `evidence.json`; 0 console messages |

New or rewritten tests: logic "labels: wrapped by words…", "every cast member's name has its place…", "a cube's outline on screen…", "at the default, no body starts out hidden…"; browser "names and titles at the starting view…" (L1, L2, L6), "selecting a cast member titles their movies first; zoomed in…" (L2, L4), "a label is part of its body…" (L5). Seven deliberate breaks on a scratch copy each failed a named test: labels 8 px from their body (logic and browser), a label allowed over a cube, no room kept for names, a tap on a label ignored, labels placed once instead of on each frame, the selection's movies not titled first.

### Not verified in this pass

| What | Status |
|---|---|
| Label outline (`paint-order` with `-webkit-text-stroke` on page text) in iOS Safari and Firefox | Not run; the soft shadow is the fallback |
| Same picture across devices | Name sizes come from the device's own font, so the packing can differ between devices; on one device it is the same on every load (tested) |
| Layout time on a phone | Not measured |
| Bodies hidden at settings other than the default | Not re-counted after this pass |

### Live check of the label fix pass (added after the commit; not in commit `e06ad9a`)

| Item | Result |
|---|---|
| Commit | `e06ad9adade9c73fe470a9961e6a810211659851`, committed 6:36pm Pacific on 2026-12-10; `origin/main` matched it by 6:38pm (the `git-push` job; no push by hand) |
| Live | The new `index.html` was served at 6:38pm; `index.html`, `stage.js`, `logic.js`, `app.js` and `style.css` as served have the committed files' sha256; the drawing started, so the browser accepted `stage.js` against its new integrity value |
| Capture run | `tests/capture.js` against the live address into `captures/` (overwritten): 60 stills and `evidence.json`, taken 2026-12-11T02:38Z. 0 console messages apart from three.js's own line at the forced context loss; the only host asked was `robbybro.com` |
| Starting view, 390 px | 26 cast members, 26 named; 75 movies, 2 titled; starting zoom 0.45. Sookie St. James selected: 3 of her 14 titled. Zoomed 3.4 times on her with nothing selected: 14 on the stage, 5 titled |
| Starting view, 1280 px | 26 cast members, 26 named; 75 movies, 47 titled; starting zoom 1. Sookie St. James selected: 14 of 14 titled. Zoomed 3.4 times on her with nothing selected: 11 on the stage, 11 titled |
| Label rules measured on the live page | Farthest label from its own body 2.3 px; 0 labels over a cube; 0 labels overlapping; 0 bodies hidden, at both widths, at the starting view and with Sookie St. James selected |
| Same after a reload | Bodies, labels and canvas pixels identical at both widths |
| First screen | 390 by 844: stage 417 to 822 px, first button at 830 px. 1280 by 900: stage 261 to 901 px, so its last pixel row and the buttons are below the fold |

## Fix pass after round one

Fix list: `fix-list.md` rows G1 to G13. The first builder of this pass stopped mid-pass with its work uncommitted; a second builder audited that work row by row before changing anything, then finished it. This section is the record of both.

### Audit of the uncommitted work (7:25pm Pacific, 2026-12-10, before any change by the second builder)

Read: `git diff HEAD` for `index.html`, `app.js`, `logic.js`, `stage.js`, `style.css`; the test names in both suites; one full run of each suite on the tree as found. Logic 49 of 49, script 61 of 61, browser 43 of 51 (8 failing, named below).

| Row | State found | What was there | What was missing |
|---|---|---|---|
| G1 | Partly | Details moved directly under the stage's hint row; nothing selected leaves only the picker row; "Select a cast member or movie for details." is only in the hint; `pickBodies` and the second-tap cycle in `stage.js` | Browser test "a second tap on the same spot…" fails at "a tap somewhere else starts over"; tests "buttons and keys" (Tab order) and "with a mouse" (old sentence) still expect the old layout |
| G2 | Done in code | The switch, `aria-pressed`, the check mark (the page's `.toggle` style), `setTitlesFirst`, movies ranked before cast members, the selection first | The 390 and 1280 px counts; no still |
| G3 | Partly | Items 1 to 3, 5 to 12, 15, 16 in place, verbatim | Item 4's key line reads "Movie that earned under {amount}", not the content designer's "Movie you searched for that earned under {amount}"; three browser tests still assert old strings |
| G4 | Done | Two pickers side by side from 900 px; status and short summary above the stage; the lists link below the buttons | Nothing |
| G5 | Partly | The largest movie's label carries its amount, has a place kept by the layout, is offered right after the selection's labels | At 390 px the label wraps to three lines and the browser test "the drawing appears" fails "label inside the stage" |
| G6 | Done in code | `onAMovie` in the placer; logic and browser tests count titles over movies | The Sookie St. James test stops earlier on a G10 assertion, so its G6 count never ran |
| G7 | Partly | Stopped drawing: nine controls `disabled`, the hint row carries the stopped message, the stage shows only Try again | The nothing-to-draw and too-many states still show the drag hint and live buttons; the context-loss test asserts the old place of the message |
| G8 | Done | Shared-only judged group by group on the cast members drawn; logic test at every choice and group count; browser test passes | Nothing |
| G9 | Partly | Grid lookup for disc clashes; a new group is laid out without redoing earlier ones; logic time-budget test; `resized()` keeps turn, tilt and zoom | No browser measurement at 4 times throttle; no test of the resize |
| G10 | Partly | `cubeOutline` (six-sided hull), `convexGap`, places found against the hull; logic test at turned and tilted views; browser test at turned and tilted views passes | "selecting a cast member titles their movies first…" fails: "the stage's cube outline has a corner … that the view does not give" (zoomed in, selected) |
| G11 | Not started | The size test still reads `inspect().r` | The pixel measurement and the mutation proof |
| G12 | Partly | `addressHash()` drops a selection that is gone; rebuild count clears after 30 s up; both `matchMedia` listeners guarded; a tap under the slop restores the view; `fold` maps ø, đ, ł, ß (logic test) | "search in the drawing…" times out waiting for the details; no test for the address or the rebuild count |
| G13 | Not started | `tests/capture.js` unchanged | The crop fix and the new stills |

Scratch found: `artifacts/gilmore-cast/shots/` (two stills, `titles-390.png` and `titles-1280.png`, written 7:15pm, referenced by no file). Deleted, not committed.

### State after the pass, row by row

Numbers are from a local run of `tests/capture.js` on the tree that was committed (Chromium, hardware WebGL); the live numbers follow the commit, below.

| Row | Status | What is built, and the evidence |
|---|---|---|
| G1 | Met | The details stand directly under the stage's hint row and above every button and the key, at every width (390 px: stage 370 to 845 px, details from 853 px, first button at 909 px). Nothing selected: one row, the "Show a cast member" picker, no blank room; "Select a cast member or movie for details." is only in the hint row. Selected: the name is the first line ("Sookie St. James"). A second tap on the same spot selects the next nearest body within 22 px, and round again. Browser tests "first screen at 390 x 844…", "a tap selects the body under it…", "a second tap on the same spot…" |
| G2 | Met | "Show movie titles" in the row with the drag switch: constant label, `aria-pressed`, the page's check mark. On: movies are offered to the label placer before cast members, biggest box office first; the selection is still offered first, so the selected cast member is always named. Off by default. Titles shown at the Reset view with it on: 390 px 17 of 75 (6 of 26 cast members named); 1280 px 52 of 75 (23 of 26 named). Off: 1 and 45. Browser test "Show movie titles: on…"; stills `16-movie-titles-on-390.png`, `16-movie-titles-on-1280.png` |
| G3 | Changed (one string) | Content items 1 to 3, 5 to 12, 15 and 16 are on the page verbatim (asserted in the browser tests). Item 4, the key's third line, is "Movie that earned under {amount}", not "Movie you searched for that earned under {amount}": the hollow mark is not a search result. It is the one movie the owner's request named (The Sisterhood of the Traveling Pants, `NAMED_MOVIE_ID` in `logic.js`), drawn hollow whenever it earned under the amount, with or without a search. The content designer's sentence would be untrue on the page; its true part is kept. For the content designer to rule |
| G4 | Met | Above the stage: the two pickers (side by side from 900 px), the status sentence, the short summary. "Go to the regular and guest lists" is below the buttons. 1280 by 900: the stage is 257 to 897 px, whole on the first screen. Browser tests "first screen…", "headings, and the links…", "desktop…" |
| G5 | Met | The largest movie on show is labelled with its amount ("Avengers: Endgame, $2.9 billion"), offered right after the selection's labels; the layout keeps a place for it as it does for each name. At 390 px the label wraps to three lines (132 px label width); every other label is two lines at most. It is the one title allowed over another movie, and only when it has no other place (0 at the Reset view at both widths). Browser test "names and titles at the starting view…" |
| G6 | Met, at a cost | A movie's title never lies over a movie that is not its own: 0 at the Reset view and with Sookie St. James selected, at both widths (browser tests, counted on screen; logic test). No leader lines. Cost: with her selected, 11 of her 14 movies are titled at 1280 px (14 before this rule) and 0 of 14 at 390 px (3 before); at the Reset view 45 of 75 at 1280 px (47 before, still over half) and 1 of 75 at 390 px (2 before). Her details list all 14 directly under the stage |
| G7 | Met | With the drawing stopped, or nothing to draw (no match, nothing at these choices, too many to draw): the two switches and the zoom, reset, turn and tilt buttons are `disabled` (nine controls), and the hint row carries the state's message in place of the drag instruction, said once; the stage itself shows only the ways out (Try again, or the two "Show …" buttons and the lists link). After three tries in a row the button goes and the row reads "The drawing stopped. Reload the page to draw it again. The lists below still work." Browser tests "when the browser drops the drawing…", "search in the drawing…", "only movies with two or more…", "more than the ceilings allow…" |
| G8 | Met | Shared-only is judged group by group on the cast members drawn; a cast member appears from the group in which one of their movies gets its second. Logic test at every choice and every group count; browser test at `?bar=25&eps=1` with the cap active |
| G9 | Met for the presses; one number over for a rotation | Disc clashes are looked up in a 64 px grid, and "Show more" lays out only the group it adds. Handler time of the twelve presses at `?bar=25&eps=1`, 390 px, processor slowed 4 times: 25, 45, 31, 43, 30, 36, 35, 39, 39, 43, 49, 34 ms (round one: 186 to 2,781 ms). A rotation or resize keeps turn, tilt and zoom and re-centres the selection (browser test "a rotated phone or a resized window…"). A rotation with all 494 cast members shown lays out all thirteen groups afresh: the longest task was 363 ms at 4 times slowdown. That figure is the browser's whole task (its own relayout, the layout, one frame), not the handler alone, which was not separated. Logic test: thirteen groups from scratch under 300 ms, one added group under 60 ms |
| G10 | Met | The placer and both test files treat a cube as its six-sided outline on screen (`cubeOutline`, `convexGap`); the browser test works the outline out on its own from the view the stage reports. No label over a cube and every label within 4 px of its body at turned, tilted and zoomed views (logic test; browser test "the label rules hold when the view is turned, tilted and zoomed…"). Farthest label from its body: 2.3 px |
| G11 | Met | New browser test "size, as drawn…": reads the canvas from a Playwright still, measures each movie's width in pixels across its line, and compares it with 2 x R_max x sqrt(box office / largest), at 1280 and 390 px, at the Reset view and after Zoom in. Halving the drawn radius in `stage.js` (`setScalar(body.r * 0.5)`, integrity value updated) fails it ("drawn 32 px wide; its box office says 64.00") while the old size test still passes; both files restored |
| G12 | Met | A selection that a choice, the shared-only switch or a search removes leaves the address (browser tests "a selection that a choice removes…", "search in the drawing…"). The rebuild count clears once a restarted drawing has stayed up 30 seconds (browser test "a restarted drawing that stays up…", with that one wait shortened). Both `matchMedia` listeners are guarded. A press that moves under 8 px selects and leaves the view where it was (browser test "a second tap…"). `fold` maps ø, đ, ł and ß (logic test). On the page no search can show it: the one name with such a letter, Søren Hellerup, has no movie with a known box office, so he is in neither the drawing nor the lists |
| G13 | Met | Not a page bug: the stage is 880 px wide at 1280 px, selected or not. `tests/capture.js` now widens a section's still to take in the whole stage; the `07-*-1280.png`, `08-none-shared-1280.png`, `10-search-*-1280.png` and `11-size-key-1280.png` stills are 880 px wide (688 before) |

### What the second builder changed in the first builder's work

| Area | Change |
|---|---|
| G7 | Extended from the stopped drawing to the three nothing-to-draw states: `idle` in `app.js`, `renderHint()` split out of `renderDrag()`, `stageNote()` now shows only the ways out; `.stage-hint.state` gives the message the text color |
| Browser tests | Eight failing tests brought in line with the new layout and messages. Three were test faults rather than page faults: the stage is not drawn while it is off the screen, and with the details now between the stage and the buttons a press on a button can scroll the stage away, so the tests scroll it back before reading it |
| Removed from a test | "soren finds Søren Hellerup" in the browser suite: he is never on the page (above). The logic test keeps the fold |
| New browser tests | "size, as drawn…" (G11), "a rotated phone or a resized window…" (G9), "a selection that a choice removes…" (G12), "a restarted drawing that stays up…" (G12) |
| `tests/capture.js` | The crop (G13); label rules measured against the cube's six-sided outline, with titles over other movies counted; stills for "Show movie titles" on at both widths and for a 390 px selection on the phone's screen; the twelve press times and the rotation; the four list counts; the stopped state read from the hint row |
| README | The drawing table: shared-only, labels, selecting, resize, the address, the stopped and nothing-to-draw states |
| Not changed | `stage.js` and `logic.js` are the first builder's, read line by line in the diff and left as they were; the integrity value in `index.html` and the README is the sha384 of that `stage.js` |

### Tests (final runs before the commit)

| Suite | Result |
|---|---|
| Script (`python3 -m unittest discover -s artifacts/gilmore-cast/tests`) | 61 ran, 61 passed |
| Logic, vendored files, sources (`node --test artifacts/gilmore-cast/tests/logic.test.js`) | 49 ran, 49 passed (46 at `e06ad9a`) |
| Browser, Chromium with the GPU on | 55 ran, 55 passed (48 at `e06ad9a`). Every test that loads the page asserts an empty console, which is where a content-policy refusal would appear |
| Capture script, local | 63 stills and `evidence.json`; 0 console messages; the only host asked was `robbybro.com` (answered from the working tree) |

Nine deliberate breaks, each on the working tree and then restored, each failing a named test: the drawn radius halved (G11); the view not restored after a resize (G9); the rebuild count never cleared, a removed selection left in the address, a jittery tap allowed to turn the view (G12); the controls left live with nothing to draw, the stopped message replaced by the drag hint (G7); a second tap picking the same body (G1); a title allowed over another movie (G6, browser and logic).

### Not verified in this pass

| What | Status |
|---|---|
| Android Chrome and iOS Safari on hardware | Not run. Everything above is Chromium on macOS at 390 and 1280 px |
| A real pinch with the drag switch on | Not driven by any test; the hint says "Pinch to zoom." only with the switch on |
| The first builder's changes to `tests/logic.test.js` | Run (49 of 49) and checked by the breaks above, not read line by line |
| Handler time of a rotation alone | Not separated from the browser's task (363 ms at 4 times slowdown with every group shown) |
| The label rules under a break of the six-sided outline (G10) | Not broken on purpose in this pass; the browser test works the outline out independently of the page |
| Between 900 and 959 px wide the hint row can change from two lines to one when the "Scroll to zoom" switch is pressed, which changes the drawing's height and lays it out again (view kept) | Read from the styles, not run; the same was true at `e06ad9a` |

### For the seats

| Seat | Note |
|---|---|
| Content designer | Item 4's key line (G3 above). The largest movie's label is three lines at 390 px |
| UX researcher | With a selection that has many movies, the details (692 px tall for Sookie St. James at 390 px) stand between the stage and the buttons, so a press on Zoom in can happen with the stage off the screen. G6's cost in titles. The nothing-to-draw message is now in the hint row in the text color, the stage holding only the buttons |

### Live check of the fix pass (added after the commit; not in commit `2664f97`)

| Item | Result |
|---|---|
| Commit | `2664f97` on `main`, one commit by explicit path; `origin/main` matched it by 7:47pm Pacific on 2026-12-10 (the `git-push` job; no push by hand) |
| Live | At 7:47pm `index.html`, `app.js`, `logic.js`, `stage.js` and `style.css` as served have the committed files' sha256; the drawing started, so the browser accepted `stage.js` against its integrity value |
| Capture run | `tests/capture.js` against the live address into `captures/` (overwritten): 63 stills and `evidence.json`, taken 2026-12-11T03:47Z. 0 console messages; the only host asked was `robbybro.com` |
| Starting view | 390 px: 26 of 26 cast members named, 1 of 75 movies titled (the largest, with its amount). 1280 px: 26 of 26 named, 45 of 75 titled |
| "Show movie titles" on, starting view | 390 px: 17 of 75 titled, 6 of 26 named. 1280 px: 52 of 75 titled, 23 of 26 named. The titles are listed in `evidence.json` under `movieTitlesOn` |
| Sookie St. James selected | 390 px: 0 of her 14 titled; on the screen the stage is 8 to 483 px and her details start at 491 px, first line "Sookie St. James". 1280 px: 11 of 14 titled. Zoomed 3.4 times with nothing selected: 390 px 14 on the stage, 4 titled; 1280 px 11 on the stage, 11 titled |
| Label rules on the live page | Farthest label from its body 2.3 px; 0 over a cube; 0 titles over another movie; 0 labels overlapping; 0 bodies hidden, at both widths, at the starting view, with the switch on, and with Sookie St. James selected. Zoomed in at 390 px the largest movie's label lies over 1 other movie (the one exception the rule allows) |
| "Show 40 more" at `?bar=25&eps=1`, 390 px, processor slowed 4 times | Handler time of the twelve presses: 31, 28, 27, 37, 29, 32, 36, 64, 50, 44, 58, 25 ms. A rotation with all thirteen groups shown: longest task 368 ms |
| Lists at $100 million | Melissa McCarthy 14 hits, Sean Gunn 9 hits, Lauren Graham 3 hits, Alexis Bledel 1 hit |
| Sideways scroll | None at 390 px, none at 1280 px, none at 390 px with text at 200% |
| Stopped drawing | The hint row reads "The drawing stopped. Select Try again to draw it again. If it stops again, reload the page."; 9 controls disabled; Try again brings it back |
| Section stills at 1280 px | 880 px wide (the whole stage); `share-390.png` 780 by 1688 and `share-1280.png` 2560 by 1800 (scale 2) |
