# UX researcher: binding constraints, Where the Gilmore Girls cast went (2026-12-08)

Seat: UX researcher. Domain: what the reader sees and does. Standards cited from ~/.claude/standards/ux/current.md principle numbers. Platform status for every constraint: Android Chrome, iOS Safari, desktop = reasoned until the Lead's phone-width (390 px) and desktop captures verify them. Each item is testable by looking at the page.

## A. Order and form of the sections

1. Override of design.md order (reason: Principle 18/Tufte 10, narrative ordered by what he can recognize; he knows characters, so the character leaderboard is the index to everything else). Page order: (1) "Who's done it", (2) "How they're connected", (3) "The guests". Ask 1 (the movies that made it) is not a separate list; it is each leaderboard row's hit list (item 6). Test: the three asks are all answerable from section 1 and 2 alone, and no movie list duplicates another.
2. Each section heading is a question or plain phrase in his words, with the one-sentence question it answers directly beneath in muted text. Test: cover everything but the heading and sentence; you know what the section shows.
3. Every section has an anchor id and a link in a three-item sticky-free jump line under the title (plain text links, no tabs, no hamburger, no dropdown). Test: `#connected` and `#guests` URLs scroll to the section; links are 44 px tall.

## B. First screen at 390 px (no scrolling, no tap)

4. Contains, in this order: page title; one sentence stating the bar ("Movies earning $100M or more worldwide") that updates with the control; the box-office control (item 12); the top five leaderboard rows. Nothing else, no hero image, no intro paragraph, no legend block.
5. Reading it in one glance, he can say "Sookie 14, Kirk 9 ..." and what the number counts. The count column header reads "movies over $100M" and is the same live value as the control. Test: change the bar and the header wording and every count change together.

## C. Section 1, who's done it (regulars only: 10+ episodes, 44 people)

6. One row per regular. Row = character name (bold, 16 px+) first, actor name second on the same row (muted, smaller), then the hit count right-aligned as a number with a thin proportional bar behind or beside it (bar length strictly proportional to the count, same scale for every row, zero baseline; lie factor 1, Principle 19). Under the names, one line: that person's single biggest hit, "Title year $X" (direct label, no tap needed). Row is a native disclosure (`<details>` or button with `aria-expanded`); expanding shows all hits, biggest first, one per line: title, year, box office, billing (item 9). Rows with 0 hits stay in the list, sorted last, count "0", no bar, no expansion arrow (not clickable-looking; Principle 2/Checklist 7).
7. Sort: hit count descending, ties by biggest single hit. Never alphabetical or by episode count. Episode count appears only inside the expanded row as "N episodes", never as a ranking.
8. Show 44 rows; do not paginate. Rows with 0 hits are grouped under one muted line "No movie over $X" listing character names inline (this removes ~25 empty rows from the phone scroll; test: the list does not contain a run of more than three identical "0" rows).
9. Billing position. TMDB "#0" is first billed; display as ordinal plus tier word in text, never colour alone: 1st-3rd = "1st, lead", 4th-15th = "7th, supporting", 16th and beyond = "39th, small part". The expanded-row header carries the one-line footnote "Billing = order in the credits; 1st is top-billed." Uncredited or missing position shows "unbilled", never 0 or blank. Never use the raw TMDB 0-based number. Test: Tammy shows McCarthy "1st, lead"; Endgame shows Gunn "40th, small part".
10. Unknown box office is written "box office unknown", greyed, and never counted toward a hit and never printed as $0. If any unknown-box-office movies exist for a row, the row footnote says "N movies with no box office on file" using the number for that person; the page footer states the global 262 (read from the data, not hardcoded) with the sentence "Not counted. Raise or lower the bar and these stay out."
11. Sisterhood of the Traveling Pants must be findable: when the bar is above $39M, Rory's row shows a muted line "Below the bar: The Sisterhood of the Traveling Pants $39M" (the one movie he named, answered rather than silently missing). Generalize: each expanded row may show up to 2 "just under the bar" movies in muted text, labelled so. Test: default $100M, Rory expanded shows Sin City as a hit and Sisterhood as below the bar.

## D. The adjustable bar

