---
verdict: PROCEED
date: 2026-12-10
panel: ux-researcher, content-designer, security, eng (db-admin not seated: no schema, no table, no writer)
readers: ux-researcher.md, content-designer.md, security.md, eng.md
round2: ux-researcher.round2.md, content-designer.round2.md, eng.round2.md (packet: round2.packet.md); security not seated in round two (0 P1, 0 P2 in round one, nothing in the packet in its domain)
constraints: owner-direction.md, ux-researcher.constraints.md, content-designer.constraints.md, security.constraints.md, lead.resolutions.md
commits: c1004fe..e06ad9a (the drawing, the label pass) reviewed; fix pass 2664f97 not re-reviewed by the seats
mode: auto (no owner gate; review ran on the deployed page)
---
# Review — the 3D drawing of cast members and their hit movies

## Verdict
PROCEED, with the phone view open to the owner. The owner asked for a network of cast members and movies, movie size by box office, in three.js, 3D, draggable and zoomable, with a filter by episodes. That is live. Round one found 6 P1 and 17 P2; round two falsified one claim and half of another; every P1 and 15 P2 are fixed in `2664f97`. That fix pass passed the builder's tests (script 61, logic 49, browser 55) and was not sent back through the seats. Chromium only: nothing was run on a phone, in Safari or in Firefox, and no test drives a real pinch.

## What the owner asked for, against what is live
| Asked | Live |
|---|---|
| Cast members and movies as nodes, lines from each movie to its cast members | Yes: 26 cast members, 75 movies, 80 lines at the default choices |
| Movie node size = gross | Yes: disc area proportional to worldwide box office, flat projection, no minimum size (eng measured the drawn pixels within 1 px) |
| three.js, 3D, draggable, zoomable | Yes: three 0.187.0 vendored; drag turns, Control or Command + scroll zooms, buttons for zoom, turn, tilt and reset; on a phone dragging is off until "Drag to turn the view" is switched on |
| Filter by number of episodes | Yes: 1, 5, 10 (default), 50, 100 |
| Filter by screen time | No: not in the data |
| "See the actual movies" | Desktop: 45 of 75 titled at the Reset view, 52 with "Show movie titles" on. Phone: 1 of 75, 17 with the switch on; a selected cast member's movies are listed directly under the drawing |

## Findings (every line tagged with its seat)
| # | Sev | Finding | Seat | Round two | Disposition (lead) |
|---|---|---|---|---|---|
| 1 | P1 | Phone: a tap's details were about 600 px below the stage | ux 1 | held | Fixed: G1 |
| 2 | P1 | Phone: 2 of 75 titles at the Reset view; movies 4 to 22 px | ux 2 | held | Fixed in part: G2 ("Show movie titles": 17 of 75), G5 (largest movie labelled with its amount). Open to the owner |
| 3 | P1 | Hint said "Pinch to zoom" while a pinch zooms the page | content 1, ux 3 | held | Fixed: G3 |
| 4 | P1 | "40 of 364 … 330 have no movie": two disjoint groups | content 2, ux 6 | held | Fixed: G3 |
| 5 | P1 | "18 cast members have no movie" beside a link that does not lead to them | content 3 | held | Fixed: G3 |
| 6 | P1 | "Only movies with two or more cast members" drew one-cast-member movies once the cap applied | eng 1 | held (reproduced twice) | Fixed: G8, with a test at the capped choices |
| 7 | P2 | "Show 40 more" took up to 0.9 s per press; layout reran on resize and dropped the view | eng 2, 8 | held (0.9 s only at the last presses) | Fixed: G9 (25 to 64 ms per press at 4 times throttle). A rotation with all 494 shown: 368 ms whole task |
| 8 | P2 | Labels drift off cubes when the view is turned; tests modelled a cube as an ellipse | eng 3 | held (5.6 px, 8.7 px) | Fixed: G10 |
| 9 | P2 | Size test read a data value, not the drawing | eng 4 | held | Fixed: G11 (halving the radius now fails it) |
| 10 | P2 | Size cannot be decoded at the stage; smallest key circle 4 px | ux 4 | distance falsified (300 px, not 800); the 4 px half held | Fixed: G5 |
| 11 | P2 | Titles over other circles; label pairing in dense spots | ux 5 | held | Fixed in part: G6 (no title over another movie). Cost: a selected cast member's movies titled 11 of 14 at 1280 px (was 14), 0 of 14 at 390 px (was 3). Leader lines rejected |
| 12 | P2 | Stopped drawing left live-looking controls | ux 7, content 8 | held | Fixed: G7, extended by the builder to the nothing-to-draw states |
| 13 | P2 | Dense clusters: the reader cannot tell which body a tap picks | ux 8 | held | Fixed: G1 (name first, second tap cycles) |
| 14 | P2 | A 1280 px capture showed a 688 px stage with clipped labels | ux 9 | NOT TRUE (eng: the capture script cropped; the stage is 880 px) | Capture script fixed: G13 |
| 15 | P2 | Strings: "circle" for a cube, "setting" for two controls, summary length, blank first option, key sentences, lists heading | content 4–7, 9–11 | held | Fixed: G3, G4 |
| 16 | P3 | Stale address after a filter removes the selection; rebuild counter; `matchMedia` guard; tap slop; ø fold | eng 6, 7, 9, 11, 12 | not in packet | Fixed: G12 |
| 17 | P3 | Key follows live zoom; label element churn; three.js loads on every visit (about 430 KB on the wire); one 300-line layout function | eng 5, 10, 13, 14 | not in packet | Punt |
| 18 | P3 | No provenance attestation for three; no runtime integrity on vendored modules; GitHub Pages headers | security | not in packet | Accepted, recorded |

