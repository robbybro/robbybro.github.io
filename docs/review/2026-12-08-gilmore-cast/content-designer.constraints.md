# Content designer constraints: gilmore-cast (2026-12-08, build constraints, auto mode)

Scope: words and names only. Every string below is binding verbatim; `{N}` = a computed value. Principle numbers cite `~/.claude/standards/content/current.md` (2026). Grounded in idea.md, design.md, questions.md, research.md, analyze.out.txt.

## 0. Glossary (one name per concept; a name means one concept)

| # | Concept | The one name | Builder words it replaces (never visible) |
|---|---|---|---|
| 1 | Movie at or above the box office line | **hit** / **hits** | made it, over the bar, qualifying, hit-set, "popular movie" |
| 2 | The adjustable line | **"A hit earned at least"** control; values are dollar amounts "worldwide" | bar, threshold, cutoff, minRevenue, BO |
| 3 | 10+ episodes / fewer than 10 | **Regulars** / **Guests** | main, recurring, core, tier |
| 4 | TMDB `order` | **Billing** (shown "Billed 1st"), 1-based | order, position, `#0`, rank-in-cast |
| 5 | Movie with 2+ cast members | **shared movie**; section "Movies they share" | connection, edge, overlap, web, graph, link |
| 6 | TMDB revenue 0 | **Unknown** | n/a, N/A, 0, $0, dash, blank |
| 7 | Number that ranks people | **hits** (count of hit movies at the current setting) | score, total, count, rank value |
| 8 | A person on the page | **cast member** (prose); "character and actor" (columns) | person, actor (alone), talent, credit |
| 9 | The data source | **The Movie Database** (never abbreviated in visible text) | TMDB, API, the data |

Forbidden in any visible string, aria-label, title or alt: TMDB, BO, bar, equation, outline, anchor, slot, leg, order, revenue, rank value, "#", "N/A", "n/a", "$0", "made it", "popular", "OK", emoji as decoration, em-dash asides, "not X but Y", scare quotes, colon-then-reveal, exclamation marks, "please", "just", "simply".

## 1. Page title and description

- `<title>` and H1 (identical): "Where the Gilmore Girls cast went"
- `<meta name="description">` (also the index card sentence, one sentence, under 160 characters): "See which Gilmore Girls cast members appeared in hit movies, which movies put two of them together, and who has the most hits."
- Page robots/other meta are not mine.

## 2. Headings (sentence case, no end punctuation; owner's order: movies, connections, who)

- H2 (1): "Hit movies by cast member"
- H2 (2): "Movies they share"
- H2 (3): "Who has the most hits"
- H3 under (1) and (3), same two names both places: "Regulars" and "Guests"
- Beside each H3, a plain subline: Regulars = "10 or more episodes"; Guests = "Fewer than 10 episodes". Count beside the list it counts: "Regulars ({N})", "Guests ({N})" where the list below is visible.
- Do not define "hit" in a paragraph. The control label (below) and the status line carry the definition.

## 3. The hit control (top of page, above section 1; sticky is a layout call, not mine)