12. Control sits directly under the title sentence, above the leaderboard, in normal flow (not sticky, not a bottom sheet, not a modal; Principle 14/16). Form: a native row of five tappable presets plus no free typing: `$25M  $50M  $100M  $200M  $500M`, a segmented control of buttons, 48 px tall, 8 px gap, selected = filled with text weight change (not colour alone), unselected = plain with a 3:1 border. Default $100M selected. A native range slider is forbidden (imprecise on a phone; Principle 13). It is `role="radiogroup"` / real radios styled as buttons, arrow keys work on desktop, focus ring visible.
13. The bar value is in the URL hash or query (`?bar=200`) so every view is deep-linkable; it persists across reload and share.
14. The selected value is restated next to every number it affects (section 1 header, section 2 header, row footnotes), as plain text "over $100M". On change, counts update in place with no animation longer than 150 ms and honour reduced motion.
15. Rows that have a count change in place; the list does not re-sort with a transition that moves rows under the finger. Re-sort happens on change only, immediately.

## E. Section 2, how they're connected: a plain list of shared movies

16. Form is a list of movies, one line-block each. Not a node-link network (regulars share only Guardians 1-3, Thor: Love and Thunder, Cheaper by the Dozen: a handful of edges makes a diagram with 40 floating dots; adding guests makes a hairball needing pinch and hover, which fails phone-first), and not a matrix (44x44 needs a wide table; mostly empty cells are ink without data). The list also keeps the movie, the thing he can recognize, as the unit.
17. Entry = movie title and year (bold), worldwide box office right-aligned, then a wrap-free chip row or a comma line of the characters in it, character first with actor in parentheses ("Kirk (Sean Gunn), Thor-actor ..."), each with billing ordinal. Default scope: regulars only. A single text button "Include guests" (48 px, a real button with `aria-pressed`) widens scope to all 933; the state is in the URL.
18. Sort: number of Gilmore Girls people in the movie descending, then box office descending. The count is shown as a number at the line's start: "11 people". With guests included, Evan Almighty (11) is first. Limit initial display to 10 movies and a "Show all N" button; N is the live count, and the button text says the number.
19. Movies where the bar excludes them are omitted; the section header states "N movies over $X with two or more from the show", live.
20. If regulars-only has zero connections at a high bar (e.g. $500M), show the plain sentence "No two regulars share a movie over $500M. Include guests?" with the button, never an empty box.
21. Each character chip is also a link (anchor) to that person's leaderboard row or guest row; the target row is highlighted briefly and opened. This is the one cross-section link and must work with the keyboard and with `#hash` deep links.

## F. Section 3, the guests (everyone below 10 episodes, kept apart from regulars)

22. Guests are never mixed into the regulars' ranking; a hairline rule plus the heading and the sentence "Fewer than 10 episodes" separates them. Same row shape as section 1 (small multiples, Principle 21): character, actor, count, biggest hit, expandable.
23. Guests are 889 people: do not render all rows at once. Default: only guests with at least one hit at the current bar, top 25 by hit count, then "Show N more" (N = live count). No 0-hit guest rows ever listed individually. Test: initial DOM for the guests list is 25 rows, not 889.
24. Each guest row shows the number of episodes ("3 episodes") because that is the only reason he would know the face. Character is the lead name; if a person played several characters, show the one with the most episodes plus "and 2 more".
25. A plain text search field (type="search", label above it "Find a character or actor", not a placeholder-only label, 48 px high, 16 px font to prevent iOS zoom) filters the leaderboard, guests, and the connection list. This is how he finds the Seth Rogen lookalike or a name he half remembers. Empty state: "No match. Try the character's first name."

## G. Headshots (security seat decides; UX position in each case)

26. If allowed: 56 px square (not circle-cropped faces to 24 px), displayed in the leaderboard and guest rows only, at left, with `alt=""` when the name is printed beside it (decorative; the name is the label), `loading="lazy"`, a fixed width and height attributes (no layout shift), and a neutral grey block fallback with the character's initial when the image is absent or fails. All photos same size and crop (Seth Rogen lookalike question needs comparable faces). Tapping a photo does nothing special (no lightbox). Row height stays at least 64 px.
27. If not allowed: no photos, no placeholder avatars, no empty gutter; the row layout is unchanged otherwise. Do not substitute initials circles as decoration. The page still works; the lookalike question stays open and is not answered by the page.
28. Never show photos in the connection list (movie is the unit; chip rows stay text).

## H. Type, targets, tables, colour

