---
verdict: PROCEED
date: 2026-12-08
panel: ux-researcher, content-designer, security, eng (db-admin not seated: no schema, no table, no writer)
readers: ux-researcher.md, content-designer.md, security.md, eng.md
round2: ux-researcher.round2.md, content-designer.round2.md, security.round2.md, eng.round2.md (packet: round2.packet.md)
constraints: ux-researcher.constraints.md, content-designer.constraints.md, security.constraints.md, lead.resolutions.md
commits: d77c040..c62a721 (build) + fix pass c62a721..0a23066
mode: auto (no owner gate; review ran on the deployed page)
---
# Review — Where the Gilmore Girls cast went

## Verdict
PROCEED. No seat found a P1 on the deployed page. An independent recount from the raw pull matched every hit count (eng), the key is in no file or history (security), and the first phone screen answers the ask (ux). 19 P2 were raised; 17 are fixed in the fix pass, 2 rejected with reasons. Not verified on hardware: iOS Safari, Android Chrome on a phone, Firefox, desktop Safari, screen readers (Chromium only, at 390 px and 1280 px).

## Findings (every line tagged with its seat)

| # | Sev | Finding | Seat | Round two | Disposition (lead) |
|---|---|---|---|---|---|
| 1 | P2 | Search field at the bottom of Guests, filters lists out of sight; tally not links | ux 1, content 5, 6 | held | Fixed: F1 |
| 2 | P2 | `fetch.py` writes an empty data file and exits 0 if a source field is renamed; page shows empty lists with no error | eng 1 | held (reproduced twice) | Fixed: F2 |
| 3 | P2 | Zero-hits list runs character and actor together ("GilSebastian Bach") for copy and screen readers | content 2, ux 5 | held | Fixed: F3 |
| 4 | P2 | 679 movies and 40 people published that no page state can show | security 1 | held (eng reproduced; ux marked not true outside its domain, weight zero) | Fixed: F4 |
| 5 | P2 | "Include guests" shows its state by fill alone and competes with the selected setting | ux 3 | finding held; remedy "flip the label" falsified (content) | Fixed: F5, label kept, outline + check mark |
| 6 | P2 | Guest ranking is topped by generic characters (Nurse, Waitress) | ux 4 | held | Fixed: F6, guests lead with the actor |
| 7 | P2 | Shared-movies lead line says "cast members" while the default counts regulars | content 1 | held | Fixed: F7 |
| 8 | P2 | One comma separates characters from each other and from the actor | content 3 | comma half held; "duplicates shown twice" falsified (0 of 734) | Fixed: F8 |
| 9 | P2 | Biggest-hit line has no label | content 4 | held | Fixed: F9 |
| 10 | P2 | Search status gives bare section names | content 5 | held | Fixed: F1 |
| 11 | P2 | "Try the character's first name" is wrong for actor searches | content 7 | held | Fixed: F10 |
| 12 | P2 | Zero-hits sentence does not say whose movies | content 8 | "has no subject" falsified; the referent gap held | Fixed: F11 |
| 13 | P2 | Expired state gives no next step | content 9 | held (ux rates it P3) | Fixed: F12 |
| 14 | P2 | Person buttons do not name their action | content 10 | held | Fixed: F13 |
| 15 | P2 | Row title "Richard Gilmore, Richard Gilmore (archive sound) (uncredited)" | ux 2, security 5 | split: see Dissent | Fixed in part: F14 drops the archive role in the data; other strings stay verbatim |
| 16 | P2 | Opening a row pushes the others off screen; make rows single-open | ux 6 | "nothing closes it" falsified | Rejected: breaks comparing two people |
| 17 | P2 | Shared-movie lines wrap and mix link with plain text | ux 7 | held | Fixed: F8 |
| 18 | P2 | Search label should say it covers all three lists | content 6 | held | Fixed: F1 |
| 19 | P2 | "Include guests" state in words (cross-seat note) | content 11 | n/a | Covered by F5 |
| 20 | P3 | `replaceState` on every keystroke; WebKit limits 100 calls per 10 seconds | eng 2 | held | Fixed: F15 |
| 21 | P3 | Pull date read from file times; a copied cache looks new | eng 3 | held | Fixed: F16 |
| 22 | P3 | "Under $100 million:" wording; footer sentences merged; jump-line name; Guests count | content 13, 15, 17, 18 | not in packet | Fixed: F17, F18 |
| 23 | P3 | Unknown-box-office disclosure sits mid-page | ux 12 | not in packet | Fixed: F19 |
| 24 | P3 | Page tests fail on the expiry date; Firefox radio restore | eng 6, 11 | not in packet | Fixed: F20 |
| 25 | P3 | README gaps; build.md omits two unplanned API calls; six-month date for the scratch data | eng 8, security 8, 9 | not in packet | Fixed: F21; calendar event created by the lead (2027-05-07) |
| 26 | P3 | Raw cache files mode 644; second raw copy under the temp folder | security 7 | not in packet | Fixed by the lead: chmod 600, temp copy deleted |
| 27 | P3 | Bar scale footnote, heading sizes, dark selected look, column head merge | ux 8–11 | not in packet | Punt |
| 28 | P3 | 5xx retry, resumable refresh, fragment build of the unknown list, Playwright declared nowhere | eng 4, 5, 7 | not in packet | Punt |
| 29 | P3 | Residuals: no frame-ancestors on GitHub Pages; data file is publicly downloadable; git history keeps old data files; key shared with another tool | security 10 | not in packet | Accepted, recorded |

