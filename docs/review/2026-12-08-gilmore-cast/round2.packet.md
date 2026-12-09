# Round two packet: round-one claims, unattributed, shuffled (2026-12-08)

1. The search field sits at the bottom of the Guests section (about 6,000 px down at 390 px) yet filters all three lists; its tally is plain text, not links. It should move under the title, above the hit control.
2. `model/fetch.py` writes an empty `data/cast.js` and exits 0 when The Movie Database renames a field (for example `total_episode_count`); `app.js` accepts an empty people array and renders empty lists with no error.
3. In the zero-hits list, character and actor are adjacent inline spans separated only by a CSS margin, so copied text and the accessible name read "GilSebastian Bach".
4. 679 of the 4,493 published movies and 40 of the 734 published people can never be rendered at any setting.
5. The "Include guests" button keeps the same label when on; its state is shown by fill alone, and the filled look competes with the selected setting button. The label should flip to "Hide guests" and the button stay an outline.
6. The guest ranking counts any credited part, so its top rows are generic bit-part characters (Nurse, Sandra, Waitress, Luke's Diner Patron) the reader cannot recognize, and the bars imply a fame the count does not measure. For guests the actor name should lead when the character is generic, or ties should break by billing.
7. The shared-movies lead line says "Movies with two or more cast members, at the setting above." while the default list counts regulars only.
8. In shared-movie lines the same comma separates several characters from each other and from the actor ("Mr. Fink, Town Elder, Alfred Dennis, 2 episodes, Billed 69th"), so the reader cannot tell where the characters end; exact duplicate characters are shown twice.
9. The line under each name (movie title and amount) has no label saying it is that person's biggest hit.
10. The search status "Regulars 12 · Movies they share 3 · Guests 4" gives bare section names with numbers, not the nouns the numbers count.
11. "No match. Try the character's first name." is wrong for a search that also matches actor names.
12. The zero-hits sentence "No movies earned $100 million or more worldwide." has no subject.
13. The expired-data state says what happened but not what to do.
14. The person buttons inside shared movies carry no accessible name for the action (go to that person's hits).
15. The row title "Richard Gilmore, Richard Gilmore (archive sound) (uncredited)" repeats the character, runs four lines at 390 px, and "(archive sound)" implies the actor is deceased, which the page must not state. The parenthetical role strings should be dropped from the title.
16. The data's character names must be kept verbatim, including "(uncredited)" and "(archive sound)"; only exact duplicates are collapsed.
17. Opening a row (14 lines for the first one) pushes every other row off the phone screen and nothing closes it; opening one row should close the other.
18. Shared-movie cast lines wrap to two lines at 390 px and mix link text with plain text; the character should be line one and actor, episodes, billing a muted line two.
19. `writeUrl` calls `history.replaceState` on every render, including every search keystroke, and Safari throws `SecurityError` after about 100 calls in 30 seconds.
20. `fetched` is taken from the oldest raw cache file's modification time, so a copy that does not preserve times makes old data look new and defeats the six-month expiry.
21. The label "Find a character or actor" should say it searches all three lists.
