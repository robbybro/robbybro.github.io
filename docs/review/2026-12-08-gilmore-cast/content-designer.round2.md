---
seat: content-designer
agent: content-designer
round: 2
date: 2026-12-08
---

# Round two, content designer

## NOT TRUE

- 5 (remedy only). The label does stay "Include guests" (app.js:394 sets only aria-pressed; index.html:67). Flipping it to "Hide guests" is wrong: principle 19 (Apple HIG, 2025) says a setting's label describes the on state, and a label that changes while aria-pressed changes announces the state twice. Keep "Include guests". Fill versus outline is a visual matter (OFF-QUESTION).
- 8 (second half only). "Exact duplicate characters are shown twice" does not occur. fetch.py:264-270 collects roles in a Counter, so each character appears once per person. In data/cast.js, 0 of 734 people have a repeated character. The comma ambiguity itself holds (app.js:256, capture "Mr. Fink, Town Elder, Alfred Dennis, 2 episodes, Billed 69th").
- 12. "No movies earned $100 million or more worldwide." (app.js:383) has a subject, "No movies". The real defect is that it does not say whose movies. It sits under the regulars heading with no noun. Suggested: "No regular has a movie that earned $100 million or more worldwide."
- 15. Its premise and remedy fail. The page does not state or imply that anyone is deceased. "(archive sound) (uncredited)" is the source's own character string (README.md:35 filters only "archive footage" credits). The title repeats the character, which is a P3 cosmetic issue. Dropping the parenthetical strings edits the data.

## OFF-QUESTION

- 1: placement of the search field is layout (UX researcher).
- 2: fetch.py and app.js failure handling is engineering. Note fetch.py:259-267 drops a person with a bad field rather than writing an empty file.
- 4: the count of unrenderable records is data and engineering.
- 6: ranking and tie-break logic is product and UX. The content part, a generic character leading the row, is separate and stays a P3 wording matter.
- 17: accordion behaviour is UX.
- 18: wrapping and line structure is layout (UX researcher).
- 19: history.replaceState behaviour is engineering.
- 20: file modification time as the `fetched` source (fetch.py:380) is engineering and DBA.

## 15 versus 16

16 holds. The data's character names are kept verbatim, including "(uncredited)" and "(archive sound)". Only exact duplicates collapse, and the data already has none. This is the same ruling as round one (content-designer.md item 16), so the page does not rewrite what the source says.

## HOLDS (in domain, no contest)

3 ("GilSebastian Bach", 390-default.text.txt:131; spans in app.js:323-324 have no separator), 7 (index.html:66 against app.js:391), 9 (app.js:287), 10 (app.js:421), 11 (index.html:56, 71, 88; the search also matches actor names, app.js:99-101), 13 (index.html:27 gives no next action), 14 (app.js:343 names the character only, not the action), 21 (index.html:80).
