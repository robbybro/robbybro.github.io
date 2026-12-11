# Owner direction (2026-12-10), after seeing the live page

First message:
> I want to see that actual movies and have this display as a tree

Second message, which replaces the lead's first reading (a hierarchy):
> So like actors how they're related and the films with the size of the film nodes representing gross incomenand edges connecting to actors. And add an actor filter as well so you can filter by # eps or screen time on the Gilmore girls side

Third message:
> That's ok. Do it in threejs and make it 3d and draggable / zoomable like a solar system

("That's ok" answers the lead saying screen time is not in the data.)

## What is decided (owner)
1. A drawn network with two kinds of node: cast members and movies.
2. A line joins a movie to each cast member in it; two cast members are related through a movie they share.
3. A movie node's size shows its worldwide box office.
4. The movie titles are on the page (in the drawing), not behind a tap.
5. A filter on cast members by number of Gilmore Girls episodes.
6. Drawn in 3D with three.js; the reader drags to rotate and zooms, like a solar system viewer.

## What cannot be built as asked
- **Filter by screen time: not available.** The Movie Database gives episode counts per role and nothing about time on screen. The filter is by episodes only.

## Owner overrides of the 2026-12-08 constraints
| Seat | Constraint overridden | The seat's argument then | Owner's call |
|---|---|---|---|
| ux-researcher | Items 16 and 38: no node-link network; a plain list of shared movies; the only graphic is the count bar | Regulars share five movies, so a network is mostly floating dots; with guests it is a hairball that needs pinch and hover on a phone | Override, stated twice. The episode filter is his answer to the density problem |
| ux-researcher | Item 38: no chart library, no canvas | Nothing on the page needed one | Override: three.js, named by the owner. The CISO sets the conditions for vendoring it |
| ux-researcher | Items 12, 39, 44: nothing that needs pinch, drag or hover | Imprecise on a phone; traps the page scroll | Override: drag and zoom are asked for. The seat constrains how the page still scrolls and what real buttons exist beside it |
| ux-researcher | Item 6: hits only inside an expandable row | Keeps the first phone screen short | Override: the movies are what he came to see |

Unchanged: no images, no new data fields, CSP, sinks, the content designer's glossary, the six-option box-office setting, the search field.
