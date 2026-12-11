# Lead resolutions: the 3D drawing (2026-12-10, before the build)

The builder follows `owner-direction.md` first, then `security.constraints.md`, `ux-researcher.constraints.md` and `content-designer.constraints.md` in this folder, and the 2026-12-08 files where these are silent. Where two seats disagree, this file decides, by domain.

| # | Topic | Decision (lead) | Won / lost |
|---|---|---|---|
| 1 | Every visible string and accessible name | The content designer's file is verbatim. Wherever the UX file words a string differently ("film", "3D view", "WebGL", "Explore / Stop exploring", "Tap a cast member or film.", "The 3D view needs WebGL…", "The 3D view stopped…", the stage's accessible name), use the content designer's string for that slot. The page says "movies", never "films"; "3D" and "WebGL" are not visible or in accessible names. | content wins, ux loses (strings) |
| 2 | The phone drag switch | UX's mechanism (off by default on coarse pointers; on = `touch-action: none`, drag turns, pinch zooms). Content's label "Drag to turn the view", constant, state by `aria-pressed` plus a visible check mark as on "Include guests". | ux form, content words |
| 3 | Buttons with no content string | "Turn left", "Turn right", "Tilt up", "Tilt down", "Try again", "Show 40 more", the "Go to a cast member" select label: use the UX wording for now with "film" → "movie"; list them in build.md for the content review. | lead, pending content |
| 4 | Selection in the address | Never a slug made from a name. Cast member: the existing `#p<integer id>`. Movie: `#m<integer id>`. Same validation as today (digits only, must exist in the data and be drawn). The camera is never in the address. | security wins, ux loses (UX 4.7 slug form) |
| 5 | Query string | `?bar=` (existing six values), `?eps=` (one of 1, 5, 10, 50, 100), `?guests=1` (existing, lists only). Anything else is ignored. | security |
| 6 | Search | One field for the whole page. It matches character, actor and movie title; in the drawing it applies the UX rule (non-matching bodies removed), in the lists the existing rule. Label (lead-composed, for content review): "Find a character, actor or movie". | lead |
| 7 | Who is drawn vs who is listed | The episode filter decides who is in the drawing only. The lists below keep their own structure (Regulars, shared movies, Guests) and their own "Include guests" switch; the episode filter does not hide list rows. The box-office setting drives both. | lead (content's cross-seat question) |
| 8 | The two settings' form | Two native selects above the stage (UX 7.1), replacing the radio grid; option words from the content designer; live counts in the options only if the content file gives the wording, otherwise none. | ux form, content words |
| 9 | Caps | UX's cap (40 cast members at once, "Show 40 more") is the working cap; the CISO's hard caps (2,000 bodies, 10,000 lines, 150 labels) are the backstop and are asserted in code. | both |
| 10 | Layout library | None needed: the UX layout is deterministic (no force simulation). Vendor only `three` and the one controls addon (and `CSS2DRenderer` only if used; UX 4.1 asks for HTML labels positioned by script, which needs no addon). No `d3-force-3d`, no `3d-force-graph`. | security, ux |
| 11 | "See the actual movies" | Owner's first message. The drawing labels as many movie titles as fit (UX 4.2 priority order; more appear on zoom); selecting a cast member lists every one of their movies in the panel; the lists stay below. If at the Reset view at 1280 px fewer than half of the drawn movies carry a visible title, say so in build.md: the lead will raise it with the owner. | lead |
| 12 | Software rendering | `failIfMajorPerformanceCaveat: true` stays (CISO). Tests and captures run Chromium with hardware acceleration flags; no query-string or other override is added to the page to bypass it. If hardware WebGL cannot be had in the test browser, stop and report. | security |

## Dissent logged (ux-researcher, one line each, from its file)
- 3D hides bodies behind each other and depth carries no data.
- A canvas that owns gestures can trap phone scroll.
- Motion costs battery and comparison.

## Added after the first build (2026-12-10): labels
| # | Topic | Decision (lead) | Won / lost |
|---|---|---|---|
| 13 | UX 4.1 ("a label that would overlap is hidden, not shifted") against UX 4.2 ("every cast member is labelled at the Reset view") and owner-direction item 4 (movie titles visible) | First build: 18 of 26 cast members named and 18 of 75 movies titled at 1280 px; 6 and 4 at 390 px. Ruling: labels take the first free of eight positions flush against their body, may cover a sphere that is not theirs (with a halo), never another label or a cube; every cast member named; at least half the movies titled at 1280 px; selecting a cast member titles all their movies. | owner direction and UX 4.2 win; UX 4.1 loses (dissent: shifted labels are harder to pair with their body) |
