---
seat: CISO
agent: hatch-ciso
round: 2
date: 2026-12-08
range: d77c040..c62a721
artifact: artifacts/gilmore-cast/
---

# CISO round 2: gilmore-cast (claims checked against code and data)

Answers two questions only: NOT TRUE, and OFF-QUESTION. No votes. Read-only: node and python3 -I against the committed files; no TMDB call; key never read or printed.

## NOT TRUE

| # | What is false | Evidence |
|---|---|---|
| 8 (one clause) | "exact duplicate characters are shown twice" | Data: 0 of 734 people have a repeated string in `characters` (exact, and 0 case-insensitive), `node` over `data/cast.js`. Cause: `fetch.py:264-270` keys roles in a `Counter`, so one string per person; `build_output` (346-351) lists the keys. The rest of claim 8 is true (Alfred Dennis: `["Mr. Fink","Town Elder"]`, billing `68` in Catch Me If You Can, shown "Billed 69th"; `app.js:105` joins with ", " and `castRest` `app.js:254-258` adds ", " again) and is off-question (copy). |

No other claim is false on code or data.

## TRUE and in my domain (stated so the Lead can weigh them; not a vote)

| # | Result | Evidence | Domain |
|---|---|---|---|
| 2 | True | `fetch.py:259-263`: a missing `total_episode_count` puts the id in `bad`, `people.pop` (271-272). I ran `build_people` on one entry with the field renamed: `people after rename: 0`, `{'cast members left out (bad field)': 1}`. `main()` then has no person files to look up, builds `credited = {}`, and `to_js` writes `"people":[],"movies":[]` (`fetch.py:440-442`); no non-zero exit anywhere on that path. Not silent on the terminal (stderr line "left out: … bad field: N" and stdout "wrote data/cast.js: 0 cast members, 0 movies"), but exit 0. Page side: `buildModel` (`app.js:92`) accepts empty arrays; `regulars-no-match` (`app.js:388`) then prints "No match. Try the character's first name." (`index.html:56`). Blast radius: by-hand run only (no job), so the cost is a commit of an empty file that auto-pushes in 5 minutes. | Principle 22 (fail closed), 26 |
| 4 | True, reproduced independently | `node` loading `app.js` `buildModel/ranked/sharedMovies` over every setting (25, 50, 100, 200, 500, 1000), both guest toggles, the unknown disclosure, row panels and zero-list named line: 4,493 movies, 679 never rendered (all known box office under $25 million, 0 null-revenue); 734 people, 40 never rendered. Same numbers as round 1 finding 1. | Constraint 2.2 |
| 20 | True | `fetch.py:378-381` `oldest_date` returns the local date of `min(os.path.getmtime(...))` over the used raw files; `fetched` is that value (`fetch.py:440`). A restore or copy without preserved times (`cp -r`, rsync without `-t`, a backup restore, `touch`) makes every file new, so `fetched` moves forward and the 180-day cutoff (`app.js:73-77`) and the 2027-05-07 reminder both measure from the wrong day. Today: all 5,436 raw files are dated 2026-12-08 (`stat`), matching `fetched`, so nothing is wrong yet. | TMDB terms §1.C six-month cache; constraint 2.6, 2.7 |

## OFF-QUESTION

Layout, copy, labels, accessibility names and interaction. Premises checked where cheap; none changes a security answer. The Lead gives these zero weight from this seat.

| # | Why off-question | Premise check |
|---|---|---|
| 1 | Placement of a control | `index.html:79-83` field sits in Guests; `app.js:378-407` filters all three lists. True. |
| 3 | Accessible name and copied text | `app.js:323-324` two spans, no text node between; `style.css:158` margin only. True. |
| 5 | Button label and fill | `index.html:67` label static, `app.js:394` sets `aria-pressed`. True. |
| 6 | Ranking basis and row wording | Top guests at $100 million: Nick Offerman 15, Jon Hamm 13, Audrey Wasilewski "Sandra" 12, Jane Lynch "Nurse" 11, ... John H. Tobin "Luke's Diner Patron" 7 (row 12). True. Security note only: constraint 5.6 asks that rankings be labelled as counts; they are ("N hits", "Hits at $100 million or more"), so the labelling rule is met; how to order or lead is not mine. |
| 7 | Copy | `index.html:66`; `app.js:181` default is regulars only. True. |
| 8 (rest) | Punctuation of a line | See above. |
| 9 | Missing label | `app.js:287`. True. |
| 10 | Wording of a status line | `app.js:421-422`. True. |
| 11 | Wording | `index.html:56, 71, 88`; `haystack` (`app.js:107`) includes the actor name. True. |
| 12 | Wording | `app.js:383`. True. |
| 13 | Wording. One security line: any added "what to do" must not carry an email, phone or form (constraint 5.8; the page shows only the data date and the TMDB notice). | `index.html:27`. True. |
| 14 | Accessible name | `app.js:343-345` button text is the lead name only. True. |
| 15 (all but the archive string) | Title length, repeat, line count at 390 px | Title is `app.js:105` join: "Richard Gilmore, Richard Gilmore (archive sound) (uncredited)". True. Wrap at 390 px not checked by me. |
| 17 | Interaction | `app.js:311-314` each `details` independent. True. |
| 18 | Layout of a line | `app.js:343-347`. Wrap not checked by me. |
| 19 | Browser API behaviour, engineering | `app.js:424` calls `writeUrl` on every render; `app.js:516-519` search input renders. Code half true. The Safari limit is recalled, unverified (P3 cap). Security view unchanged from round 1 finding 3 and 4: the URL carries only `bar`, `guests` and `#p<integer>`, never the search term. |
| 21 | Label wording | `index.html:80`. True. |

## Claims 15 and 16: which holds inside my domain

Data: exactly one person has a parenthetical in any character string, Edward Herrmann (154 episodes): `["Richard Gilmore","Richard Gilmore (archive sound) (uncredited)"]`. No other string in 734 people contains "(", "archive", "footage" or "sound".

Ruling, real-people rules 5.4 (forbidden: "any statement that a person is living or deceased") together with the no-inference rule in the constraints:

- "(archive sound)" is an inference trigger. It tells a reader the actor did not record the line for this production, and readers will conclude he is dead. The page must not carry it. Claim 15 holds for that string. Mechanism that already exists in the same file: `fetch.py:85-88` `is_self_or_archive` drops movie credits whose character contains "archive footage"; the TV role path (`build_people`, `fetch.py:266-270`) has no such rule. Smallest fix: skip a TV role whose cleaned character contains "archive" (case-folded), then keep everything else verbatim; add a test beside `test_fetch.py`.
- Claim 16 holds for everything else, including "(uncredited)", which is a credit fact TMDB lists and which 5.4 allows ("character name(s)… as TMDB lists them"). Dropping the archive role removes both parentheticals from the data (they sit on one string), so claim 15's broader "drop parenthetical role strings" is not needed by security, and a general strip of parentheses would alter other TMDB strings with no 5.4 reason. Exact duplicates are already collapsed (`Counter`, `fetch.py:266-270`; 0 left in the data).
- The repeat of the character in the row title and the four-line wrap are layout and copy, not mine.

Net inside my domain: remove the archive role in `fetch.py` (fix by data, not by CSS or `app.js`); keep all other character strings verbatim. This is P3 as in round 1, and it stands until the next `fetch.py` run rewrites `data/cast.js`.

## Checked and found clean this round

Key never read or printed this round (no Keychain call, no network); `data/cast.js` has 0 `<`, `>`, `&` (round 1 count unchanged: file unmodified since c62a721, `git status --porcelain` empty for the artifact); `app.js` sinks unchanged.
