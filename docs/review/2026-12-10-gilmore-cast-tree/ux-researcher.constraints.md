# UX researcher: binding constraints, the 3D cast and film network (2026-12-10, before the build; final form, replaces the "tree" and the flat "network" readings)

Seat: UX researcher. Domain: what the reader sees and does. Principles cited by number from ~/.claude/standards/ux/current.md. Platform status for every item: Android Chrome, iOS Safari (tab and standalone), desktop web = **reasoned** until the lead's captures (section 10) verify them; none is verified on hardware. Widths: 390 px first, then 1280 px. Each item is testable by looking at the page or its DOM.

Owner decisions taken as given: a WebGL 3D network drawn with three.js; cast members and films are bodies in space joined by lines; a film's size shows worldwide box office; the reader drags to rotate and zooms (pinch on a phone, wheel on desktop); a filter on cast members by episodes (screen time is not in the data, the page says episodes and never implies screen time).

Dissent, one line each, not re-argued:
- 3D: rotation hides bodies behind other bodies and gives depth that carries no data; the numbers must be printed on the page because position in depth cannot be read (the lists and the detail panel carry them).
- Pan-and-zoom canvas: a canvas that owns touch gestures can trap the page scroll on a phone; ruled below with an explicit Explore mode instead of denying it.
- Motion: a moving graph is hard to compare and costs battery; ruled below as motion only in answer to input.

Still binding from 2026-12-08 (lead.resolutions.md wins on strings): items 7 (list sort), 13-15, 29-37 (type, targets, tabular numbers, colour, focus, safe areas), 39-46 (what must not be on the page, except where this file overrides 39 for hover: still no hover-only data), 47-49, every content-designer string and every security constraint. **Superseded here:** 2026-12-08 items 1-3, 6, 11, 12 (the radio grid, see 7.1), 16-21, 38, 50. The three lists stay on the page as the table view (8.4).

## 1. The stage and how a phone scrolls

1.1 **Stage height.** At 390 px: `height: 48svh`, minimum 300 px, maximum 480 px, with a 360 px fallback where `svh` is unsupported (so on a 390 by 844 phone the stage is about 405 px and about 440 px of other content stays on the screen). At 1280 px: 560 px tall, as wide as the content column, capped at 880 px, centered. The stage is in normal page flow; never fixed, sticky, full-screen, or taller than the viewport at any width. Test: at 390 by 844 and 390 by 667 the page can be scrolled with a one-finger drag that starts below or above the stage.

1.2 **Chosen: an explicit "Explore" control turns drag and pinch on.** The other options fail: a margin outside the stage alone is too thin (16 px) to scroll from; a stage-under-the-viewport rule alone still traps one-finger drags that start inside the stage (most of the screen); a "two-finger scroll" rule cannot be built reliably on iOS Safari (it gives no hook for a two-finger page scroll). Rules:
- **Explore off (the default on load, and at every load; coarse pointers):** the stage has `touch-action: auto` for the page's gestures, i.e. one-finger vertical drag over the stage scrolls the page, and pinch zooms the page as normal. A tap on the stage selects a body (4.4). The stage shows one line of text at its bottom edge, 14 px: "Press Explore to turn and zoom."
- **Explore on:** the stage has `touch-action: none`; one-finger drag rotates, two-finger pinch zooms, and nothing in the stage scrolls the page; the page still scrolls by a drag that starts anywhere outside the stage (the title, settings, controls, panel, lists). The stage gets a 3 px outline and the line changes to "Drag to turn, pinch to zoom. Scroll the page from outside this box." The button label always names the action it will do: "Explore" (off), "Stop exploring" (on), with `aria-pressed`; 48 px, in the control row (6.1). Escape and tapping the button turn it off.
- **Desktop (fine pointer, hover available):** a mouse drag in the stage rotates at all times (a drag cannot be a page scroll); the wheel scrolls the page unless the Ctrl or Cmd key is held, or the Explore button is on; a trackpad pinch (a wheel event with ctrl) zooms the stage. A visible hint under the controls on fine pointers: "Hold Ctrl or Cmd and scroll to zoom." The Explore button exists at 1280 px, same place, same wording.
- No scroll chaining trap: the stage never calls `preventDefault` on a pointer or touch move unless Explore is on (use CSS `touch-action`, and pointer events, rather than non-passive touch listeners); no `overflow` scroll container inside the stage; no `user-scalable=no` on the viewport.

