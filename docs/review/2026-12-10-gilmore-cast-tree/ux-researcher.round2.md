---
seat: ux-researcher
agent: hatch-ux-researcher
round: 2
date: 2026-12-10
recorded_by: lead (the seat returned its text; condensed to verdicts and evidence, wording kept)
---

Captures usable: written 6:39pm, after e06ad9a (6:36pm). Source read with `git show e06ad9a`. Verified from desktop-Chrome captures at phone width; iOS Safari and Android pinch and tap behaviour reasoned only, unverified on hardware.

| # | Verdict | Evidence |
|---|---|---|
| 1 | HOLDS | `logic.js` `drawingSet`: sharedness counted over every in-scope cast member, cap applied after. |
| 2 | HOLDS | `07-sookie-selected-390.png`: stage ends about y=740, details start about y=1345; `select(next, false)` neither scrolls nor focuses. |
| 3 | HOLDS | `style.css:121` `touch-action: auto`; `stage.js:501` disables the controls for touch with the switch off; `index.html:6` allows page zoom; `app.js:606` says "Pinch to zoom" regardless. Reasoned for iOS and Android. |
| 4 | HOLDS | `total` is candidates with a hit, `leftOut` is `inScope - withHits`; `09-eps-1-390.png`. The two groups are disjoint and the text never says so. |
| 5 | HOLDS | `01-reset-390-a.png`: 2 movie titles ("Spy", "The Kid"), movies are small dots. |
| 6 | HOLDS | `index.html:161` "Guests with no hits are not listed"; `app.js:723`; the link goes to `#lists`. |
| 7 | OFF-QUESTION | Performance; cross-seat: eng. |
| 8 | OFF-QUESTION | Placer geometry and test coverage; cross-seat: eng. The 4.6 px and 5.5 px figures not confirmed. |
| 9 | OFF-QUESTION | Test coverage; cross-seat: eng. |
| 10 | NOT TRUE | `07-sookie-selected-390.png`, `12-context-lost-390.png`: the key caption sits about y=1040 against a stage bottom about y=740, so about 300 px below the stage, not 800. The "$100 million" circle is about 4 px; that half holds. |
| 11 | HOLDS | `07-sookie-selected-1280.png`: the two Avengers titles beside two touching circles; "Guardians of the Galaxy" and "Bridesmaids" over other circles. |
| 12 | HOLDS | `12-context-lost-390.png`: buttons look normal under the stopped note; only `aria-disabled`, and `act()` silently returns when `stageLost`. |
| 13 | HOLDS | `pickBody` takes the nearest body within `max(PICK_REACH, r)`; nothing previews the pick. |
| 14 | HOLDS | `07-sookie-selected-1280.png` is a 688 px-wide single-column image with labels cut at both edges. A capture artifact: the evidence does not show the product is broken at 1280 px. |
| 15 | HOLDS | `app.js:544`, `app.js:610`. |
| 16 | HOLDS | `app.js:362`, `app.js:409`, `index.html:94`, `index.html:127`. |
| 17 | HOLDS | Summary repeats the key sentence; about 55 to 60 words with the status line. |
| 18 | HOLDS | `app.js:639`, `index.html:65`, `app.js:657`. |
| 19 | HOLDS | `app.js:454-456`. |
| 20 | HOLDS | `index.html:102`. |

NOT TRUE: 10 (the distance; the 4 px half holds). OFF-QUESTION: 7, 8, 9.
