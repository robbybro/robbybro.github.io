# Fix list after the two review rounds (lead, 2026-12-08)

Round one: 0 P1, 19 P2. Round two falsified: the "exact duplicate characters are shown twice" half of the comma claim (0 of 734 people have one), "the zero-hits sentence has no subject" (it has one; the gap is whose movies), "nothing closes an opened row" (the row's own summary does), and the remedy "flip the label to Hide guests". Everything below survived. Each line is tagged with the seat that owns it.

## Fix now

| # | Fix | Seat |
|---|---|---|
| F1 | Move the search field out of Guests to directly under the jump line, above the hit control. Label: "Find a character or actor in all three lists". Status line under it, shown only while the field has text: "Matches: 12 regulars, 3 shared movies, 4 guests." (plural() each; zero reads "0 regulars"), and each of the three parts is a link to its section (#most-hits, #connected, #guests). | ux 1, content 5, 6 |
| F2 | `fetch.py`: floor check before writing. Refuse to write and exit non-zero, naming what is short, if the build yields fewer than 40 regulars, fewer than 500 people, or fewer than 1,000 movies, or if more than 5% of cast records were dropped for a bad field. `app.js`: an empty or missing `people` or `movies` array shows the load-error state. Add a test for each. | eng 1 |
| F3 | Zero-hits list: a real text node between character and actor so the line reads "Gil, Sebastian Bach" (no CSS-only gap). | content 2, ux 5 |
| F4 | `fetch.py`: publish only records the page can render at some setting. Prune the 679 movies and 40 people no state reaches; add a test that every published movie and person is reachable (a hit at $25 million or more for someone listed, an "under" line, or the unknown-box-office list). | security 1 |
| F5 | "Include guests": label never changes. On = outline button, bold, with a visible check mark before the label (a real text glyph or a CSS-drawn mark with `aria-pressed` carrying the state for screen readers); not a filled button. | ux 3, content round two |
| F6 | Guests rows lead with the ACTOR, character second ("Jon Hamm" / "Peyton Sanders, 1 episode"). Reason: for a guest the actor is the name a reader knows; the character is "Nurse" or "Waitress". Regulars stay character first. Shared-movie lines follow the same rule per person (regular: character first; guest: actor first). This overrides content constraint 6 for guests only (lead call on hierarchy, UX domain). | ux 4, lead |
| F7 | Shared-movies lead line, computed: guests off = "Movies with two or more regulars, at $100 million or more worldwide."; guests on = "Movies with two or more regulars or guests, at $100 million or more worldwide." | content 1 |
| F8 | Shared-movie cast lines: two lines per person. Line one is the lead name (the link/button). Line two, muted: the other name · "N episodes" · "Billed Nth", separated by " · ". Several characters stay comma-separated among themselves. | content 3, ux 7 |
| F9 | Row line under the names gets its label: "Biggest hit: Avengers: Endgame, $2.9 billion". | content 4 |
| F10 | No-match text in all three places: "No cast member matches. Try a first name." | content 7 |
| F11 | Zero-hits sentence: "No regular has a movie that earned $100 million or more worldwide." (wording from round two). "0 hits" and the next-lower button stay. | content 8 |
| F12 | Expired state: "The cast data is more than six months old, so this page no longer shows it. It needs a refresh before the lists come back." | content 9 |
| F13 | Person buttons in shared movies: `aria-label` = visible name + ", go to their hits". | content 10 |
| F14 | `fetch.py`: drop a series role whose character contains "archive" (case-insensitive), with its episodes, the same way movie credits with "archive footage" are dropped. "(uncredited)" and every other source string stay verbatim. Expected effect: Edward Herrmann reads "Richard Gilmore". Report his new episode count. | security 5 (rule 5.4), lead |
| F15 | `writeUrl`: call `history.replaceState` only when the address actually changes, inside try/catch. | eng 2 |
| F16 | `fetched`: record the pull date when a raw file is fetched (a sidecar `pulled.json` in the raw cache, written once per pull and never from mtime); for the files already in the cache, seed it with 2026-12-08. A copied cache must not look newer. Test it. | eng 3 |
| F17 | "Under" lines: "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million." (same form everywhere). | content 13 |
| F18 | Footer: the votes sentence and the episodes sentence are two separate lines. Jump line `aria-label`: "Jump to a section". Guests subline: "Guests ({N} with hits) · Fewer than 10 episodes". | content 15, 17, 18 |
| F19 | Move the "Box office unknown for N movies" disclosure to the foot of the page, just above the source lines. | ux 12 |
| F20 | Tests: pin the page tests' clock to the pull date + 1 day so they do not fail on the expiry date; `autocomplete="off"` on the six radios. | eng 6, 11 |
| F21 | README: a pull needs network and Keychain access; a full `--refresh` is about 5,500 calls; on the 2027-05-07 deadline also delete `~/.cache/gilmore-cast/raw/` and `~/git/ideas/gilmore-cast/research-data/*.out.txt` if the data is not refreshed. build.md: add the two unplanned real API calls made during the network-off test. | eng 8, security 8, 9 |

## Not fixing (dispositions)

| Finding | Disposition |
|---|---|
| Opening one row should close the others (ux 6) | Rejected: round two showed the row closes by its own summary, and single-open breaks comparing two people. |
| Row title should show only the lead character (ux 2) | Rejected in favor of the content designer: names stay as the source gives them; F14 removes the one four-line case. UX dissent logged. |
| Bar scale footnote, heading sizes, dark-mode selected look, column head merge (ux 8–11) | Punt: P3, no reader error shown. |
| 5xx retry and resumable `--refresh`; building the unknown list in a fragment; `package.json` for Playwright (eng 4, 5, 7) | Punt: P3; the pull is run by hand twice a year. |
| Footer line (d) wording "fetched", "box-office" (content 14) | Rejected: the CISO's text stands as written. |
| Person-level adult flag drops one performer's mainstream credits (eng cross-seat) | Stays: security rule 5.7. Open to the owner. |