1.3 **Platform consequences, reasoned.** iOS Safari (tab and standalone) and Android Chrome both honour `touch-action: none` and `auto` on an element, so the Explore switch changes behaviour without a page reload. `touch-action: none` also removes double-tap zoom over the stage; acceptable because the zoom buttons exist (6.1). Keep 16 px between the stage and each screen edge so a drag that starts at the very edge does not collide with the iOS standalone edge-swipe back or the Android system back gesture; no body is drawn in that margin at the Reset view. Android Back and the iOS edge swipe leave the page (state is set with `replaceState`); Explore does not capture them.

## 2. Size in 3D

2.1 **Radius carries box office as its square root; the cross-section area on screen (the disc a sphere projects) is proportional to box office.** Radius = R_max * sqrt(box office / largest box office in the data); the largest is Avengers: Endgame (about $2.9 billion). Why this one: the reader judges a sphere by the disc they see, not its volume; volume proportional to box office (radius as the cube root) would make Endgame look only about 9 times a $100 million film's disc instead of 29, understating the data; radius proportional to box office would make the disc 841 times (the lie factor of 29). The zero baseline is zero box office; the same scale applies to every film at every setting (a film does not change size when the setting changes). Test: two films' rendered disc diameters squared are in the ratio of their box offices within 2 percent at the Reset view.

2.2 **Minimum and maximum, at the Reset view at 390 px:** maximum radius 24 px (Endgame, 48 px across); minimum is whatever the scale gives: about 4.5 px radius (9 px across) for a $100 million film, about 2.2 px radius (4.5 px across) for a $25 million film. **No minimum-size floor** (a floor misstates the ratio; Principle 19); small films keep a 1.5 px outline ring so they are visible. At 1280 px R_max may be 32 px; the scale is the same for all films on one screen. Because small bodies are not tappable (2.5 px radius), a body's hit test is its screen position plus a 22 px radius (4.4).

2.3 **Camera: orthographic, not perspective.** Perspective makes nearer bodies larger, so a $100 million film in front would look larger than a $500 million one behind it and the encoded quantity would be misread; an orthographic camera draws every body at the same size whatever its depth, so on-screen area is only box office (and zoom, which scales every body equally). Depth is read from rotation. No fog or depth fade that dims a body or its label below 3:1. The cast-member shape is a fixed size (2.4). Every film's label carries its amount (4.2) so size never carries the number alone.

2.4 **A cast member's body is a fixed-size cube (about 20 px across at the Reset view); its size means nothing.** Not hits (the lines show it, and the panel prints it), not episodes (the filter carries that, and a second size encoding for a different shape would read as the same unit).

2.5 **Size key, with real amounts, in HTML (not in the canvas), directly under the stage's controls:** three discs drawn at the true Reset-view scale (CSS circles whose width comes from the same scale function), labelled "$250 million", "$1 billion", "$2.9 billion" (the third is the largest film in the data), with "Disc area is worldwide box office, at the starting zoom." Test at the Reset view: each key disc's diameter equals the diameter of a body of the same box office. After zooming, the key still says "at the starting zoom"; relative sizes of bodies are unchanged by zoom.

## 3. Layout

3.1 **A deterministic "solar system" structure, not a force-directed layout.** Each cast member is a sun (the cube); that person's films orbit it as spheres; a film shared by two cast members sits between its two suns on the line joining them, with a line to each. Why for this data: most films belong to one person (Melissa McCarthy 14, Sean Gunn 9) and only five are shared at the default, so a force layout would be 26 near-identical star clusters in random places, would settle with motion, would change on every load (the owner cannot point to "Sean Gunn's cluster, left of Melissa's" in a shared link), and would become a hairball at 338 guests. A structured layout is the same every load, needs no physics, and reads like the owner's solar system.

