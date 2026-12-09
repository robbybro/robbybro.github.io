---
seat: ux-researcher
agent: hatch-ux-researcher
round: 2
date: 2026-12-08
---

# Round two: UX researcher (source c62a721; 390 px text dumps in captures/)

Platform note: all page checks are verified from the captures and source; Safari's replaceState limit is recalled, unverified on hardware.

| # | Verdict | Evidence |
|---|---|---|
| 1 | HOLDS | index.html:79-83 puts the search inside the Guests section; app.js:420-422 reports for all three lists; find-status is plain text. |
| 2 | OFF-QUESTION | Eng/data seat. Facts do hold: fetch.py:259-262 drops every person as "bad", main (fetch.py:385-448) still writes and exits 0; app.js:92 accepts empty arrays. Reader-side: the page shows "Regulars (0)" with no error. |
| 3 | HOLDS | captures/390-default.text.txt:131 reads "GilSebastian Bach"; style.css:158 is a margin, no text separator (app.js:323-324). |
| 4 | NOT TRUE | Data (data/cast.js, computed): 4,493 movies and 734 people, but 2,206 movies have unknown box office and ARE rendered (Unknown-box-office list), 1,162 are under $25 million, 231 guests and 9 regulars have no hit at $25 million. Regulars with no hit still render in the zero group. 679 and 40 match none of these. |
| 5 | HOLDS | Label fixed (index.html:67), state is aria-pressed plus fill (style.css:175-180), the same fill as the checked radio (style.css:95-100). A state label flip is the weaker fix; an outline-only on state is correct. |
| 6 | HOLDS | 390-shared-guests.text.txt shows Nurse, Sandra, Waitress, Luke's Diner Patron; app.js:168 ranks by hit count only. |
| 7 | HOLDS | index.html:66 vs app.js:391 (guests off by default). |
| 8 | NOT TRUE (half) | Comma ambiguity holds (capture lines 32, 59, 90). "Exact duplicate characters are shown twice" is false: fetch.py collects roles in a Counter, and the published data has 0 people with a repeated character. |
| 9 | HOLDS | capture 390-row-expanded.text.txt:4 "Thor: Love and Thunder, $761 million" carries no label. |
| 10 | HOLDS | app.js:420-422 bare section names. |
| 11 | HOLDS | app.js:107 haystack includes the actor name; index.html:56,71,88 text says character only. |
| 12 | NOT TRUE | "No movies earned $100 million or more worldwide." has the subject "No movies". The real gap is the referent: it sits under a list of regulars, with "0 hits" beside it, and does not say these are the people it describes. |
| 13 | HOLDS | index.html:27 states, gives no action. The reader cannot fix it; the owner reruns fetch.py. Low value, P3. |
| 14 | HOLDS | app.js:343 button name is the character only, so a screen reader hears "Lorelai Gilmore, button". The action is not named. |
| 15 | HOLDS (display) | Capture 390-default.text.txt:45 shows the long title; the title should lead with one character. Fix by display only: lead with "Richard Gilmore" and keep the full strings in the opened panel. No claim about the actor being alive or dead is made by the page either way. |
| 16 | OFF-QUESTION | A data-handling rule, not what the reader sees. It does not contradict 15 if display and data are separated: store verbatim, show the lead character in the row title, show every string in the panel. |
| 17 | NOT TRUE (half) | "Nothing closes it" is false: each row is a details with a chevron summary (app.js:269, style.css:140), tapping it closes it (app.js:312-314). The 14-line expanded length holds (capture). Auto-closing the other row is a taste call; it would break comparing two people. |
| 18 | HOLDS | Capture 390-shared-guests.text.txt lines 11-92: character, actor, episodes and billing in one run; app.js:340-350 mixes a button with a text node. |
| 19 | OFF-QUESTION | Eng/browser seat. The call per render is real (app.js:424, 435-440); the Safari limit is recalled, unverified. |
| 20 | OFF-QUESTION | Data/storage seat. fetch.py:378-381 does read mtime. |
| 21 | HOLDS | index.html:80; the search covers all three lists (app.js:375). |

## 15 against 16

15 holds for what the reader sees; 16 holds for what the file stores. Both are satisfiable at once.

Not TRUE: 4, 8 (duplicate half), 12, 17 (nothing-closes half). OFF-QUESTION: 2, 16, 19, 20.