## Falsified in round two
- "Exact duplicate characters are shown twice" (content 3): not true, 0 of 734 published people have a repeated character (ux, security, eng).
- "The zero-hits sentence has no subject" (content 8): it has one; the defect is that it does not say whose movies (ux, content).
- "Nothing closes an opened row" (ux 6): the row's own summary closes it (ux).
- Remedy "flip the label to Hide guests" (ux 3): a label that changes while `aria-pressed` changes announces the state twice (content).

## Dissent and cross-seat notes
- **Billing words (ux vs content, pre-build):** ux wanted "1st, lead / 39th, small part"; content won ("Billed 1st", never a size word) because billing is not role size. ux keeps its argument: the row shows a count with no hint of lead versus cameo until opened.
- **Headshots (ux vs security, pre-build):** security barred all images (The Movie Database terms; visitor address leak when hotlinking). ux dissent: without photos the page cannot help the owner point at the actor he described. Open to the owner under security 3.3.
- **Row title (ux 2 vs content 16 vs security 5):** ux: show only the lead character. content: names verbatim from the source. security: "(archive sound)" must go because it implies a death. Lead: drop archive roles in the data (security's domain), keep everything else verbatim (content's), reject the display trim (ux dissent logged).
- **Guests lead with the actor (lead vs content constraint 6):** content required character first everywhere. Lead overrode for guests only, on ux 4's evidence. Content's argument stands in its file.
- **Unrenderable data (ux, cross-seat):** ux marked the 679/40 count not true; outside its domain, weight zero; eng and security reproduced it.
- **Cross-seat (ux → data):** are Audrey Wasilewski (12), Kimberly Bailey (6) and John H. Tobin (7) each one real person on The Movie Database? Counts match the raw pull (eng); identity on the source's side is unverified.
- **Cross-seat (eng → security policy):** the person-level adult flag drops one performer's mainstream credits. Stays under security 5.7; open to the owner.

## Owner overrides
none (auto mode; the owner has not seen the page yet). Open to him: headshots; the default setting ($100 million leaves out the one movie he named); the adult-flag rule.

## Platforms
| Platform | Status |
|---|---|
| Desktop Chromium, 1280 px | verified (captures, browser suite) |
| Chromium at 390 px with touch | verified (captures, browser suite) |
| Android Chrome on a phone | reasoned, unverified on hardware |
| iOS Safari | reasoned, unverified on hardware |
| Firefox, desktop Safari, screen readers | unverified |

## v2 note (after the fix pass, 2026-12-08)
Fix pass `0a23066`: F1–F21 applied; 2 built differently and accepted by the lead (F8: the unknown-box-office list stays one line per person; F16: the pull date is recorded once per lookup phase). Tests after the fix pass: script 61 of 61, page logic 20 of 20, browser 25 of 25 (builder's run; not re-run by a review seat). The lead recaptured the live page at 390 px and 1280 px, light and dark: 0 console errors, no sideways scroll, numbers unchanged (Melissa McCarthy 14, Sean Gunn 9). Published data after pruning: 3,814 movies, 694 cast members. Consequence of F1: the first phone screen shows four regular rows, not five. The fix pass itself was not sent back through the seats.
