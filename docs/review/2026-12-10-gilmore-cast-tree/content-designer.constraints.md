---
seat: content-designer
date: 2026-12-10
topic: gilmore-cast drawing of cast members and movies (strings and names), auto mode; replaces the earlier "tree" constraints
---

# Content designer constraints: gilmore-cast drawing

Scope: words and names. Every string is binding verbatim; `{...}` is a computed value. Principle numbers cite `~/.claude/standards/content/current.md` (2026). The 2026-12-08 glossary, money, billing, plural and voice rules stand. The three existing lists stay as they are (section 9). `{lead}` = character names for a regular, actor for a guest; `{second}` = the other one (F6). `{amount}` = spelled-out money. `{words}` = the box office setting's dollar words ("$100 million"). `{E}` = the episode setting's number.

## 0. Names

1. The page says "movies", never "films" (index.html, app.js, the lists and the glossary already say movies; one noun per concept, principle 1, 4). The owner's "films" is speech, not a label.
2. The drawing has no name a reader sees. Its heading says what it shows: "Cast members and their hit movies". Never visible or in an accessible name: node, edge, graph, network, bipartite, force, diagram, map, chart, bubble, web, tree, film, screen time, time on screen, minutes, role size.
3. Allowed plain words for the marks: "circle" and "line" (a reader's words for what is drawn). Every meaning a circle or line carries is also said in words (principle 26).
4. "Cast member" is the one name for a person in the drawing (glossary 8). "Hit" is a movie at or above the box office setting (glossary 1).
5. The drawing shows hits only. A movie under the setting (the owner's Sisterhood of the Traveling Pants case, $39 million) is not drawn; it stays in the lists' "under" lines (unchanged).
6. The filter is by episodes. The page never says or implies screen time (section 8).

## 1. Heading, lead, jump link

- H2: "Cast members and their hit movies"
- Jump-line link text (index.html:19 area, sits with the other section links; its position is a UX call): "Cast members and their hit movies"
- Lead, directly under the H2, two sentences, full stops:
  "A line joins each movie to every cast member in it. A bigger movie circle means more worldwide box office."
- Instruction line: see section 13, item 1 (it varies by input; "Select a circle for details." is its last sentence on every input; "Select" is neutral across tap and mouse, principle 28).
- Do not define "hit" here. The status sentence (section 3) carries the dollar line.

## 2. The key

Shown as a labelled group, `aria-label` "Key". Marks are paired with their words always.

- Cast member mark + word: "Cast member"
- Movie mark + word: "Movie"
- Size key, caption then three sample circles, each labelled under the circle with its amount: caption "Movie circle size is worldwide box office"; labels "$100 million", "$500 million", "$2 billion" (option-style amounts, same as the setting's "$1 billion"; the data's own amounts in cards keep one decimal from $1 billion, "$2.0 billion").
- Perspective line, only if the drawing is in perspective (closer bodies look larger): "Circles that look larger because they are closer do not earn more. Select a movie for its amount." If the UX researcher draws sizes with no depth effect, delete the line. cross-seat: depth distortion is the UX researcher's call; the key must not teach a false reading.
- One line only if cast circles are all one size: "Every cast member circle is the same size." If the UX researcher sizes cast circles by anything, this line is deleted and a key item is written for it (never size by episodes without saying so).
- The billing note moves to show once before the first "Billed" a reader can reach (the drawing's cards): "Billing is the place in the movie's cast list on The Movie Database, not the size of the part." (existing sentence, index.html:63; see section 9).

## 3. Episode filter and status

1. Label (visible, outside the control, always shown): "Cast members with at least"
2. Option labels, in this order, verbatim (each stands alone in a native picker on Android Chrome and iOS Safari; none is abbreviated):
   - "1 episode"
   - "5 episodes"
   - "10 episodes" (preselected: 10 is where the lists draw the line between Regulars and Guests, so the default shows the same people as the Regulars list)
   - "50 episodes"
   - "100 episodes"
   If the UX researcher adds a stop, it follows the same form "{N} episodes". A radio group may replace the picker; the option words stay the same.
3. Status sentence, directly under the filter, updates with the filter and with the box office control (one sentence, full stop; replaces nothing, because the page's existing line "Showing movies that earned $100 million or more worldwide." keeps describing the box office control for the lists):
   "Showing cast members with {E} or more episodes and movies that earned {words} or more worldwide."
   Example: "Showing cast members with 10 or more episodes and movies that earned $100 million or more worldwide."
   "{E} or more episodes" is always plural, so 1 reads "1 or more episodes". Same dollar wording as the control, "$1 billion" never "$1000 million".
4. The sentence says "cast members", never "regulars" or "guests", so it stays true at every option.
5. Do not use "Filter", "Minimum" or "Threshold" as the label (principle 1, 8).
6. Scope: the filter and this sentence belong to the drawing. The lists keep their own wording (section 9). If the lead decides the filter also drives the lists, the Regulars and Guests sublines must change to say so; ask the content designer again.

## 4. Marks, labels and cards

### Label always shown on a mark (fewest words)
- Cast member: `{lead}` as the first name in the data's list. A regular shows the first character listed ("Sookie St. James"); a guest shows the actor ("Jon Hamm"). The full character list is in the card and the list, never cut with an ellipsis. If a label does not fit, the UX researcher hides it (the accessible name still carries it); it is never shortened or abbreviated.
- Movie: the title only ("Bridesmaids"). If two movies on the screen share a title, both add the year: "Charlie's Angels, 2000". The card carries year and amount.
- Accessible name of a cast member mark (button, `aria-pressed` for selected): "{lead}, {second}, {N episodes}, {N hits}". Example: "Sookie St. James, Melissa McCarthy, 154 episodes, 14 hits". A guest: "Jon Hamm, Peyton Sanders, 1 episode, 1 hit".
- Accessible name of a movie mark: "{title}, {year}, {amount}, {N cast members}". Example: "Bridesmaids, 2011, $288 million, 4 cast members".
- The visible label is the start of the accessible name, so voice control still works.

### Card shown when a mark is selected (text, same wording on all three platforms)
Movie card:
- Line 1: "{title}, {year}"
- Line 2: "{amount} worldwide"
- Line 3, count beside the list: "{N} cast members" (always 1 or more here; with the shared-only switch off, a movie with one cast member says "1 cast member")
- One entry per cast member, regulars first then guests, each by billing, two lines: "{lead}" (a button, name "{lead}, show their movies") then "{second} · {N episodes} · Billed {ordinal}". Guests lead with the actor: "Jon Hamm" / "Peyton Sanders · 1 episode · Billed 48th". Regulars lead with the character: "Sookie St. James" / "Melissa McCarthy · 154 episodes · Billed 23rd".

Cast member card:
- Line 1: "{lead}"
- Line 2: "{second}"
- Line 3: "{N episodes} · {N hits}". Example: "154 episodes · 14 hits"
- Then the movies, biggest box office first, one per line, same format as the lists' movie lines: "{title}, {year} · {amount} · Billed {ordinal}" (example "Bridesmaids, 2011 · $288 million · Billed 5th"). Each title is a button, name "{title}, {year}, show its cast members".
- Zero hits at this setting (the cast member is drawn without a line): after line 3, "No movie earned {words} or more worldwide." and the button "Show {next lower} or more" ("Show $50 million or more"); at $25 million the sentence reads "No movie earned $25 million or more worldwide." with no button.

Close control: "Close details" (verb phrase; same words wherever the card is a panel, sheet or inline). Not "X", "OK" or "Done".

## 5. Name and summary of the drawing; link to the lists

- Accessible name of the drawing as a whole (`aria-label` on its group): "Cast members and the movies they appeared in"
- One-sentence-per-fact summary, visible as a small line under the status sentence and also the drawing's `aria-describedby`; computed:
  "{N} cast members and {M} movies. {K} movies have two or more cast members."
  Forms: N = 1 "1 cast member"; M = 1 "1 movie"; K = 0 "0 movies have two or more cast members."; K = 1 "1 movie has two or more cast members." The plural helper must also choose "has" or "have".
  When the shared-only switch is on, K equals M and the second sentence is unchanged.
- Link to the lists, text stands alone and front-loaded (principle 10): "Go to the regular and guest lists" (same page, target is the Regulars heading). A link back from the lists, placed under the Guests list: "Go to cast members and their hit movies".
- The drawing is not the only route: every mark's information is in the lists, so no fact exists only in the picture. State nothing else about this.

## 6. Switch: movies with only one cast member

- Label, never changes, describes the on state (principle 19): "Only movies with two or more cast members"
- State by `aria-pressed` plus a visible check mark before the label when on (F5: outline button, bold on, real check glyph or CSS-drawn mark; not colour alone).
- Default off. When on, cast members left with no movie are removed from the drawing, and the summary line updates (section 5).
- The control sits next to the key or the filter; its words are the same wherever it sits.
- Do not call this "shared movies only" in visible text: "shared movie" is the lists' section name ("Movies they share") and means the same thing, but a reader should not have to connect them. The glossary keeps "shared movie" as the one name for the concept in the lists.

## 7. Empty states

1. No cast member meets the episode setting with a hit at the box office setting:
   "No cast member with {E} or more episodes has a movie that earned {words} or more worldwide."
   Controls, each only when a next step exists, both visible together:
   - "Show {next lower episodes} or more episodes" (example "Show 5 or more episodes"; none at 1 episode)
   - "Show {next lower dollars} or more" (example "Show $50 million or more"; none at $25 million)
   Both buttons change their control; focus moves to the status sentence.
2. The shared-only switch leaves nothing: "No movie has two or more cast members at these settings." plus the same two buttons and the sentence, and a control that turns the switch off is the switch itself (it stays visible).
3. Too many to draw (only if the UX researcher sets a cap): "{N} cast members and {M} movies are too many to draw at once." followed by up to three controls, each only when a next step exists:
   - "Show {next higher episodes} or more episodes" (example "Show 10 or more episodes")
   - "Show {next higher dollars} or more" (example "Show $200 million or more")
   - the link "Go to the regular and guest lists"
   This is not an error; no apology, no "oops" (principle 17).
4. Data did not load, expired, no script: existing strings stand (section 9, item 8 changes the no-script line).

## 8. Does the page say what the filter counts

Say nothing extra. The label and every option already say "episodes" ("Cast members with at least" / "10 episodes"), which is the whole fact (principle 18: help text is earned). A line like "Episodes, not screen time" would introduce the idea it denies, and a "not X" device is banned (principle 24 and the voice rules). The page never uses "screen time", "time on screen" or "minutes" anywhere, including in the footer; the one place a reader might expect more is the billing note, which already says billing is "not the size of the part". If the owner asks where screen time is, the answer is in the review notes: The Movie Database gives episode counts only.

## 9. Existing strings the drawing changes

1. Search label (index.html:31) "Find a character or actor in all three lists" becomes "Find a character or actor". If the drawing responds to the field, no further string; the status line "Matches: {N} regulars, {N} shared movies, {N} guests." stays as is. Reason: "all three lists" stops being the whole of what the field filters (principle 1).
2. Status line "Showing movies that earned {words} or more worldwide." (index.html, below the control) stays: it still describes the box office control for the lists. The new sentence in section 3, item 3 repeats its dollar wording from the same computed {words}, so the two never differ.
3. "Include guests" (index.html:69) stays and keeps its meaning (guests in the "Movies they share" list). The drawing's inclusion is the episode filter, so no "Include guests" appears in the drawing. cross-seat: two controls decide who is shown (the lists' toggle and the drawing's filter); the UX researcher decides whether that costs a reader a wrong tap.
4. Heading "Movies they share" and its lead (app.js:402-407) stay (the lists are the table view of the same data).
5. Column heads "Hits at {words} or more" stay.
6. "Biggest hit: {title}, {amount}" (app.js:291) stays (it is a list line).
7. Billing footnote (index.html:63): the sentence is unchanged; it must be on screen once before the first "Billed" a reader sees. If the drawing comes first, the sentence sits under the drawing's key (section 2), and the lists keep their copy. One sentence, two places, same words.
8. `<noscript>` (index.html:25) "Turn on JavaScript to see the cast tables." becomes "Turn on JavaScript to see the cast lists and the circles that join cast members to movies."
9. `<meta name="description">`: "See which Gilmore Girls cast members appeared in hit movies, which movies put two of them together, and who has the most hits." still true; no change.
10. Source and attribution lines, load error, expired state, unknown box office disclosure: unchanged.
11. Delete nothing. No earlier "Regulars" and "Guests" string, jump link or heading changes. The earlier tree-form strings ("Gilmore Girls" root, "Also {name}", "Hits for {lead}", "Show all movies", "Hide all movies", the Regulars and Guests H2s replacing "Who has the most hits") are withdrawn.

## 10. Glossary changes

| Concept | The one name | Builder word it replaces | Appears |
|---|---|---|---|
| A movie | movie / movies (never film) | film, picture, title | everywhere |
| The picture | no visible name; heading "Cast members and their hit movies" | graph, network, diagram, map, bubbles | heading, jump link, accessible name |
| A person drawn | cast member (mark label: lead name) | actor node, person node, vertex | key, status, summary |
| A movie drawn | movie (mark label: title) | film node, vertex | key, summary |
| Line between them | "a line joins each movie to every cast member in it" | edge, link, connection | lead only |
| Size of a movie circle | worldwide box office | gross, weight, radius | key caption |
| Episode filter | "Cast members with at least" + "{N} episodes" | eps, screen time, tier | filter, status |
| Movie with 2+ cast members | shared movie (lists); "two or more cast members" (drawing) | connected | summary, switch |
| Switch | "Only movies with two or more cast members" | hide singletons | switch |
| Close the card | "Close details" | dismiss, X | card |

## 11. Plural and zero forms (all through `plural()`)

| Concept | 0 | 1 | many |
|---|---|---|---|
| cast members | cannot occur in the summary (empty state shows) | 1 cast member | 44 cast members |
| movies | cannot occur in the summary (empty state shows) | 1 movie | 120 movies |
| movies with two or more cast members | 0 movies have two or more cast members | 1 movie has two or more cast members | 17 movies have two or more cast members |
| hits | 0 hits | 1 hit | 14 hits |
| episodes | never shown (1 or more) | 1 episode | 154 episodes |
| episodes in the status sentence | n/a | "1 or more episodes" | "10 or more episodes" |

## 12. Platform notes

- Android Chrome and iOS Safari replace a native picker with the system list; the option words ("1 episode", "10 episodes") stand alone. Desktop shows the same strings.
- Labels on circles and the card wrap on a 390-pixel phone, never truncate with an ellipsis; "Mission: Impossible - The Final Reckoning" and "Mitchum Huntzberger" must be readable in the card at least.
- "Select a circle to see its details." is read the same with touch, mouse and a screen reader.

cross-seat: marks need accessible names and focus order (section 4); keyboard behavior and the choice of picker or radios are the UX researcher's.
cross-seat: the votes sentence in index.html:99 says "fewer than 20 votes"; the 2026-12-08 constraint said 300. One is stale; Eng or the data owner decides before the page ships.

## 13. The turnable drawing (owner's third message: three dimensions, drag and zoom)

1. Instructions, one line under the lead, directly above the controls, always visible, never inside the key (the key names marks; this names actions). The line is computed from the input. Verbs: "Drag", "Pinch", "Scroll", "Select" (principle 28: no "click" on touch).
   - Mouse: "Drag to turn the view. Scroll to zoom. Select a circle for details."
   - Touch, drag switch on: "Drag to turn the view. Pinch to zoom. Select a circle for details."
   - Touch, drag switch off: "Dragging scrolls the page. Pinch to zoom. Select a circle for details."
   - Keyboard, in the drawing's `aria-description` only, not visible: "Arrow keys turn the view. Plus and minus zoom. Escape closes details." (Visible only if the UX researcher shows a keyboard line; then the same words.)
   Never visible or in an accessible name: orbit, rotate, spin, camera, canvas, WebGL, three.js, scene, node, edge. The reader's verb is "turn". "3D" does not appear: it names the technique, tells the reader nothing the instruction line does not, and "3D" is an unexplained abbreviation under the no-acronym rule (principle 15).
2. Buttons beside the drawing, each named by its action; text the reader sees first, `aria-label` equal to it unless a glyph is shown:
   - "Zoom in" (glyph "+" allowed; `aria-label` "Zoom in")
   - "Zoom out" (glyph "-"; `aria-label` "Zoom out")
   - "Reset view" (visible text; returns turn and zoom to the start; no confirmation, no consequence to state)
   - Phone only, if the UX researcher keeps it: a switch, label never changes, describes the on state: "Drag to turn the view". On = a drag turns the drawing. Off = a drag scrolls the page. `aria-pressed` carries the state, plus the visible check mark (F5). The instruction line in item 1 follows the switch.
   - A button disables at its limit only if the UX researcher disables it; a disabled "Zoom in" keeps its name.
3. Fallback, when the drawing cannot be shown on this device or browser, replacing the drawing, key and controls, with the heading and the lists left in place:
   "The drawing cannot be shown in this browser. The lists below show the same cast members and movies."
   Action: the link "Go to the regular and guest lists". No "WebGL", no "update your browser" blame, no apology. If the drawing stops after it was shown: "The drawing stopped. Reload the page to draw it again." The page wording never says "graphics card", "hardware acceleration" or "support".
4. Text alternative of a picture a screen reader cannot use:
   - Accessible name (the group, `role="img"`): "Cast members and the movies they appeared in" (section 5, unchanged).
   - Description, computed, the visible summary line and the group's `aria-describedby`: "A drawing of {N} cast members and {M} movies, with a line from each movie to every cast member in it. {K} movies have two or more cast members. The lists have the same information."
     Forms follow section 11 (1 cast member, 1 movie, "has" and "have"); each sentence is 25 words or fewer.
   - Link, same words as section 5, directly after: "Go to the regular and guest lists".
   - Marks are not individually reachable by a screen reader unless the UX researcher builds them as buttons (section 4 names stand if so). Nothing in the drawing exists only there; the lists hold every fact.
5. Solar system vocabulary stays out: no sun, planet, moon, star, orbit, galaxy, universe, constellation, system. Reasons: it describes the builder's picture, not the data; "star" would collide with actors; "orbit" implies a movement the data does not have (principle 1, 4; the 2026-10-25 learned rule that a builder's metaphor is not a name). The reader's metaphor can live in the owner's head; the page says "circle", "line", "turn" and "zoom".
6. Loading, while the drawing settles into place: show nothing if it settles in under one second. After one second show, as a status line (`role="status"`, announced once, not on every frame): "Arranging {N} cast members and {M} movies." It disappears when settled; no "done", "ready" or "loaded" message follows. Under reduced-motion settings the drawing does not animate, and the line is not shown.
7. Withdrawn: section 4's "Select a circle to see its details." instruction is superseded by item 1.