29. Body 16 px minimum; muted text 14 px minimum; nothing under 12 px anywhere including footnotes. Line height at least 1.4. Works at 200% browser text without horizontal scroll (Principle 26).
30. All tappable things: 44 px minimum (48 on Android, aim for 48 everywhere), 8 px between adjacent targets. Row disclosure target is the entire row, not just the arrow. Chips in item 17 are links with a 44 px tap height or wrap into separate lines at 44 px; if a row of chips would be smaller than 44 px, use a text comma list with links that have padded inline-block tap areas.
31. No horizontal scrolling at 390 px for any element. Rows are stacked blocks (character over actor over biggest hit), not table columns. Desktop (at least 900 px): content capped at about 720 px, centered; do not stretch rows to 1400 px. Order of elements is identical at phone and desktop (Principle 17, Checklist 12); desktop may place the count at the right edge only.
32. Money: always "$1.1B" at or above $1,000M, otherwise "$243M"; never "$1124M" (the raw analyze output prints that). Rounded to whole millions; no decimals under $1B beyond one decimal. Years in parentheses or after the title, never separate columns.
33. Numbers are right-aligned and tabular (`font-variant-numeric: tabular-nums`) so the bar and digits compare down the column.
34. Colour: one accent for the selected bar button and links; no red/green; no colour carries meaning without text (selected state = fill plus bold; tier = words). Light and dark via `prefers-color-scheme`; text 4.5:1, borders and bar fills 3:1 in both. The proportional bar in dark mode must still be 3:1 against the background.
35. Focus: a 2 px visible ring on every focusable element, at 3:1; test by tabbing the whole page on desktop.
36. Every interactive element has a name and role (no div buttons); the bar group, the show-guests button, and each disclosure announce state.
37. Safe areas: `viewport-fit=cover` plus `env(safe-area-inset-*)` padding on iOS standalone/notch; page has no fixed or sticky bars, so nothing can overlap it.

## I. What must NOT be on the page

38. No node-link graph, force layout, network canvas, matrix heatmap, chart library, or pie/donut. The only graphic is the proportional count bar (one-dimensional, honest baseline).
39. No hover-only information (no tooltips, no title attributes carrying data). Everything on a phone is visible or one tap.
40. No hero banner, show logo, poster art, decorative icons, emoji (except none), gradients, shadows, card borders on every row, or zebra stripes. Hairline separators only.
41. No ranking by episode count, no "stars", no combined score, no badge or pill with a number that is not a count of the movies over the bar. No "trending" or "popular" label.
42. No prose paragraphs of commentary on careers (Reports are data, not prose). Footnotes are single lines: the source ("Box office and cast: The Movie Database, pulled 2026-12-08"), the unknown-box-office note, the billing note. Source line carries a link to the database site and a date in 12-hour-time irrelevant form (a date only, no clock times needed; if a time appears it is am/pm).
43. No acronym undefined on first use ("TMDB" appears only as "The Movie Database"; "$M" is shown as "million" in the page's first sentence of the bar line, then "M" afterwards; "EM", "PG" etc. never appear).
44. No autoplay, no cookie banner, no analytics prompt, no sign-in, no "open in app" nag, no modal of any kind.
45. No TV credits (non-goal): Supernatural, This Is Us, etc. never appear as hits. A movie that is a TV special or a series credit must not be in the lists (builder filters the data to movies).
46. No person is called out as "the Seth Rogen guy". The page does not guess; the search and photos (if allowed) let him point.

## J. Behaviours to verify per platform (all "reasoned" until captured)

47. iOS Safari: inputs 16 px so there is no zoom on focus; `<details>` toggles work; no 100vh dependence (use `min-height: 100dvh` only if needed, otherwise nothing).
48. Android Chrome: back button after an expanded row or a bar change leaves the page (state uses `replaceState`, not a history entry per tap), so back is not trapped.
49. Desktop: keyboard operation of everything (tab, Enter, Space, arrows on the bar group); text selectable; links open in the same tab except the single external source link.
50. The Lead's capture set must include: 390 px default view, 390 px with $500M selected, 390 px with the first leaderboard row expanded, 390 px connections with guests included, 390 px dark mode, and 1280 px light. A finding of P1 may be raised only from these captures.

## K. Cross-seat notes (zero weight here)

- cross-seat (CISO): hotlinking image.tmdb.org leaks visitor IP/referrer to a third party; page is noindex but public. Photo decision is theirs; UX answers are items 26-27.
- cross-seat (Eng/data): the unknown-box-office count (262), the 0-based billing position and the "#33"-style position on multi-role entries come from the data; the page must compute from `data/cast.js`, never hardcode numbers. TMDB attribution wording is a licensing question for Eng.
