# Build plan: the turnable drawing of cast members and movies (2026-12-10)

Builder: `hatch-build-eng`. Repo `~/git/robbybro`, artifact `artifacts/gilmore-cast/`, HEAD before the build `45b183a` (the artifact itself last changed at `c1004fe`). Binding, in this order: `owner-direction.md`, `lead.resolutions.md`, `security.constraints.md` (T-items), `ux-researcher.constraints.md` (U-items), `content-designer.constraints.md` (C-items), then the 2026-12-08 files where these are silent.

## Checked before planning

| Check | Result |
|---|---|
| Hardware WebGL in the test browser (lead row 12) | Chromium 149.0.7827.55 through Playwright 1.61.1, headless. Default launch: `getContext("webgl2", {failIfMajorPerformanceCaveat: true})` returns null (software). With `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`: "WebGL 2.0 (OpenGL ES 3.0 Chromium)". So the tests launch with those three flags, and the default launch is the "WebGL refused" case for the fallback test |
| `three@0.187.0` from the registry | Tarball sha512 equals the registry value fetched now and the value in T1.4; MIT; published 2026-10-30; maintainers `mrdoob`, `mugen87`; not deprecated; no install script; `npm audit signatures`: 1 verified registry signature; `npm audit`: 0 vulnerabilities; `build/three.module.js`, `build/three.core.js`, `examples/jsm/controls/OrbitControls.js` and `LICENSE` are byte-identical to the same paths at git tag `r187` |
| Maintenance (eng question 7) | `mrdoob/three.js`: 120,842 stars, pushed 2026-12-10, not archived; npm 41,679,263 downloads in the week to 2026-12-09; two maintainers; monthly releases. Our code touches it in one file (`stage.js`) |
| Dataviz palette validator | Readable. Blue + green (slots 1 and 6) passes every check with `--pairs all` on both surfaces; blue + orange (slots 1 and 2) is 2.88:1 on white, under U5.1's 3:1; blue + violet fails the separation checks |

## Shape of the change

| File | What changes |
|---|---|
| `logic.js` (new, classic script, also `module.exports` for node) | Every pure function: the words and list logic moved out of `app.js` unchanged, plus the new math: who is drawn (episode filter, hits, shared-only switch, search, cap of 40 per batch), the order of cast members, the positions, radius from box office, the Reset fit, the hard caps, label wrapping and placement, the tap pick |
| `stage.js` (new, the one module script, with `integrity`) | The WebGL stage only: three.js imports by name, orthographic camera, OrbitControls, instanced spheres and cubes, the line ribbons, the HTML label and ring overlay, render on demand, context loss. Knows nothing about the cast data beyond the plain scene it is handed |
| `app.js` (stays a classic script) | The page: state, the address, the lists (unchanged behaviour), and the drawing's HTML shell (selects, status, summary, controls, key, details, search, empty states, fallback). Hands the stage a scene and receives taps |
| `index.html`, `style.css` | New section above the lists; two selects replace the radio grid; jump line removed; lists under one heading |
| `vendor/three/` | `three.module.js`, `three.core.js`, `OrbitControls.js` (one-line specifier patch), `LICENSE` |
| `tests/logic.test.js`, `tests/page.test.js`, `tests/capture.js` (new), `tests/test_fetch.py` (only if a string it pins moves) | See Tests |
| `README.md` | File table, vendoring provenance table (T1.6), test and capture commands, the update procedure (T1.8) |
| `artifacts/index.html` | Regenerated only if `build.py` output changes (title and description do not change) |

Why the lists script stays classic and the module is `stage.js`, not `app.js` (T2.2, T2.4, T2.5 cannot all hold as written): a static import that fails stops the whole module, a dynamic `import()` is banned, and T2.4 requires the lists to render when a vendor file is missing. So the lists run from classic scripts that import nothing, and only the stage is a module. If its files fail to load, the script element's `error` event shows the fallback block.

## Decisions I make where the seats' files do not meet (each goes in build.md for the lead)