- Visible label, outside the select, always shown: "A hit earned at least"
- Native select (Android Chrome and iOS Safari replace it with the system picker; do not rely on custom styling for the words). Option labels, in this order, verbatim:
  - "$25 million worldwide"
  - "$50 million worldwide"
  - "$100 million worldwide" (preselected; the owner's default)
  - "$200 million worldwide"
  - "$500 million worldwide"
  - "$1 billion worldwide"
- $25 million is required: The Sisterhood of the Traveling Pants ($39 million) is the one movie the owner named and falls under $50 million.
- Status line directly under the control, updates with it (one sentence, full stop): "Showing movies that earned $100 million or more worldwide." Use the same dollar wording as the option, `$1 billion` not `$1000 million`.
- Do not use "Filter", "Threshold" or "Minimum" as the label (principle 1, 8: label states the action or state in the reader's words).

## 4. Money, episodes, counts, dates

- Money: spelled out, whole millions under $1 billion, one decimal from $1 billion: "$288 million", "$761 million", "$1.1 billion", "$2.9 billion" (Endgame is 2943 million in the data: never "$2943M" or "$2,943 million"). Keep the trailing zero ("$2.0 billion") so a column aligns. "M" and "B" never appear (principle 15; the owner's brief wrote $288M as a shorthand for the amount, the page spells it out). If this does not fit a phone column, wrap the cell; that is a layout call, flag it cross-seat, never shorten.
- Unknown box office: the single word "Unknown" in the box office cell. Never $0, a dash, blank or N/A. An unknown-box-office movie is never counted as a hit.
- Episodes: "157 episodes", "1 episode". Column header "Episodes". Zero never shown (a cast member in the list has 1 or more).
- Hits: "3 hits", "1 hit", "0 hits". Zero is shown as "0 hits" in the Regulars ranking (the list must be complete for regulars); it is not shown for guests (see 8).
- Cast members in a shared movie: "11 cast members", "2 cast members" (a shared movie always has 2 or more).
- Year: four digits, own column, no parentheses.
- Date: "December 8, 2026" (American, no ordinal, no numeric form).
- Numbers over 999 get a comma. Sentence case everywhere; movie, character and actor names exactly as the data gives them, never shortened (the research note's "Headmaster Charleston" is "Hanlin Charleston" in the data; use the data).

## 5. Billing position (concept 4)

- Data is 0-based. Display `order + 1` as an ordinal: order 0 shows "Billed 1st", 46 shows "Billed 47th". Never show `#`, never show the raw 0. An off-by-one here puts a lead in the wrong place.
- Column header: "Billing". Cell text: "Billed 1st", "Billed 2nd", "Billed 3rd", "Billed 4th", "Billed 11th", "Billed 12th", "Billed 13th", "Billed 21st", "Billed 22nd" (teen exception: 11th, 12th, 13th).
- It is never called role, part, lead or size anywhere (Jon Hamm is billed 47th in Bridesmaids for an uncredited role).
- One-line footnote, shown once under the section 1 table set, full stop: "Billing is the place in the movie's cast list on The Movie Database, not the size of the part."
- Do not use a tooltip or a hover for this; touch has none.

## 6. Section 1: hit movies by cast member

- Column headers, in this order: "Character and actor" · "Episodes" · "Movie" · "Year" · "Worldwide box office" · "Billing".
- Name cell: character name leads, actor name second on its own line: "Lorelai Gilmore" / "Lauren Graham". Several characters: comma-separated, "Peyton Sanders, Dr. X". Actor second everywhere on the page, including section 2 and 3.
- Movies per cast member: biggest box office first. Unknown box office movies are not listed (they cannot be hits); see section 9.
- Each cast member row group shows the count beside the list: "3 hits" in the name cell, matching the number of movie rows.
- Photo alt text (if the security seat allows photos): "Rory Gilmore, played by Alexis Bledel". No alt on decorative frames.

## 7. Section 2: movies they share

- Column headers: "Movie" · "Year" · "Worldwide box office" · "Cast members".
- Cell "Cast members": count first, then every name visible, none hidden behind "and 8 more": "11 cast members" then one line each: "Peyton Sanders, Jon Hamm, 1 episode, Billed 47th". Format of each line, verbatim pattern: "{Character}, {Actor}, {N} episode(s), Billed {ordinal}". Regulars first, then guests, each group by billing.
- Sort: most cast members first, then biggest box office. Same sort rule in every state of the control.
- One-line lead under the H2: "Movies with two or more cast members, at the setting above." Full stop.

## 8. Section 3: who has the most hits

- Column headers: "Rank" · "Character and actor" · "Episodes" · "Hits" · "Biggest hit".
- "Biggest hit" cell: movie title and amount on the same cell: "Thor: Love and Thunder, $761 million". Zero hits: cell reads "None".
- Rank: whole number, tied cast members share the number and are ordered by biggest hit's box office. No "T-", no "=".
- Regulars and Guests ranked separately and never in one list (design, Q2). Regulars list includes everyone at 10 or more episodes, including "0 hits".
- Guests list shows only guests with 1 or more hits. One-line note under the Guests subline: "Guests with no hits are not listed." Show the 20 most hits; below them the button "Show all {N} guests" (e.g. "Show all 118 guests"; the count labels the button that reveals the list, which is one tap away). After expanding: "Show fewer guests".
- Ranking text never says "best", "top", "most successful" for people (hits is a box office count, not talent): use "most hits" only.

## 9. Empty states (each names the next action and offers a control, principle 20)

- Cast member with no hits at the current setting (section 1, inside their row): "No movies earned $100 million or more worldwide." plus a button "Show $50 million or more" (the next lower option; its words say what happens). At the lowest option ($25 million) the sentence is "No movies earned $25 million or more worldwide." with no button.
- No shared movies (section 2): "No movie has two or more cast members at $1 billion or more worldwide." plus button "Show $500 million or more" (the next lower option). At $25 million this state cannot occur; do not write copy for it.
- No guests with hits (section 3): "No guests have a movie that earned $1 billion or more worldwide." plus the same next-lower button.
- The next-lower button changes the control, then focus stays on the control's status line. The dollar words are computed from the option list so they are never stale.
- Movies with unknown box office: a disclosure (not a count alone) directly under the section 1 footnote, closed by default. Summary text: "Box office unknown for {N} movies" (singular "Box office unknown for 1 movie"). Opened, it lists every one: "Movie, Year, Cast members" columns, each movie with its cast. Their box office cell says "Unknown". Disclosure button text is its summary; no "Show more".

## 10. Errors and no-script

- Data did not load: "The cast data did not load. Reload the page to try again." (principle 16, 17: what happened, what to do, no apology.)
- No script: "Turn on JavaScript to see the cast tables." (JavaScript is a product name; "JavaScript" is allowed, no acronym.)
- Nothing else on the page should ever say error, invalid, oops, sorry.

## 11. Source and attribution footnote (data, one line each, small text; no paragraph)

Three one-line items, full stops, in this order:
1. "Source: The Movie Database, pulled December 8, 2026."
2. "Movie acting credits only. Television and crew work are not counted. Movies with fewer than 300 votes on The Movie Database are left out. Episodes are counted across Gilmore Girls (2000 to 2007) and Gilmore Girls: A Year in the Life (2016)."
3. `[ATTRIBUTION SLOT: the security seat supplies the legally required The Movie Database attribution text and logo verbatim here. Do not paraphrase or shorten it.]`
- Link text for the source: "The Movie Database" (front-loaded, stands alone). If it opens a new tab, the accessible name is "The Movie Database (opens in a new tab)" (principle 10).
- Item 2 is over 25 words as a block; split into two sentences-per-line as written, each sentence 25 words or fewer. Do not merge.
- Nothing on the page refers to the author's private systems, keys, jobs or hosts. Footers say nothing of "Beelzebub", Keychain, build scripts or any internal path.

## 12. Voice

- Plain, present tense, second person only if a sentence needs "you" (the page has none; keep it that way).
- Data not prose: no paragraphs, no "Here you'll find", no jokes about Stars Hollow, no "Lorelai would approve".
- Sentence case for everything except movie titles and proper names. No end punctuation on headings, labels, headers, buttons, option labels; full stops on every sentence line (status line, notes, empty states, footnotes).
- No acronyms visible: "The Movie Database", "box office", "worldwide". "JavaScript" excepted as a product name.

## 13. Platform notes (all three platforms read these)

- Select options ($ + "million worldwide", about 22 characters) fit a 320-pixel phone; iOS and Android render the system picker, so option text must stand alone without the label.
- "Character and actor" header wraps on phone: allowed. Names wrap, never truncate with an ellipsis. Long character names ("Mitchum Huntzberger", "Hanlin Charleston") and movie titles ("Mission: Impossible - The Final Reckoning") must wrap, never clip. cross-seat: row layout on phones is the UX researcher's call; if "Worldwide box office" does not fit, wrap the header or stack the cell, never abbreviate it.
- Plural and zero forms are in section 4; builders write one `plural(n, one, other)` helper and use it for hits, episodes, cast members, guests, movies.

## 14. Strings a reviewer will check against the data

- analyze.out.txt "#0" must render "Billed 1st"; "#47" must render "Billed 48th" if the raw order is 47 (Hamm's "#47" is the raw 0-based value, so it shows "Billed 48th"; if the build instead stores a 1-based value, the footnote text in research.md is stale and the data wins).
- Melissa McCarthy at $100 million: 14 hits, so heading count and row count both say "14 hits" and 14 movie rows show.
- Sean Gunn Avengers: Endgame shows "$2.9 billion".
- Keiko Agena, Transformers: Dark of the Moon shows "$1.1 billion", "Billed 34th".

cross-seat: text sizes and tap targets for the select, the next-lower button and the disclosure are the UX researcher's call; the attribution slot's logo and wording belong to the security seat.
