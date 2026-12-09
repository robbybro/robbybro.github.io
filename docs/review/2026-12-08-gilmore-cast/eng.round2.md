---
seat: eng
agent: hatch-eng (fresh instance, no part in the build)
round: 2
date: 2026-12-08
---

# Engineer round 2: gilmore-cast, claims checked against code and data at c62a721

Read-only. No call to The Movie Database. Tools: node on `data/cast.js` through `app.js`'s own exports; `fetch.py` driven with a fixture raw cache in a temp folder; the 390 px capture; one fetch of WebKit's `History.cpp` (2026-12-08).

"OFF-QUESTION" as used here: the claim's substance is a copy, layout or visual-design judgment (UX and content seats), not a checkable statement about what the code does. Its factual premise, where it has one, is still reported.

## NOT TRUE

- 8 (second half only). "exact duplicate characters are shown twice" is false. `build_people` accumulates roles in a `Counter` keyed by the cleaned string (`model/fetch.py:264-270`), and `build_output` writes its keys (`fetch.py:346-351`), so a person cannot carry the same character twice. Reproduced on the published file: people with duplicate entries in `characters` = 0 of 734, also 0 when compared case-insensitively. The first half is true: `castRest` (`app.js:254-258`) joins characters with ", " and then adds ", " + actor, e.g. "Mr. Fink, Town Elder, Alfred Dennis, 2 episodes, Billed 69th" (Catch Me If You Can, order 68, data confirms).

## OFF-QUESTION

- 1 (the move; premise true: `index.html:79-83` puts the field in Guests, `find-status` is plain text at `app.js:420-422`, the full page capture is 7,238 px tall, "about 6,000 px" not measured separately).
- 5 (label and fill: copy and look; premise true, `index.html:54` label constant, `style.css:175-180` fill).
- 6 (the remedy is a ranking and display decision; premise true: "any credited part" is the lead's data rule; Sandra and Nurse are rows 3 and 4 at $100 million, Luke's Diner Patron row 12, Waitress rows 16, 18, 21 at $100 million and row 2 at $1 billion; rows 1 and 2 at $100 million are named characters, so "top rows are generic" is half right).
- 9 (no label on the biggest-hit line: true, `app.js:287`, `style.css:122` adds none; wording and labelling are content's).
- 10, 12, 13, 21 (strings are exactly as quoted: `app.js:420-422`, `app.js:383`, `index.html:21`, `index.html:80`; whether they are good copy is content's).
- 15 (remedy; premise true: the row exists, Edward Herrmann, characters "Richard Gilmore" and "Richard Gilmore (archive sound) (uncredited)", and `390-bar25-fold.png` shows four lines at 390 px; "implies the actor is deceased" is an inference, not checkable).
- 16 (a data-policy rule, not a statement about behavior; the code conforms: exact-string merge only, `fetch.py:264-270`; `clean` does also NFC-normalize, strip control characters and cut at 200 characters, `fetch.py:67-77`, so "verbatim" is not literal. It sits against 15; the lead decides which wins).
- 17 (remedy; premise true: first regular has 14 hits at $100 million so 14 list lines, `details` rows are independent and `state.open` is a Set, `app.js:235,311-314`).
- 18 (layout; premise true: link is a `button` plus a text node, `app.js:343-347`; two lines at 390 px not re-measured here, the UX capture shows it).

## Attempted falsification, claims stand

- 2 TRUE. Reproduced: two series files whose entries use `episode_total` instead of `total_episode_count`, temp raw dir, `fetch.main()` printed "left out: cast members left out (bad field): 2", "wrote data/cast.js: 0 cast members, 0 movies", returned normally (exit 0), file body `"people":[\n\n],"movies":[\n\n]`. No floor in `fetch.py:440-448`. App side: `buildModel({fetched:"2026-12-08",people:[],movies:[]})` returns a model (0 regulars, 0 guests, 0 movies), because `app.js:92` checks only `Array.isArray`; `isExpired` false; no `load-error`. The page shows "No match. Try the character's first name." (`regulars-no-match`, `app.js:388`, shown with an empty query) and the shared and guest empty sentences, none of which says the data is broken. The stderr counts are printed but nothing fails.
- 4 TRUE. Simulated every render at all six settings (hits, "under" lines, zero-list named line, shared lists, unknown disclosure) on the real `cast.js`: 679 of 4,493 movies are never shown (all have a known revenue under $25 million and are never among a person's two nearest "under" lines; 2,206 unknown-revenue movies are shown in the disclosure); 40 of 734 people are never shown (231 guests have no hit even at $25 million; 191 of them appear in the unknown-box-office cast lists, the other 40 appear nowhere). Both numbers match the claim exactly.
- 19 TRUE with a correction to the figure. `render()` ends with `writeUrl(window.location.hash)` (`app.js:424`), called from every radio change, toggle, search keystroke and button; `replaceState` runs unconditionally (`app.js:439`), with no try/catch. WebKit's `History.cpp` on main (fetched today) counts every push and replace call, counts them even when the URL is unchanged, and throws `SecurityError`; the constants it shows are 100 calls per 10 seconds (older releases and secondary sources say 30 seconds). Reaching it by typing needs about 10 characters a second, so in practice a held key or script; when it fires, the throw is uncaught, and in `goToPerson` (`app.js:466`) it would skip the scroll and focus that follow. Round one capped this at P3; that cap fits.
- 20 TRUE. `oldest_date` is the minimum `getmtime` of the raw files used (`fetch.py:378-381`) and is what lands in `fetched`, which `isExpired` reads (`app.js:73-77`). Reproduced: a file touched to 2024-01-01 gives "2024-01-01"; `cp -R` of the same folder gives "2026-12-08". The raw cache is in `~/.cache/gilmore-cast/raw`, so the trigger is a manual copy or restore, not a normal run.

## Checked and true, no comment

3 (`app.js:323-324`, `style.css:158`: two inline spans, 8 px margin, no whitespace node; text reads "GilSebastian Bach"; data row is Gil, Sebastian Bach), 7 (`index.html:56` against `state.guests` default false, `app.js:181,235`), 11 (haystack holds the actor name, `app.js:107`), 14 (no `aria-label` on `person-link`, `app.js:343-345`).

Commands run: `node` probes over `data/cast.js` (counts above); `python3 -I run.py` (fixture, exit 0 reproduced); `python3 -I` on `oldest_date` (mtime reproduction). No test suite was run in this round.