| # | Gap | What I build |
|---|---|---|
| D1 | Jump line: U9.2 removes it, C1 and C9.11 keep it | Removed (structure is UX's). The content designer's two link texts are used: "Go to the regular and guest lists" above the stage, "Go to cast members and their hit movies" under the Guests list |
| D2 | Cast member mark is a cube (U2.4); content strings say "circle" | Instruction line stays verbatim ("Select a circle for details."). The conditional key line "Every cast member circle is the same size." has no cast circles to describe, so the key uses the UX words "All cubes are the same size." |
| D3 | The drag switch on a mouse: its constant label "Drag to turn the view" would read "off" while a mouse drag always turns (U1.2) | On coarse pointers the switch reads "Drag to turn the view" (lead row 2). On fine pointers the same switch reads "Scroll to zoom" (content's own verb phrase), because that is what it changes there. Instruction line on a mouse with the switch off: "Drag to turn the view. Hold Ctrl or Cmd and scroll to zoom. Select a circle for details." (content's first and last sentences around the UX hint) |
| D4 | Movie label text: U4.2 "title, year, amount"; C4 "title only" | Title only; year added when two drawn movies share a title (content wins on strings). More titles fit |
| D5 | Movies under the setting: U4.5 and U5.1 draw the named one hollow; C0.5 says not drawn | Drawn hollow for the one movie the owner named, beside Rory Gilmore, with no line; the details list the "under" lines in the lists' existing wording |
| D6 | Summary: U8.1 lists the shared movies by title; C13.4 fixes the sentence with a count | Content's sentence verbatim. The titles are one scroll away in "Movies they share". Flagged: a count stands where U9.3.10 wants the list |
| D7 | Key amounts: U2.5 "$250 million, $1 billion, $2.9 billion"; C2 "$100 million, $500 million, $2 billion" | Content's. The UX qualifier "at the starting zoom" becomes one more sentence under the key |
| D8 | "Explore"-era strings with no content slot: "Turn left", "Turn right", "Tilt up", "Tilt down", "Try again", "Show {n} more cast members", "Go to a cast member", "Lists: the same data as text", the lists note, the batch sentence, the left-out sentence, "Movie under the setting, not counted" | UX wording with "film" to "movie" and "3D view" to "the drawing" (lead row 3) |
| D9 | U4.5's "Shares a film with" lines | Not built: the content designer's card is the full card. A movie's title in the card is a button that shows its cast members |
| D10 | Search in the lists (lead row 6) | A list row also matches when one of that person's hits, or the shared movie itself, matches by title. Otherwise typing a movie title, which the label invites, would empty all three lists |
| D11 | Lines (T7.1 says one `LineSegments`; U5.3 says 1.5 CSS px wide) | One `Mesh` with one `BufferGeometry` of flat ribbons, rebuilt on camera change. WebGL lines are one device pixel wide, which is 0.5 CSS px at 2x |
| D12 | Escape: U6.2 "stops exploring"; C13.1 "Escape closes details" | First Escape closes the details if any are open; otherwise it turns the switch off |

## Acceptance points

### Request (owner-direction.md)
| # | Point |
|---|---|
| R1 | Two kinds of body are drawn: cast members and movies |
| R2 | A line joins each movie to every drawn cast member in it |
| R3 | A movie's on-screen disc area is proportional to worldwide box office |
| R4 | Movie titles are in the drawing as text, without a tap (as many as fit; counts reported for lead row 11) |
| R5 | A filter on cast members by episodes |
| R6 | three.js, 3D, drag to turn, zoom |
| R7 | The lists stay below as the text view |

### Lead resolutions
| # | Point |
|---|---|
| L1 | Content strings verbatim; "movies" never "films"; no "3D" or "WebGL" visible or in an accessible name |
| L2 | Drag switch: off on load on coarse pointers; on = `touch-action: none`; `aria-pressed` and a check mark |
| L3 | The no-content-string buttons listed in build.md |
| L4 | `#p<id>` and `#m<id>` only, digits, must exist and be drawn; camera never in the address |
| L5 | `?bar=`, `?eps=` (1, 5, 10, 50, 100), `?guests=1`; anything else ignored |
| L6 | One search field, label "Find a character, actor or movie" |
| L7 | Episode filter changes the drawing only; lists keep their structure and "Include guests" |
| L8 | Two native selects above the stage; no live counts in options |
| L9 | 40 cast members per batch; hard caps 2,000 bodies, 10,000 lines, 150 labels asserted in code |
| L10 | Only `three` and `OrbitControls` vendored; no layout library |
| L11 | Titles labelled by priority; counts at Reset at 390 and 1280 in build.md |
| L12 | `failIfMajorPerformanceCaveat: true`, no override in the page |

### Security (T-items)
| # | Point |
|---|---|
| T1.1–T1.4 | Registry tarball, scratch dir outside the repo, pinned 0.187.0, cooling-off, integrity against registry and the constraint file, signatures, audit, tag diff |
| T1.5 | Vendor files byte-identical to the tarball except the one specifier line in `OrbitControls.js` |
| T1.6 | README provenance table; a test recomputes sha256 of every vendor file and the entry script's SRI |
| T1.7 | Sink greps on every vendored file return nothing outside comment lines |
| T1.8–T1.10 | Manual update procedure in the README; `LICENSE` committed |
| T2.1 | `vendor/three/` holds exactly four files |
| T2.2 | No bare `from 'three'`, no import map |
| T2.3 | Unminified, under 2.5 MB |
| T2.4 | One module script with `integrity`; a missing vendor file leaves the lists working and the console free of uncaught errors (Changed: the module is `stage.js`) |
| T2.5, T2.6 | Named imports only, no loaders; adds `BoxGeometry`, `DoubleSide`, `BackSide` |
| T3.1–T3.4 | CSP unchanged, zero violations, no eval-class code |
| T4.1–T4.4 | Labels through `textContent`; classes are literals; measuring text uses a fixed literal font |
| T5.2–T5.5 | No simulation; layout from copies; every number finite and clamped before it reaches a buffer |
| T6.1, T6.2 | No renderer-info reads; no export of the drawing buffer |
| T7.1 | Hard caps checked before any three object exists |
| T7.2 | Pixel ratio at most 2, buffer at most 4,000,000 px |
| T7.3 | Render on demand; no frame while hidden or off screen |
| T7.4 | Context loss handled; at most 3 rebuilds |
| T7.5 | Pick on tap only |
| T8.1–T8.4 | Controls disposed; no `listenToKeyEvents`; hit to data through an integer; `eps` from a fixed list; no clipboard, share or window.open |
| T9.1 | No relationship language |

### UX (U-items)
| # | Point |
|---|---|
| U1.1 | Stage 48svh (300 to 480 px) on a phone, 560 px on desktop, in page flow |
| U1.2 | Switch off: page scrolls over the stage; on: drag turns, pinch zooms; mouse drag always turns; wheel needs Ctrl or Cmd unless the switch is on |
| U2.1–U2.5 | Radius = R_max × √(box office ÷ largest); no floor; 1.5 px ring on small movies; orthographic; cubes one size; size key at the Reset scale |
| U3.1–U3.4 | Deterministic layout, no hub, cast members on a helix with sharers adjacent, movies around their cast member, shared movies between; tilt ±80°, zoom 0.5 to 8; cast members with no hit not drawn and counted in the summary |
| U4.1–U4.6 | HTML labels by priority, never overlapping each other; tap picks within 22 px; details in page flow; selection from outside recenters |
| U4.7 | Changed by lead row 4 (integer ids, no camera in the address) |
| U5.1–U5.4 | Cube and sphere; key; selected ring 3 px, neighbours 2 px, rest dimmed; search removes non-matching bodies |
| U6.1–U6.3 | Eight real buttons, 48 px; keys on the focused stage; no motion without input |
| U7.1–U7.4 | Selects, order of the page, cap with "Show more", the lists note |
| U8.1–U8.5 | `aria-hidden` canvas and overlay; fallback block; context-lost line; lists under one heading |
| U9.1 | First screen at 390 × 844 measured and reported |
| U9.3 | The fifteen must-nots |
| U10 | `tests/capture.js` takes the set |

### Content (C-items)
| # | Point |
|---|---|
| C0–C1 | Names, H2, lead |
| C2 | Key |
| C3 | Episode label, options, status sentence |
| C4 | Labels and the two cards, "Close details" |
| C5, C13.4 | Accessible name, description, link |
| C6 | Shared-only switch |
| C7 | Three empty states |
| C9 | Search label (lead row 6 wording), noscript line, billing note under the key |
| C11 | Plural forms, "has" and "have" |
| C13 | Instruction line by input, buttons, fallback and stopped sentences, loading line |

## Tests

| Suite | Adds |
|---|---|
| `logic.test.js` | Radius ∝ √box office over every drawn movie; same input gives the same positions; no `Math.random` in the sources; 40 per batch and earlier batches do not move; hard caps refuse; every position finite; no body fully behind another at the Reset view at the default; label placement never overlaps; pick rules; `eps` steps equal the select; vendor sha256 and SRI equal the README; the constraint greps over `app.js`, `logic.js`, `stage.js`, `index.html` |
| `page.test.js` (Chromium with the GPU flags) | Drawing appears with zero console messages and own files only; orthographic camera; tap selects and fills the details; the two selects and the address; `?eps=` and hash fallbacks; drag switch toggles `touch-action`; buttons and keys move the view and stop at limits; no frame while idle; fallback when WebGL is refused (default launch) and when a vendor file is missing; context loss; search; cap and "Show more"; first screen and no sideways scroll at 390 px; the existing list tests moved to the new markup |
| `capture.js <url> <outdir>` | The UX capture set through the page's own buttons and keys at scale 1, `share-390.png` and `share-1280.png` at scale 2, and `evidence.json` for the DOM items |

## Built by me, delegated

All of it by me. The pieces share one state and string contract and none is mechanical enough to hand off without re-deriving it.

## Deploy

One commit on `main`, explicit paths, no push (the `git-push` job publishes within 5 minutes). Then `tests/capture.js https://robbybro.com/artifacts/gilmore-cast/ docs/review/2026-12-10-gilmore-cast-tree/captures/`, captures not committed.