## Falsified in round two
- The 1280 px stage is not 688 px wide (ux 9): `tests/capture.js` took an element screenshot of the 688 px section; `evidence.json` records the stage at 880 px (eng).
- The size key is about 300 px below the stage on a phone, not 800 (ux 4, corrected by ux in round two).

## Dissent and cross-seat notes
- **ux-researcher against the form (logged before the build):** 3D hides bodies behind each other and depth carries no data; a canvas that owns gestures can trap phone scroll; motion costs battery and comparison. The owner chose the form.
- **Labels (lead row 13 against UX 4.1):** UX: an overlapping label is hidden, never shifted. Lead: eight flush positions and a halo, so every cast member is named. UX's argument (shifted labels are harder to pair) stands in its file; G6 answers part of it.
- **Content item 4, one string (lead against content):** content wanted "Movie you searched for that earned under {amount}". The hollow mark is the one movie the owner named, drawn with or without a search, so that sentence would be untrue. Kept: "Movie that earned under {amount}".
- **Lead-composed strings not yet ruled on by content:** "Show movie titles", the label "{title}, {amount}" on the largest movie, "Turn left", "Turn right", "Tilt up", "Tilt down", "Try again", "Show 40 more".
- **Builder → ux:** with a long selection (692 px of details for Sookie St. James at 390 px) the buttons sit below the details, so Zoom in can be pressed with the stage off screen. Not dispositioned.

## Owner overrides
- UX items 16 and 38 of 2026-12-08 (no node-link network, no chart library, no canvas): overridden by the owner on 2026-12-10, three messages, recorded in owner-direction.md. The seat's argument: regulars share five movies, so a network is mostly isolated clusters, and it needs drag and pinch on a phone. No change to the seat's Learned log: a one-off choice of form, not a rule.

## Open to the owner
1. Phone: should tapping a cast member zoom the drawing to that person's movies (the UX rule today is that a tap never moves the view)?
2. Headshots (still barred by the CISO).
3. The default of $100 million.

## Platforms
| Platform | Status |
|---|---|
| Chromium with hardware WebGL, 1280 px and 390 px | verified (captures, browser suite 55 of 55) |
| Android Chrome on a phone | reasoned, unverified on hardware |
| iOS Safari (module script with `integrity`, `touch-action`, pinch) | reasoned, unverified on hardware |
| Firefox, desktop Safari, screen readers | unverified |
