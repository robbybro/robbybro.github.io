---
seat: content-designer
agent: content-designer
round: 1
date: 2026-12-08
---

# Content designer, round 1: gilmore-cast (live strings, commit range d77c040..c62a721)

Read: index.html, app.js (all strings), the three 390 captures, style.css (for the zero-list separator), lead.resolutions.md. Principle numbers cite `~/.claude/standards/content/current.md` (2026). Lead-decided overrides (UX structure, CISO attribution wording including "TMDB") are not findings. Dissent, one line: the second attribution line (index.html:100) repeats "TMDB" four times and is not the legally required sentence; "The Movie Database" would do there, but that is the CISO's call.

## Findings

### P2

1. P2 — Shared-movies lead says "cast members" but the default list counts regulars only; guests appear after one tap — index.html:66, app.js:397 — "Movies with two or more regulars, at $100 million or more worldwide." (guests included: "Movies with two or more regulars or guests, at $100 million or more worldwide."). Computed from `state.guests` and `words`. Principle 4 (one word, one sense) and 1. This also removes "at the setting above" (principle 26: directional word; "setting" is the builder's word for the control "A hit earned at least").
2. P2 — Zero-hits list runs character and actor together ("Gil" then "Sebastian Bach") — app.js:323-324, style.css:158 — separation is only `margin-right: 8px` on an inline span. In the capture text it is "GilSebastian Bach". It is not only the text dump: copy and paste gives the same, and a screen reader builds the list item's name from inline spans with no space (Chrome name computation; reasoned, unverified on VoiceOver and TalkBack). Fix in the DOM, not the CSS: add a text node between the spans so the line reads "Gil, Sebastian Bach" (principle 28: punctuation that screen readers drop never carries meaning, and here there is none). When no character exists, the actor alone.
3. P2 — Several-character names are ambiguous because the same comma separates characters from each other and from the actor — app.js:105, 256, 349 — "Mr. Fink, Town Elder, Alfred Dennis, 2 episodes, Billed 69th", "'Girlfriend' in Kirk's Film, Troubadour, Mary Lynn Rajskub, 2 episodes, Billed 7th" (shared-guests capture). The reader cannot tell where the characters end. Ruling on the wart: keep the data's names verbatim (never edit or drop "(uncredited)" or "(archive sound)"), but separate characters from the actor with a different mark. Replacement in shared-movie lines: "Mr. Fink, Town Elder · Alfred Dennis · 2 episodes · Billed 69th". In the zero list and the row second line, characters stay comma-separated and the actor sits on its own line (already true in the rows). Exact duplicate characters in one person's list ("Customer, Customer") should be shown once; the data's near-duplicates ("Richard Gilmore, Richard Gilmore (archive sound) (uncredited)") stay as given and are P3 (item 16).
4. P2 — The hit line under each name has no label; the reader cannot tell it is the biggest hit — app.js:287 — "Avengers: Endgame, $2.9 billion" becomes "Biggest hit: Avengers: Endgame, $2.9 billion". Principle 14, and the constraint file's "Biggest hit" column. The only column heading ("Hits at $100 million or more", index.html:46) sits over the count, not this line.
5. P2 — Search status gives bare section names with numbers — app.js:421 — "Regulars 12 · Movies they share 3 · Guests 4" becomes "Matches: 12 regulars, 3 shared movies, 4 guests." Plural forms: "1 regular, 1 shared movie, 1 guest"; zero: "0 regulars, 0 shared movies, 0 guests". Use `plural()` for each. The line has a full stop because it is a sentence-like status; it states the nouns the numbers count (principle 14 and the checklist's counts-beside-things rule). Hidden when the field is empty (already true).
6. P2 — The search field sits under "Guests" but filters all three lists — index.html:80 — "Find a character or actor" becomes "Find a character or actor in all three lists". cross-seat: moving the field above the first list is the UX researcher's call; the label above is right either way.
7. P2 — "No match" empty state is narrow, possessive and wrong for actor searches — index.html:56, 71, 88 — "No match. Try the character's first name." becomes "No cast member matches. Try a first name." (principle 16, 23: no possessive; the search also matches actor names).
8. P2 — The zero-hits group has no subject for its sentence — app.js:383 — "No movies earned $100 million or more worldwide." becomes "These regulars have no movie that earned $100 million or more worldwide." The count line "0 hits" (app.js:384) stays. Principle 20: the button "Show $50 million or more" is correct and stays.
9. P2 — The expired state says what happened but not what to do — index.html:27 — "This data has expired and is no longer shown." becomes "The cast data is more than six months old, so this page no longer shows it. It needs a refresh before the lists come back." Principle 16. The six months is from the source's terms (app.js:15); do not write "180 days".
10. P2 — Person buttons inside shared movies name a person, not the action — app.js:343 — visible text "Lorelai Gilmore" keeps its text; set `aria-label` to "Lorelai Gilmore, go to their hits" (visible text is the start of the accessible name, so voice control still works). For a guest: "Macon, go to their hits". Principle 5, 6.
11. P2 — The "Include guests" toggle states its action, but its state is told by `aria-pressed` and border weight only — index.html:67, style.css:175 — keep the label (principle 19: label describes the on state) and add the state in words only if the UX researcher cannot use a visible tick; cross-seat note, not a string change. Same choice is not used elsewhere on the page (the other controls are one-way buttons), so no inconsistency arises.

### P3

12. P3 — Empty-shared sentence reads awkwardly ("at $1 billion or more worldwide") — app.js:397-398 — "No movie has two or more regulars at $1 billion or more worldwide." becomes "No movie that earned $1 billion or more worldwide has two or more regulars." (guests included: "...has two or more cast members."). When guests are off, add a second control next to the lower-setting button: "Include guests" already exists above; no new string needed.
13. P3 — "Under $100 million: …" is a label-then-reveal and reads as if the movie, not the cutoff, is under — app.js:260-262; capture 390-row-expanded and 390-default ("Under $100 million: The Sisterhood of the Traveling Pants, 2005, $39 million.") — "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million." Same form for every row's under lines. At the lowest setting: "…earned $39 million, under $25 million." cannot occur for that title; the form still works.
14. P3 — Footer synonyms for one concept: "pulled" (index.html:95) and "fetched" (index.html:100) for the same date; "box-office" hyphenated in the footer, "box office" elsewhere — index.html:100 — replace "fetched" with "pulled" and "box-office figures" with "box office figures" if the CISO allows (the sentence is not the required wording; reasoned). Principle 1.
15. P3 — Sentence over 25 words and a stack of scope facts in one line — index.html:97 — "Movies with fewer than 20 votes on The Movie Database are left out. Episodes are counted across Gilmore Girls (2000 to 2007) and Gilmore Girls: A Year in the Life (2016)." The two sentences are each under 25 words. Put them on two lines like the others (principle 25 and the constraint file's "do not merge"): two `<p>` elements.
16. P3 — Raw data oddities left as given: "Richard Gilmore, Richard Gilmore (archive sound) (uncredited)", "Customer, Diner Customer, Older Man Customer", "Gypsy, Gypsy / Berta" — accepted, because "exactly as the data gives them" is binding and a reader can see they come from the source. Only the exact-duplicate rule in item 3 applies.
17. P3 — Jump line label "Sections" (index.html:18) is a plain noun; a screen reader says "Sections, navigation". "Jump to a section" is clearer. Principle 6.
18. P3 — Guests subline has no count while Regulars does — index.html:77 — "Fewer than 10 episodes" becomes "Guests ({N} with hits) · Fewer than 10 episodes"; `{N}` is the number of guests with a hit at the current setting (the list's total), and the button "Show all 338 guests" then agrees with it. Principle 3 of the checklist (counts beside lists), consistency with "Regulars (44) · 10 or more episodes" (index.html:45).
19. P3 — "Billing" is explained once, under the regulars rows, but "Billed 3rd" appears in guests and shared movies — index.html:57 — keep the sentence; cross-seat: UX to place it so it is seen once near the first "Billed" line.
20. P3 — Column heading right-aligned over counts omits "worldwide" — index.html:46, 84 — "Hits at $100 million or more" is acceptable because the status line carries it; no change.

## Plural and zero forms (all through `plural()`)

| Concept | 0 | 1 | many |
|---|---|---|---|
| hits | 0 hits | 1 hit | 14 hits |
| episodes | not shown | 1 episode | 157 episodes |
| cast members | not shown | not shown | 2 cast members |
| movies (button, summary) | Show all 0 movies is never shown | Show all 1 movie is never shown (button needs more than 10) | Show all 14 movies |
| guests (button) | hidden | hidden (needs more than 25) | Show all 338 guests |
| unknown summary | Box office unknown for 0 movies (never reached) | Box office unknown for 1 movie | Box office unknown for 87 movies |

## Glossary

| Concept | The one name | Builder word it replaces | Where it appears |
|---|---|---|---|
| Movie at or above the line | hit / hits | made it, bar, qualifying | index.html:44, 46, 84; app.js:284, 367, 383, 397, 411 |
| The adjustable line | "A hit earned at least" (legend); amounts "$100 million" | bar (still `name="bar"`, `bar-100` ids and `?bar=` in the URL; not visible) | index.html:31-38 |
| 10 or more episodes | Regulars | main, recurring | index.html:45 |
| Fewer than 10 episodes | Guests | minor | index.html:75, 77 |
| Movie with two or more of them | shared movie ("Movies they share") | connected (id only) | index.html:65; app.js:421 after item 5 |
| Place in the movie's cast list | Billed {ordinal} | order | app.js:57 |
| Revenue null | Unknown | N/A | app.js:334 |
| A person in a list | cast member (prose); "character and actor" | person, talent | app.js:337, 397 |
| Data source | The Movie Database (TMDB only in the CISO's legally required lines) | API, data | index.html:95-101 |

## Checked and consistent

Sentence case on every heading, button, option and label; 12-hour times not applicable (no times on the page); money spelled out ("$761 million", "$2.9 billion", "$1.0 billion"), no "M" or "B"; "Billed {ordinal}" teen exception correct in `ordinal()`; plural helper used for hits, episodes, cast members, movies, guests; button names lead with a verb ("Show all 338 guests", "Show fewer guests", "Show fewer movies", "Show $50 million or more"); load error and no-script strings match the constraint file verbatim; no "OK", "please", "just", "simply", exclamation marks, emoji, or apology anywhere; the text is American spelling and the three platforms get the same strings (the radio group is not replaced by a system picker, so the option words render as written; the long "Show all 338 guests" and "Show $200 million or more" buttons wrap on a 390-pixel phone, which is a layout matter for the UX researcher).