3.2 **Rules.**
- **Deterministic, no randomness:** no `Math.random`; the same data and settings give the same positions. Test: load twice, capture the Reset view, the two stills are identical.
- **No body at the center.** The camera orbits the centroid of the drawn bodies; no "Gilmore Girls" hub node (it would be a third kind of body joined to every sun and would turn the graph into a star).
- **Suns on a shallow helix or ring around the centroid**, ordered so that people who share a film are neighbours: the connected group with the most shared films first (at the default: Mitchum Huntzberger, Kirk Gleason, Sookie St. James adjacent; Morey Dell next to Dean Forester), then everyone else by hits descending (ties by biggest single hit).
- **Films orbit their sun** at a fixed orbit radius per sun that grows with the number of films (so they do not overlap), spread over a sphere by a fixed formula (a Fibonacci spiral), biggest box office first. Orbit distance carries no data and no orbit rings are drawn (non-data ink).
- **Shared films** sit on the segment between their suns, with two lines; a film in three or more people's credits sits at their centroid with a line to each.
- **No body is completely hidden behind another at the starting camera angle:** every drawn body has at least a 4 px visible sliver at the Reset view. Test: count visible bodies in the Reset capture equals the drawn count in the summary line.
- **Camera limits:** tilt limited to plus or minus 80 degrees (no flipping upside down), turn unlimited, zoom from 0.5 times to 8 times the Reset view. Reset view fits all drawn bodies in the stage with a 16 px margin and a slight tilt of 20 degrees.

3.3 **Films with one cast member are drawn by default.** The owner asked to see the actual movies and also how they are related; only five films are shared at the default, which would be a seven-body graph with 80 films missing. A button "Only films shared by two or more" (48 px, `aria-pressed`, off by default) hides one-person films and then any cast member left with none. If none are shared at the current setting, the panel shows the sentence "No film at this setting has two cast members from the show." and the button "Show all films", never an empty stage.

3.4 **Regulars with no hits are not drawn** (there is nothing to join them to); the summary line says how many are left out and links to the lists that name them ("18 regulars have no movie at this setting; see the lists").

## 4. Labels in 3D

4.1 **Labels are real HTML text laid over the canvas (screen-space, always facing the camera by being flat), positioned from each body's projected position by script**, not canvas textures or sprites (sprite text is blurry on retina, not selectable, not translatable, and a screen reader cannot reach it). Constant size at every zoom and angle; never scaled by depth or zoom. Minimum 14 px (cast member names and film titles 14 px bold or regular; amounts 14 px). They wrap to at most two lines and are not truncated within that; an overlay `aria-hidden` (the panel carries the accessible text, 8.1).

4.2 **What is labelled, by priority:**
1. The selected body and its neighbours, always.
2. Search matches, always.
3. Every cast member (character name for 10 or more episodes, actor for fewer; the existing rule, regulars lead with character, guests with actor), in bold.
4. Films, biggest box office first: title, year, and amount ("Thor: Love and Thunder, 2022, $761 million"), as many as fit without touching another label or the cube or the edge of the stage.
A label that would overlap a higher-priority label, a body, or the stage edge is not drawn; it is never shifted onto another label, never shrunk below 14 px, never truncated with an ellipsis. Zooming in reveals more titles (the rule re-runs at each camera change). Test: at the Reset view no two labels overlap and every cast member is labelled; no label is cut by the stage edge; every label text is at least 14 px.

4.3 Every film's title is on the page as text without a tap in the lists and, for the selected person, in the panel (4.5). The stage cannot promise all 85 titles at once (the owner's 2026-12-10 first message, "see the actual movies", is met by the panel's list of all of a person's films and by the lists below; the labels reveal as the reader zooms).

4.4 **Tap, no hover.** A tap or click anywhere selects the nearest body whose projected center is within 22 px of the tap (ties go to the cast member, then the larger film). A tap on empty space clears the selection. A tap does not start a drag, does not move the camera (4.6 exception), and works with Explore off. On desktop a hover may preview the highlight (gated by `@media (hover: hover)` so iOS does not stick it), but nothing is available only on hover.

4.5 **The detail panel sits outside the canvas, directly under the stage controls, in normal page flow (not an overlay, not a bottom sheet, not fixed), real text, `aria-live="polite"`.** Empty state, one line: "Tap a cast member or film." It reserves at least five lines of height so the page below does not jump. Selecting a cast member shows: the name with the actor, "{N} episodes in Gilmore Girls and A Year in the Life", "{K} films at or over $100 million" followed by every one of those films as a line "{Title}, {year}, {amount}, billed {ordinal}" (box office descending), and "Shares a film with: {name} ({actor}), {title}" (one line per person, film named); up to two "Under $100 million: ..." lines (the Sisterhood of the Traveling Pants, 2005, $39 million, is always listed for Rory Gilmore while above $39 million, drawn as a hollow wire sphere, labelled "Under $100 million", not counted and not joined by a line). Selecting a film shows: title, year, "$761 million worldwide", then one line per cast member in it, "{name} ({actor}), billed 23rd", each name a button (44 px) that selects that cast member. A "Clear selection" button (44 px) is always the way out (Principle 4). "Go to a cast member" is a native select in the panel's top row listing every cast member drawn, so a small body is reachable without precise tapping (recognition over recall).

4.6 Selection from outside the canvas (the panel's name buttons, the select, search) recenters the camera on that body, instantly (not under reduced motion) or in 300 ms or less eased otherwise. A selection made by tapping a body never moves the camera.

4.7 Selection is in the URL as a fragment (`#person-sookie-st-james`, `#film-thor-love-and-thunder-2022`, slugged from the data and matched against what is drawn before use), set with `replaceState`; opening it selects the body and recenters. The camera is also in the URL after a gesture ends (`cam=azimuth,tilt,zoom`, throttled, `replaceState`) so any view is deep-linkable and capturable.

## 5. Identity, selection, neighbours, search, key

5.1 **Identity without colour:** cast member = cube; film = sphere (shape is read from every angle, unlike a flat symbol); plus the label wording (a person's name with "episodes" in the panel, a film's title with a dollar amount). Colour is supplementary: one tone per kind, each 3:1 against the stage background, light and dark (the stage background follows `prefers-color-scheme`). The page must be readable in greyscale. Under-the-setting films are wire (hollow) spheres, labelled "Under {amount}".

5.2 **Key (HTML, under the controls, with the size key):** a cube and the words "Cast member (all cubes are the same size)", a filled circle and "Film (disc area is box office)", a hollow circle and "Film under the setting, not counted". Glyphs are CSS shapes, not images. Both sit in one text-only block, not a round trip to another page.

5.3 **Selected body:** a 3 px flat ring (a screen-space outline) and its label bold. **Neighbours** (the films of a selected cast member; the cast members of a selected film): a 2 px ring and their labels shown. **Everything else** dims (marks to about one third opacity, lines faint) but is not hidden and its labels, when drawn, keep 4.5:1 contrast text (dim marks, never dim text). **Lines** are at least 1.5 CSS px wide on screen at every zoom (screen-space width, not world units) and at 3:1; lines incident to the selection are 3 px. Test by selecting Kirk Gleason: Kirk, his 9 films ringed, the three Guardians films and Thor with two lines highlighted.

5.4 **Search** ("Find a cast member or film", 48 px, 16 px type) removes non-matching bodies (a matching cast member stays with all their films; a matching film stays with all its cast members); matches get the 3 px ring and a label; the status line says "Showing {n} of {N} cast members." If exactly one cast member or film matches it is selected. Matches beyond the drawn batch (8.2) are drawn. Empty state: "No match. Try the character's first name."

## 6. Controls beside the stage (every drag and pinch has a button; Principle 15)

6.1 **Directly under the stage, two rows, all real `<button>`s, 48 px tall, 8 px apart, labels are words:**
- Row 1: **Explore** / **Stop exploring**, **Zoom in**, **Zoom out**, **Reset view** (four buttons, each at least 80 px wide at 390 px; if the labels do not fit on one row they wrap to two rows of two, never truncated).
- Row 2: **Turn left**, **Turn right**, **Tilt up**, **Tilt down**.
Zoom steps are 1.5 times, turn steps 15 degrees, tilt steps 10 degrees, instant (or 150 ms or less, none under reduced motion). Buttons stay present at all times (no layout shift); a button at its limit is disabled with its state announced, not removed (Principle 12 by analogy). All work with Explore off and on.

6.2 **Keyboard.** The stage is one focus stop (`tabindex="0"`, `role="group"`, name "3D view of the cast members and films; the lists below hold the same data"); with it focused: arrow keys turn and tilt by one step, plus and minus zoom, zero resets, Escape stops exploring; Tab leaves (no trap). Focus ring 2 px at 3:1 on the stage and every control. Tab order: settings selects, summary line link, stage, row 1, row 2, panel (select, Clear selection, name buttons), search, "Only films shared" button, lists.

6.3 **Motion.** No automatic rotation on load or at idle, no "attract mode", no idle breathing. No render loop: the scene is drawn only when the camera, selection, setting or size changes (on demand), so an idle page draws zero frames. Drag may carry a short inertia (at most 400 ms) under normal motion settings. **Under `prefers-reduced-motion: reduce`: no inertia, no easing, no tweened camera moves, no transitions; a rotation moves only as the finger moves or in discrete button steps.** The page's own 150 ms rule from 2026-12-08 item 14 applies to any other change.

## 7. Settings, filter, search, and the cap

7.1 **Two native `<select>` controls, stacked, above the stage, each full width, 48 px, each with a visible label above it** (Robby 2026-11-08, Learned: scroll length beats showing every choice; replaces the 2026-12-08 radio grid for the box-office setting). First: "A hit earned at least": $25 million, $50 million, **$100 million (default)**, $200 million, $500 million, $1 billion, as resolved. Second: the episode filter, label "Cast members with at least this many episodes" (final words by the content designer; the word is "episodes", never "screen time", "time on screen", "minutes" or "role size"): "1 episode or more (everyone)", "3 episodes or more", **"10 episodes or more" (default; the existing regular line)**, "25 episodes or more", "50 episodes or more", "100 episodes or more". **Each episode option shows its live result at the current box-office setting** ("10 episodes or more · 26 people"). Both values are in the URL (`?bar=100&eps=10`), both restated in the summary line.

7.2 **Order top to bottom:** title; box-office select; episode select; summary line (live, with the "see the lists" link); the stage; controls (6.1); keys (2.5, 5.2); the detail panel; search and "Only films shared by two or more"; the lists note and the lists. The settings sit above the stage so the stage shows what they produced; the search sits below because it narrows what the settings drew.

7.3 **A cap, never a freeze.** At most 40 cast members (the 40 with the most hits at the current setting, ties by episodes) with all their films are drawn at once; at the default (26) there is no cap. When there are more, the summary line says exactly "Showing 40 of 364 cast members, the 40 with the most hits." and a button "Show 40 more cast members" (the live remaining count) appends the next 40; bodies already drawn keep their positions, new ones go on an outer ring; existing selection and camera stay. Search reaches any cast member regardless of the batch. The page stays responsive and scrolls while a batch is built; if a build takes more than 1 second, the summary line says "Drawing {n} bodies." Total bodies are capped near 400.

7.4 The episode filter governs the graph only; the lists below keep their split at 10 episodes and the box-office setting; a one-line note above the lists: "The lists always split at 10 episodes; the 3D view follows the episode setting above." (flag: the owner may want the lists to follow the filter; not assumed.)

## 8. Fallbacks and accessibility

8.1 **What a screen reader gets:** the canvas and the label overlay are `aria-hidden="true"`; the accessible path is the summary line (live), the panel (live), the "Go to a cast member" select, search, and the lists. The summary line is text and lists the shared films by title when 8 or fewer, otherwise gives the count and the link to the lists ("Showing 26 cast members and 85 films. Films with two or more cast members: Guardians of the Galaxy, Guardians of the Galaxy Vol. 2, Guardians of the Galaxy Vol. 3, Thor: Love and Thunder, Cheaper by the Dozen."); never a total of hits across people (a shared film counts twice).

8.2 **No WebGL, three.js failed to load, or the script is blocked:** the stage area is replaced by a bordered text block "The 3D view needs WebGL, which this browser did not start. The lists below show the same data." with a link "Go to the lists"; the Explore, zoom, turn and tilt buttons, the keys and the panel are not drawn; the settings, search and the lists keep working and the lists open at the top of the page's content. With scripts off (noscript) the lists are the page. The detection is by trying to create a context in a try block, not by user-agent.

8.3 **Context lost** (`webglcontextlost`, common on a low-memory phone returning from the background): prevent the default, show in the stage the line "The 3D view stopped. Press Try again." with a 48 px button "Try again" that rebuilds the scene, keep the selection and camera in the URL; the page never goes blank; on `webglcontextrestored` the scene redraws itself. **Low-power phone:** pixel ratio capped at 2; render on demand only; the cap of 7.3; no antialiasing requirement; a visible link at the top of the stage section, "Skip to the lists" (44 px), always present, so a reader whose phone is slow can leave the stage; no automatic downgrade by guessing.

8.4 **The lists stay on the page, open, below the 3D section, under one heading "Lists: the same data as text"** (who has the most hits, movies they share, guests; unchanged). They are the table view and the non-3D, non-pointer, non-WebGL alternative. The lists use the box-office setting; the single search field above covers both the stage and the lists.

8.5 Text 16 px body, 14 px muted, 200% text with no horizontal scroll at 390 px (the stage scales to the width, controls wrap, labels stay 14 px at the zoomed text size); contrast 4.5:1 text, 3:1 marks and lines, light and dark; focus rings as 6.2.

## 9. First screen, what is removed, what must NOT be done

9.1 **First screen at 390 by 844, top to bottom, no scroll, no tap:** page title (two lines); the two selects with their labels; the summary line; the whole stage (about 405 px) showing the first view of the bodies with the cast member cubes and their labels and the disc sizes; the controls row 1 (Explore, Zoom in, Zoom out, Reset view) at least touching the fold. Not necessarily visible: row 2, the keys, the panel, the search, the lists. Test: in the 390 by 844 capture both selects, the summary line, the full stage and a size comparison (a Guardians disc and a smaller film) are visible. At 390 by 667: both selects, the summary line, and at least 300 px of stage are visible (controls below the fold).

9.2 **Removed from the page:** the radio-grid form of the setting (replaced by selects); the jump line of three links; the flat row graph and the tree form (never built); the box-office bar stays in the lists only; the search label "in all three lists" (now "Find a cast member or film"); the 2026-12-08 sentence "no node-link graph" is overridden by the owner.

9.3 **Must NOT be done:**
1. No perspective camera or any depth-based size, fog or opacity that changes a body's apparent area or a label's contrast.
2. No force-directed or physics simulation, no settling animation, no random placement, no animated layout.
3. No radius-proportional or volume-proportional box office; no minimum-size floor; no size encoding on cast cubes; no second encoding of box office (colour ramp, height, position).
4. No auto-rotation on load or at idle, no continuous render loop, no motion when the reader does nothing, no motion under reduced motion beyond finger-driven rotation.
5. No gesture capture that cannot be turned off: Explore must be off on load at coarse pointers, and one-finger vertical drags outside the stage must always scroll the page; no scroll container inside the stage; no `user-scalable=no`; no `touch-action: none` unless Explore is on.
6. No label that is truncated, overlapped, shrunk below 14 px, scaled by depth, drawn into the canvas as a texture, or shown only on hover.
7. No hover-only information; no popover, tooltip, bottom sheet, modal or panel over the stage; no sticky or fixed overlay.
8. No colour alone for kind, selection, shared, under-the-setting or search match.
9. No screen-time language: "screen time", "time on screen", "minutes", "role size", "lead", "supporting"; episodes only.
10. No count standing in for a list (the summary lists the shared films by title when 8 or fewer); no total of hits across people.
11. No drawing of all cast members at once beyond the 40 cap; no infinite scroll; the batch is a button.
12. No central hub node, no orbit rings, no grid, axes, skybox, stars, background art, or other non-data ink.
13. No images or photographs (security constraint), no inline styles or scripts, no third-party hosts (three.js vendored; CISO rules).
14. No auto-camera move when the reader taps a body; the camera moves only on the reader's gesture, a button, or a selection made outside the canvas.
15. No removing the lists or hiding them behind the WebGL check.

## 10. Capture set (stills cannot show rotation: fixed camera states, each stating viewport and time; a P1 may be raised only from these)

Fixed camera views, set through the buttons or the `cam=` parameter (4.7), the same views at 390 and 1280:
1. Reset view (azimuth 0, tilt 20 degrees, zoom 1): the default. Take it twice, reload between, to show identical layout.
2. Turned 90 degrees right (six Turn-right presses), and 180 degrees.
3. Tilt up to the top-down limit (80 degrees), and the matching bottom view.
4. Zoom 4 times centered on the Mitchum, Guardians, Kirk, Thor, Sookie cluster (labels reveal, shared films with two lines).
5. Zoom out to 0.5 times.

States (at the Reset view unless noted):
6. 390 by 844 first screen, Explore off (the line "Press Explore to turn and zoom."), and the same with Explore on (outline, "Stop exploring").
7. Kirk Gleason selected (ring, neighbours ringed, dimmed rest, panel text below), then Thor: Love and Thunder selected, then Rory Gilmore selected with the Sisterhood row and wire sphere at $100 million.
8. $25 million (smallest discs, 116 times), $1 billion (a handful), and a setting with no shared films (the sentence and button).
9. Episode filter "1 episode or more": the option labels with live counts, the summary line "Showing 40 of {N} ...", then after "Show 40 more cast members" (existing bodies unmoved).
10. Search for a guest beyond the first 40 (for example Hamm) and for "Guardians".
11. Size key at the Reset view next to bodies of the same amounts (2.5), with measured pixel diameters from the DOM or the capture.
12. Fallbacks: WebGL disabled (Chrome started with 3D APIs disabled) showing the text block and the lists; context-loss state if it can be forced (the "Try again" line); scripts blocked.
13. 390 by 667 first screen; 390 at 200% text; 390 dark; 390 greyscale; reduced motion emulated with a rotation by button.
14. 1280 light first screen; 1280 with a focus ring on the stage and on a button; 1280 dark.
15. DOM evidence (not stills): computed `touch-action` of the stage with Explore off (auto) and on (none); the stage's height in px at 390 by 844 (about 405) and 1280 (560); canvas and label overlay `aria-hidden="true"`; a render counter reading no more than 1 frame in 5 idle seconds; scroll test: with Explore on, a vertical drag starting on the controls scrolls the page and a drag starting on the stage rotates; the camera is a `OrthographicCamera`; no `Math.random` in the layout (identical Reset captures).

Platform status: Android Chrome (tab and installed app), iOS Safari (tab and standalone), desktop web: all reasoned (touch-action behaviour, pointer events, native select pickers, `svh` units, WebGL context loss on mobile are documented platform behaviours, none verified on hardware; the lead's desktop Chrome at phone width cannot show touch gestures at all, so the Explore, pinch and scroll items stay "unverified on hardware" even after the captures).

## Cross-seat notes (zero weight here)

- cross-seat (CISO): three.js and any helper must be vendored, same-origin, pinned and hash-checked; labels are DOM text via createElement and textContent; positions set through `element.style` (permitted) or CSS custom properties; URL fragments and `cam=` values must be parsed against an allowlist and clamped before use; WebGL needs no new CSP directive beyond what vendored scripts need.
- cross-seat (Eng): build the scene on demand (no rAF loop), dispose geometries and materials on a setting change, instance the spheres, keep the label overlay to the visible set; keep the film-by-person and shared-film indexes built once per load; stability of the layout under "Show 40 more" (existing positions fixed) is a data-structure choice.
- cross-seat (content designer): new strings: the episode label and options, "Explore" / "Stop exploring", the two hint lines, the key sentences, the summary line, "Go to a cast member", "Clear selection", "Only films shared by two or more", "Show 40 more cast members", "Try again", the fallback sentences, the lists note, "Skip to the lists", "Under {amount}:", "Shares a film with:".
