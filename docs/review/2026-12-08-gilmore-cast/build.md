# Build record: gilmore-cast (2026-12-08)

Builder: `hatch-build-eng`. Not reviewed: a fresh `hatch-eng` and the owning seats do that on the deployed page.

| Item | Value |
|---|---|
| Commit | The one commit that adds this file: `git log -1 --format=%H -- docs/review/2026-12-08-gilmore-cast/build.md`. A commit cannot hold its own hash; the hash is in the hand-back. |
| Range | Parent `d77c040` → that commit |
| Live check | Runs after the auto-push, so its result is in the hand-back, not here |
| Subagents | None. Everything was built and verified by the builder. |
| Acceptance points | 106 rows: 89 Met, 17 Changed, 0 Not met (tables below) |

## Tests (final run, 2026-12-08, after the last code change)

| Suite | Command (from the repo root) | Result |
|---|---|---|
| Script | `python3 -m unittest discover -s artifacts/gilmore-cast/tests` | 37 ran, 37 passed |
| Page logic, against the real `data/cast.js` | `node --test artifacts/gilmore-cast/tests/logic.test.js` | 19 ran, 19 passed, 0 skipped |
| Page in a browser | `PLAYWRIGHT_PATH=<folder holding the playwright module> node --test artifacts/gilmore-cast/tests/page.test.js` | 24 ran, 24 passed, 0 skipped |

Browser: Playwright 1.61.1 driving its Chromium headless shell (build 1228), an install already on this machine; nothing was installed. The browser cannot start inside the command sandbox (macOS refuses its Mach port), so the browser runs were made with the sandbox off. Each request is answered from the artifact folder by request interception; every other host is refused; no port is opened.

Do the tests fail when the code breaks? Seven deliberate breaks, each reverted after:

| Break | Suite | Result |
|---|---|---|
| Billing shown as `order` instead of `order + 1` | logic | 2 failed |
| Unknown box office allowed into a person's credits | logic | 2 failed |
| Revenue 0 written as 0 instead of `null` | script | 1 failed |
| "Self" / "archive footage" rule removed | script | 2 failed |
| Key added to curl's command line | script | 1 failed |
| Bar length made a square root of the count | browser | 1 failed |
| Guests list raised from 25 to 30 rows | browser | 1 failed |

## The pull

| Fact | Value | Source |
|---|---|---|
| First run | 2 series files cached, 930 credit files cached, 1,873 movie details cached, 2,620 looked up, 0 failed, 0 not found | script output |
| Cast members credited | 933; 3 left out (adult flag); 930 kept | script output |
| Movie credits left out | 632 (as self, or archive footage); 6 (adult flag) | script output |
| Movies credited after those rules | 9,526; 5,033 under 20 votes and not looked up; 4,493 looked up and published | script output |
| Lead's figure for comparison | 4,597 of 10,219, measured before the self, archive and adult rules. 10,219 matches the raw count here. | `lead.resolutions.md` row 15 |
| Published | 734 cast members (44 regulars, 690 guests with a published movie), 4,493 movies, 2,206 of them with unknown box office | `data/cast.js` |
| File | 481,104 bytes, ASCII only, one record per line | `wc -c`, grep |
| "Self …" variants the lead's rule keeps (for example "Self - Narrator (voice)") | 89 credits; 0 of them in a movie at $25 million or more | one-off count against the raw cache |
| Warm-cache rerun | "0 to look up" three times, "API calls made: 0", SHA-256 before and after both `bd4673172717f2f6f67e148149a63b72b8590243f97059057ed0dbf35bf943ae` | rerun in the sandbox |

The numbers above describe `data/cast.js` at the time of that check. The file's content did not change afterwards.

## Acceptance points

Met = built and checked as written. Changed = built differently; the reason is in "Changed, and why".

### The request

| # | Point | Result | Evidence |
|---|---|---|---|
| R1 | Which cast members were in hit movies | Met | Regulars list; each row opens to its hits (browser test "a row opens to its hits") |
| R2 | Which movies they share | Met | "Movies they share" list (browser test "movies they share") |
| R3 | Who has the most hits | Met | Sorted by hits, then biggest movie (logic test "at every setting") |
| R4 | McCarthy 14, Gunn 9, Graham 3, Bledel 1 at $100 million | Met | Logic test "the 2026-12-08 pull: the numbers the request expects"; browser test "the values a reviewer checks" |
| R5 | Warm-cache run: zero requests, identical file | Met | "The pull", last row |
| R6 | One commit, explicit paths, no push | Met | See "Deploy" |
| R7 | No scheduled job, calendar event or Keep note | Met | None created |

### Lead resolutions

| # | Point | Result | Evidence |
|---|---|---|---|
| L1 | Three sections, no table | Met | `index.html`; rows are stacked blocks |
| L2 | Headings, sublines, jump-line texts | Met | Browser test "section links land on their sections" compares the three link texts with the three H2 texts |
| L3 | Radio group, label, six options, default, 3 × 2 at 390 px, status line under | Met | Browser tests "the control" and "targets" (three across, 8 px gaps) |
| L4 | Money spelled out; "hits"; "$100 million or more" | Met | Logic test "money is spelled out" runs every movie in the file through the formatter |
| L5 | "Billed {ordinal}" = order + 1; "Billing unknown"; one footnote | Met | Logic test "billing is the 0-based order plus one"; footnote once, under the regulars list |
| L6 | "{N} cast members" | Met | Browser test: the number equals the lines under it |
| L7 | 25 guest rows, "Show all {N} guests" / "Show fewer guests" | Met | Browser test "guests: 25 rows" |
| L8 | "Under $100 million: …", up to 2, on Rory's closed row | Met | Browser test reads the exact string on the closed row; logic test checks every setting |
| L9 | One closed disclosure listing every unknown-box-office movie | Met | Browser test "unknown box office": 2,206 blocks, each "Unknown"; built on first open |
| L10 | Search field | Changed | Built as U 25; its place and the line under it are the builder's (item 3 below) |
| L11 | Cast lines in the content format, character is the link, regulars only by default, "Include guests", 10 then "Show all {N} movies" | Changed | Format and behavior Met; the link is a button (item 2 below) |
| L-data | Regular rule, `cast` only, self and archive rule, revenue 0 = Unknown, nothing hardcoded, no lookalike | Met | Script tests `SelfRule`, `Credits`, `Movies`; the page holds no count or date of its own |
| L12 | No images but the logo | Met | Browser test: `document.images.length` is 1 |
| L13 | Footer lines (a) to (e), in order | Met | Browser test "footer" compares all five strings |
| L14 | One external link | Met | Browser test: one `a[href^="http"]`, `rel="noopener noreferrer"` |
| L15 | 20-vote rule, stated in the footer | Met | Script test `PageAgreesWithTheScript.test_vote_rule` ties the sentence to `MIN_VOTES` |
| L16 | README names the Lead's calendar event | Met | `README.md` § The six-month limit |
| L17 | `artifacts/build.py`; index committed by path | Changed | Item 12 below |
| L18 | No inline styles; widths through the CSSOM | Met | Chromium allowed `el.style.width` under `style-src 'self'` with zero console messages; a `style` attribute set from markup was refused (browser test "the policy is enforced") |

### Security

| # | Point | Result | Evidence |
|---|---|---|---|
| S1.1 | Key from the Keychain only | Met | `grep -nE "environ\|getenv\|argv\|\.env\|api_key *=" model/fetch.py`: no lines |
| S1.2 | curl on stdin; no URL in argv; flags | Met | `grep -nE "urlopen\|requests\|http.client"`: no lines. Three `subprocess.run` calls: `security`, `curl` (key only in `input=`), `git rev-parse`. Script test `Calls.test_key_goes_to_curl_on_stdin…` |
| S1.3 | Key never printed | Met | First attempt at "network off" was not off: the sandbox still allowed the TMDB host, so 2 real calls (`/movie/603`, `/movie/604`) reached TMDB and succeeded; their results went to a temp folder that was deleted, and nothing was printed but the two counts (corrected in the fix pass, F21). The check was then rerun against a dead proxy, which stands in for the network being off but is not the same thing (curl never reaches a network): real key, 23 calls, "failed /movie/601: HTTP 0, curl exit 7", "stopped after 20 consecutive failed calls", exit 1; key occurrences in the output 0, `api_key` or `?` occurrences 0. Wrong service name: "key not found in Keychain \`tmdb-api-wrong-name\`", exit 2 |
| S1.4 | Short key: exit 2 before any call | Met | Script test `Key` |
| S1.5 | Raw dumps outside the repo, 0700; refusal | Met | `~/.cache/gilmore-cast/raw/` is `drwx------`; script test `RawCacheLocation` |
| S1.6 | `.gitignore` backstop | Met | `check-ignore -v` printed `.gitignore:3:raw/` for `raw/p1.json` and `.gitignore:9:all.json` for `all.json` |
| S1.7 | Only `data/cast.js` written in the repo | Met | `git status --porcelain` after a run listed the 11 intended files and nothing else under the artifact |
| S1.8 | Explicit-path commit | Met | See "Deploy" |
| S1.9 | No key in git history | Met | Count 0 before the commit (length guard passed); rerun after the commit is in the hand-back |
| S1.10 | No key in the artifact | Changed | Key grep: 11 files scanned, sum 0. The auth-word grep cannot return nothing (item 9 below) |
| S1.11 | 4 workers, 8 retries, stop at 20, cache reuse, `--refresh` | Met | Script tests `Calls.test_rate_limit…`, `Cache.test_twenty_failures…`, `Cache.test_refresh…` |
| S1.12 | Rotation note | Met | `README.md` § Key and raw data |
| S2.1 | Non-commercial | Met | No ads, tracking or purchase links in any file |
| S2.2 | Allowlisted fields, built field by field | Changed | Met, and narrower: vote count is not published (item 7 below). Logic test "the published file holds only the allowed fields" checks every record |
| S2.3 | Notice text and small logo | Met | Footer strings verbatim; logo 108 × 14 px |
| S2.4 | Approved logo, local, unaltered, URL and date in README | Met | "Alt short (blue)" from TMDB's logo page, fetched 2026-12-08; the file's SHA-256 equals the hash in its own file name |
| S2.5 | No data-derived URL | Met | No `href`, `src` or `location` is set from data anywhere in `app.js`. The page's own address gets `#p<id>` through `replaceState` (item 2 below) |
| S2.6 | `fetched` in the data; reminder named | Changed | `fetched` is the date of the oldest raw file used (item 10 below) |
| S2.7 | Data age shown; 180-day cutoff | Changed | Cutoff Met (browser test "data older than 180 days is not shown"). The date shows in the lead's footer lines (a) and (d), not as the words "Data fetched <date>" |
| S2.8 | Takedown path | Met | `README.md` § Corrections and takedown |
| S2.9 | No generated text about people | Met | Every string is in `index.html` or the literal list in `app.js` |
| S3.1–3.2 | No image fields, no outside image | Met | `grep -rnE "profile_path\|poster_path\|image\.tmdb\|/t/p/" artifacts/gilmore-cast`: no lines |
| S4.1 | Strings normalised; ints validated; drops counted | Met | Script tests `Strings`, `Numbers`, `People`, `Credits`, `Movies` |
| S4.2 | Escaped JSON, `<script src>` | Changed | `grep -c "</script" data/cast.js`: 0; the `vm` load printed "734 people 4493 movies"; 0 non-ASCII lines; 0 lines with `<`, `>` or `&`. Written one record per line (item 8 below) |
| S4.3 | DOM sinks | Met | The sink grep on `app.js` and `index.html`: no lines. Browser test "markup in the data is shown as text, never run" |
| S4.4 | Data never a selector, id, class or pattern | Met | Rows are found through a `Map` keyed by integer id; classes are literals; the search uses `includes`. Browser test types `.*` into the search |
| S4.5–4.7 | Integer file names; id is identity; untrusted responses | Met | File names from `%d`; people keyed by id only; script test `Calls.test_failures_report_status_and_exit_code_only` (5 MB ceiling, non-JSON, `success:false`) |
| S5.1 | robots, referrer, no preview tags | Met | Browser test "the head carries…" |
| S5.2 | Meta CSP, zero violations | Met | Browser test "loads clean…": requests were `index.html`, `app.js`, `data/cast.js`, `style.css`, `tmdb-logo.svg` and nothing else, console empty, at 390 and 1280 px, light and dark. A `fetch` to the API host from the page was refused |
| S5.3 | No third-party resource | Met | `grep -nE "https?://" index.html app.js`: one line, the footer link |
| S5.4–5.5 | Allowed person fields; no appearance matching | Met | Fields: id, name, episodes, characters |
| S5.6 | Counts, not judgements | Changed | Unknown shows "Unknown". The billing note is the content designer's sentence (lead row 5), which does not say "uncredited and cameo roles distort it" |
| S5.7 | Adult records dropped and counted | Met | 3 people, 6 credits, 0 movies |
| S5.8 | No contact details | Met | None on the page |
| S6 | Forbidden list | Met | Each line is covered by a row above |

### UX

| # | Point | Result | Evidence |
|---|---|---|---|
| U3 | Anchors; jump line 44 px | Met | `#most-hits`, `#connected`, `#guests`; browser tests "section links" and "targets" |
| U4 | First screen at 390 px | Changed | Title, control, status sentence and five rows all end above 844 px (browser test "first screen"; the fifth row ended at 787 px in a capture). The screen also holds the jump line, the H2, its subline and the column head (item 18 below) |
| U5 | Count and setting change together | Met | Browser test "the control" |
| U6 | Row shape; native disclosure; zero rows not clickable | Met | `<details>`; the whole summary is the target; zero-hit regulars have no arrow |
| U7 | Sort; episodes only inside the opened row | Met | Logic test; regulars show episodes in the panel, guests on the row (U 24) |
| U8 | All regulars shown; zero-hit regulars grouped | Met | Browser test "regulars with no hits are one group": rows + names = the total |
| U10 | Unknown never a hit, never $0 | Met | Logic and browser tests |
| U12 | Control form | Met | Radios cover their labels; selected = fill + bold; 48 px; arrow keys |
| U13 | `?bar=` | Met | Browser test "the control"; reload keeps it |
| U14–15 | Setting restated; no moving transition | Met | Column heads "Hits at $100 million or more"; lists are rebuilt at once; the only transition is the 120 ms arrow turn, off under reduced motion |
| U16 | A list, not a graph | Met | |
| U17 | Regulars only by default; "Include guests" with `aria-pressed`; state in the URL | Met | `?guests=1` |
| U18 | Sort; count shown; 10 then all | Changed | Sort and limit Met. The count line sits under the title, above the cast lines (item 19 below) |
| U19 | Excluded movies omitted | Met | Logic test "shared movies" |
| U20 | No empty box | Changed | Sentence plus the next-lower button; wording is item 4 below |
| U21 | Character leads to the person's row, opened and highlighted; keyboard; `#hash` | Changed | Item 2 below |
| U22–23 | Guests apart; 25 rows in the DOM | Met | Browser test "guests: 25 rows" |
| U24 | Episodes on guest rows; several characters | Changed | Episodes Met. Characters are item 1 below |
| U25 | Search | Changed | Item 3 below |
| U27–28 | No photos | Met | |
| U29 | Type sizes; 200% text | Met | Smallest text 14 px (browser test "targets"); no sideways scroll at 200% (browser test) |
| U30 | Targets | Met | Options and buttons 48 px; links and cast lines 44 px |
| U31 | No sideways scroll at 390 px; 720 px cap; same order | Met | Browser tests "no sideways scroll…" (also at 320 px) and "desktop" |
| U33 | Right-aligned tabular numbers | Met | `.count`, `.amount` |
| U34 | One accent; contrast | Met | Logic test "text is 4.5:1 and the bar, borders and focus ring are 3:1, light and dark" |
| U35–36 | Focus ring; names and roles | Met | Browser test "keyboard": 60 Tab presses, a ring on every stop |
| U37 | Safe areas | Met | `viewport-fit=cover`, `env(safe-area-inset-*)` |
| U38–46 | Things that must not be there | Met | One graphic; no `title` attribute; no prose; no modal; movies only |
| U47 | iOS behaviors | Met | 16 px input; no `100vh`. Not run on iOS (see "Not verified") |
| U48 | `replaceState` only | Met | Browser test: `history.length` unchanged after two changes |
| U49 | Keyboard; one new-tab link | Met | Browser tests "keyboard" and "footer" |

### Content

| # | Point | Result | Evidence |
|---|---|---|---|
| C0 | Glossary; forbidden words | Met | A scan of every text node, `aria-label`, `alt` and every worded literal in `app.js` found "TMDB" in the three required notice lines and nothing else from the list. No `title` attributes |
| C1 | Title = H1; description | Met | Browser test "the head carries…" |
| C4 | Formats; one `plural` helper | Changed | Met, with two additions: item 16 below |
| C5 | Ordinals | Met | Logic test "ordinals, with the teens" |
| C6–8 | Character first, actor second; several characters comma-separated; "Title, $X million" | Met | |
| C9 | Empty states; focus on the status line | Changed | Met for wording and focus; one sentence and one button stand for the whole no-hits group (item 5 below) |
| C10 | Load error; no-script | Met | Browser test "when the data file is missing or broken" |
| C11–12 | Footer; no private systems; sentence case | Met | |
| C14 | Spot values | Met | Endgame "$2.9 billion"; Agena "$1.1 billion", "Billed 34th"; Gunn in Endgame "Billed 40th"; McCarthy 14 hits and 14 lines; Hamm in Bridesmaids is `order` 47 in the data and shows "Billed 48th" |

### The one graphic

| # | Point | Result | Evidence |
|---|---|---|---|
| D1 | Thin mark, rounded data end, square at the baseline | Met | 8 px; `border-radius: 0 4px 4px 0` |
| D2 | Zero baseline, one scale | Met | Browser test: every bar's width = hits × one constant, every bar starts at the zero line |
| D3 | Text never in the series color | Met | Bar `#257de0` / `#338ced`; all text in ink, muted or accent roles |
| D4 | Dark values selected | Met | The palette's dark step for the bar; separate dark roles for the rest |
| D5 | No legend | Met | |

The dataviz reference files were readable (`marks-and-anatomy.md`, `palette.md`).

## Changed, and why

Conflicts not in `lead.resolutions.md` were settled by its own domain rule (content owns strings, UX owns structure, CISO owns untrusted input) and are listed here for the seats to confirm or reverse.

| # | What | Constraint | What was built | Why |
|---|---|---|---|---|
| 1 | Several characters | U 24 ("and 2 more") against C 6 (comma-separated, never shortened) | All characters, comma-separated, most episodes first | Strings are the content designer's. Visible cost: Edward Herrmann's row reads "Richard Gilmore, Richard Gilmore (archive sound) (uncredited)", which is TMDB's second role string as given |
| 2 | The character link | U 21 (an anchor, `#hash` deep links) against S 2.5, 4.3, 4.4 (no data-derived URL, no `href` from data, no data as an element id) | A `<button>` styled as a link. It opens, scrolls to, focuses and briefly highlights the person's row, and writes `#p<TMDB id>` to the address with `replaceState`. Loading an address with `#p<id>` does the same. Rows are found through a `Map`, never an id | The CISO's text is literal about hrefs and ids. Role is "button", not "link". The `#p<id>` in the page's own address is derived from an integer id: the CISO may want to rule on it |
| 3 | Search | U 25 gives no position; U 4 allows nothing else on the first screen | The field sits at the top of Guests and filters all three lists. A line under it says where the matches are: "Regulars 1 · Movies they share 3 · Guests 0" | Without that line, a match in the regulars list above the field goes unseen. The line is the builder's, made from the section names |
| 4 | Empty shared list, regulars only | C 9's sentence says "cast members" | "No movie has two or more regulars at $1 billion or more worldwide." when guests are not included; the content designer's sentence when they are | At $1 billion no two regulars share a movie, but four movies have two or more cast members once guests count. The verbatim sentence would be false |
| 5 | No-hits state | C 9 (inside each person's row) against U 8 (one group) | One sentence, one "0 hits", one next-lower button for the group, then the names | Structure is the UX researcher's |
| 6 | Rank number, column headers | C 6 to C 8 | Not built | Lead row 1: the tables are not built |
| 7 | Vote count | S 2.2 allows it | Not published | The page renders no vote count; S 2.2 says publish only what the page renders |
| 8 | `cast.js` layout | S 4.2: one `json.dumps` of the object | Each record goes through `json.dumps(…, ensure_ascii=True, separators=(",", ":"))` plus the `<`, `>`, `&` escapes, joined one per line | A refresh then diffs by record. The result is the same JSON |
| 9 | S 1.10's second grep | "returns nothing" | Returns one line: the movie title "The Pallbearer" (1996) contains "bearer" | Cannot be met as written without dropping a movie. No token is involved. `api_key` appears in `model/fetch.py` only |
| 10 | `fetched` | S 2.6: "the ISO date of the pull" | The local date of the oldest raw file the output was built from | A warm rerun must write an identical file, and the six-month clock should run from the oldest data. `--refresh` resets it |
| 11 | HTTP 404 from TMDB | S 4.7: never written | The response is not written. The API path is added to `gone.json` in the raw cache so a warm run does not ask again; `--refresh` asks again | Otherwise a deleted movie would cost one call on every run. None occurred in this pull |
| 12 | The index | "run build.py, then commit", one commit | `build.py` takes each card's date from git, so run before the first commit it gives the new card no date and sorts it last. The index was generated in a throwaway clone that held the new files in a local commit, copied in, and the clone deleted. After the real commit `build.py` is rerun in the repo to confirm no difference (result in the hand-back) | One commit, and a card with its date |
| 13 | Other cards in the index | | The regenerated index also moves the "updated" dates and order of Seahawks × Packers, Coffee Dial-In, Willamette Valley Scenic Bikeway and Cross-Washington Trail | Their folders had commits since the index was last regenerated. That is `build.py`'s output, not an edit |
| 14 | Extra files | "Files to produce" | Also `tests/test_fetch.py`, `tests/logic.test.js`, `tests/page.test.js`, `tmdb-logo.svg` | The tests are the builder's duty; the logo is S 2.4 |
| 15 | The named movie | "Nothing hardcoded" | `NAMED_MOVIE_ID = 9779` in `app.js` | Lead row 8 needs the page to know which movie the request named. No count or amount is hardcoded |
| 16 | Money edge cases | C 4 | A known box office under $500,000 reads "under $1 million" (289 movies). A rounded amount never reaches a setting the movie did not reach: $199.6 million reads "$199 million", not "$200 million" | "$0 million" is forbidden, and a movie shown as "$200 million" but not counted at $200 million would contradict the page. 16 movies in this pull sit within $500,000 under a setting |
| 17 | Bar scale | U 6: one scale for every row | One scale across regulars and guests | So a guest's bar compares with a regular's |
| 18 | First screen | U 4: "nothing else" | Also the jump line (U 3), the H2 and subline (lead row 2) and the column head (U 14) | U 4 cannot hold literally next to U 3 and lead row 2 |
| 19 | Count position | U 18: "at the line's start" | "11 cast members" on its own line under the title | C 7: count first, then every name |
| 20 | Zero-hit order | U 7: never alphabetical | By biggest movie under the setting; the actor's name settles exact ties only | A fixed order needs a last tie-break |

Strings the builder composed (no seat supplied them): "Hits at {setting} or more"; "Show fewer movies"; "No movie has two or more regulars at {setting} or more worldwide."; "under $1 million"; "Regulars {n} · Movies they share {n} · Guests {n}"; the `aria-label` "Sections" on the jump line; the guest row's second line "{Actor}, {N} episodes"; the hit line "{Title}, {Year}" with the amount and "Billed {ordinal}".

## Deploy

| Step | Result |
|---|---|
| Index | Item 12 above |
| Commit | One, on `main`, each path named: 11 artifact files, `artifacts/index.html`, 6 review files (4 constraint files, `build-plan.md`, `build.md`). `artifacts/coffee-dialin/__pycache__/` untouched |
| Push | Not pushed by the builder |

## Not verified

| What | Status |
|---|---|
| iOS Safari | Not run. Reasoned: native `<details>`, 16 px input, no `100vh`, the row grid sits inside the `<summary>` |
| Android Chrome on a phone | Not run. The browser tests use desktop Chromium at 390 × 844 with touch on |
| Firefox, desktop Safari | Not run |
| Screen readers | Not run |
| The fifth row's position on a shorter phone screen | Measured only at 390 × 844 (787 px). On a 664 px tall viewport it is below the fold |
| TMDB's logo rules | Read through a fetched summary of the logo page on 2026-12-08: it lists the five files and states no size or recoloring rule. The page's HTML was not read directly |
| TMDB data | Box office and cast lists are as TMDB gives them; nothing was cross-checked |
| The calendar event | The Lead's; not created or checked here |
| The live page | After the push; in the hand-back |

## Outside the constraints, not in the diff

| Idea | Why it was left out |
|---|---|
| Leave out TV role strings such as "(archive sound) (uncredited)" | A data rule the lead did not set |
| Put the search above the lists | The UX researcher's call |
| Give `build.py` a date for a not-yet-committed artifact | A change to a shared script |

## Fix pass (2026-12-08, after two review rounds: 0 P1, 19 P2)

Source: `fix-list.md` rows F1 to F21. Nothing under "Not fixing" was touched. Not reviewed.

| Item | Value |
|---|---|
| Commit | The one commit that adds this section (hash in the hand-back); parent `c62a721` |
| API calls | 0. `data/cast.js` was rebuilt from the warm raw cache |
| `artifacts/index.html` | Unchanged: `build.py` run in a throwaway clone holding the new files gave a byte-identical index, so it is not in the commit |
| Files | `.gitignore`, `README.md`, `app.js`, `data/cast.js`, `index.html`, `model/fetch.py`, `style.css`, the 3 test files, this file. The seats' review files, `fix-list.md` and `captures/` are the Lead's and are not in this commit |

### Before and after

| Measure | Before (`c62a721`) | After | Row |
|---|---|---|---|
| Movies published | 4,493 | 3,814 (679 fewer) | F4 |
| Cast members published | 734 | 694 (40 fewer) | F4 |
| `data/cast.js` | 481,104 bytes | 414,230 bytes | F4, F14 |
| Edward Herrmann, episodes | 154 | 153 | F14 |
| Edward Herrmann, characters | "Richard Gilmore", "Richard Gilmore (archive sound) (uncredited)" | "Richard Gilmore" | F14 |
| Regulars | 44 | 44 | |
| Unknown-box-office movies | 2,206 | 2,206 | |
| Hits at $100 million: Melissa McCarthy, Sean Gunn, Lauren Graham, Alexis Bledel | 14, 9, 3, 1 | 14, 9, 3, 1 | |
| Top five rows on a 390 x 844 screen | fifth row ended at 787 px | fourth row ends at 819 px; the fifth ends at 897 px, below the fold | F1 |

### Tests (final run, after the last code change)

| Suite | Result | Was |
|---|---|---|
| Script: `python3 -m unittest discover -s artifacts/gilmore-cast/tests` | 61 ran, 61 passed | 37 |
| Page logic: `node --test artifacts/gilmore-cast/tests/logic.test.js` | 20 ran, 20 passed, 0 skipped | 19 |
| Browser, sandbox off: `PLAYWRIGHT_PATH=<folder holding the playwright module> node --test artifacts/gilmore-cast/tests/page.test.js` | 25 ran, 25 passed, 0 skipped | 24 |

Browser: Playwright 1.61.1 from the folder the Lead named, with its Chromium. Measured on the final files at 390 x 844 light, 390 x 844 dark with `?bar=25&guests=1`, 1280 x 900 light and dark: console empty in all four, no sideways scroll in any.

Do the new tests fail when a fix is undone? Each change was reverted after its check.

| Fix undone | Suite | Result |
|---|---|---|
| Page accepts empty lists (F2) | logic | 1 failed |
| Floor check never refuses (F2) | script | 3 failed |
| Pruning removed from the run (F4) | script | 1 failed |
| Old data file, before pruning (F4) | logic | 1 failed: "never shown: 679 movies, 800 movies with an unshown cast pair, 40 cast members" |
| Archive roles kept (F14) | script | 2 failed |
| Pull date not read from the record (F16) | script | 4 failed |
| Address written on every render (F15) | browser | 1 failed |
| No text between character and actor in the no-hits list (F3) | browser | 1 failed |

### Row by row

| # | Result | What was done, and the evidence |
|---|---|---|
| F1 | Done | Search is the first thing under the jump line, above the control. Label "Find a character or actor in all three lists". The status line is hidden until the field has text, then reads for example "Matches: 1 regular, 4 shared movies, 1 guest."; each part is a link (`#most-hits`, `#connected`, `#guests`, static in `index.html`) with a 44 px tap height. Following a link keeps the search. Browser test "search sits above the control…". Cost, as the UX researcher said: one row of the first screen (table above) |
| F2 | Done | `shortfalls()` in `fetch.py`: fewer than 40 regulars, 500 cast members or 1,000 movies in the output, or more than 5% of the series cast records dropped for a bad field, and the run prints "refusing to write data/cast.js: …" with every shortfall named, exits 1 and leaves the file as it was. The 5% is (bad field + no usable id) over (kept + adult flag + those). `app.js`: no valid cast member or no valid movie gives the load-error state. Tests: one per floor (`Floors`, 6 tests), the renamed-field cache end to end (`WholeRun`, 3 tests), logic test with 13 bad shapes, browser test with an emptied `people`, an emptied `movies` and a renamed key |
| F3 | Done | A text node ", " between the two names; the CSS gap is gone. Browser test compares each line's text with character + ", " + actor |
| F4 | Done | `prune_unreachable()` mirrors the page: unknown box office stays (the list at the foot), $25 million or more stays (a hit for everyone in it), a smaller movie stays only for a cast member who shows it as one of the two just under a setting (or as the named movie beside a regular with no hits). Result 679 movies and 40 people fewer, the seats' numbers exactly. Test: logic "every published movie, cast member and cast pair can be shown at some setting" runs the page's own functions at all six settings |
| F5 | Done | Label never changes. On: 2 px outline, bold, a CSS-drawn check mark before the label, no fill; `aria-pressed` carries the state. Browser test reads the computed background (transparent both ways), weight and the mark |
| F6 | Done | Guest rows: actor first, then "Peyton Sanders, 1 episode". Regulars unchanged. Cast lines in shared movies and in the unknown-box-office list follow the same rule per person |
| F7 | Done | "Movies with two or more regulars, at $100 million or more worldwide." / "…regulars or guests…", computed. Browser test checks both |
| F8 | Changed | Shared movies: done as written (name on line one as the button, muted line two "Lauren Graham · 157 episodes · Billed 3rd"; several characters stay comma-separated: "Mr. Fink, Town Elder · 2 episodes · Billed 69th"). The unknown-box-office list was not named in the row: it keeps one line per person, with the same " · " separators, because it holds 2,708 cast lines |
| F9 | Done | "Biggest hit: Avengers: Endgame, $2.9 billion" |
| F10 | Done | "No cast member matches. Try a first name." in all three places |
| F11 | Done | "No regular has a movie that earned $100 million or more worldwide." "0 hits" and the next-lower button stay |
| F12 | Done | Verbatim. Browser test also moves the clock on the real file: shown on day 180, hidden on day 181 |
| F13 | Done | `aria-label` "Lorelai Gilmore, go to their hits", "Jon Hamm, go to their hits" (set with `setAttribute`, a fixed name and a non-URL value) |
| F14 | Done | A series role whose character contains "archive" (any case) is dropped; that series then counts the episodes of the roles that are left, never more than its total. One role dropped in the whole pull. Edward Herrmann: 154 to 153 episodes, one character. "(uncredited)" and every other string untouched. Someone with only archive roles would not be a cast member (none in this pull) |
| F15 | Done | `writeUrl` returns when the address is already right and wraps `replaceState` in try/catch. Browser test: 0 calls while typing 12 characters and opening a row, 1 for a real change; with a `replaceState` that always throws, the setting still changes and a person link still opens and focuses the row, console empty |
| F16 | Changed | `pulled.json` in the raw cache maps each raw file to its pull date; `fetched` is the oldest of the files used and file times are never read (`grep -nE "getmtime\|st_mtime\|utime" model/fetch.py`: no lines). It is written once per lookup phase (up to three in a run: series, credits, details), in a `finally`, not once per run. A used file with no date stops the run ("no pull date on record for N raw files…") instead of guessing. The 5,435 files already in the cache were given 2026-12-08 by a one-off command, not by code. Tests: a copy with every file time set to 2100 still gives the recorded date; a missing date exits 1; a file pulled today is dated today while the oldest date still wins; `--refresh` moves the date. `pulled.json` is in the `.gitignore` backstop |
| F17 | Done | "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million." Same form everywhere |
| F18 | Done | Votes and episodes sentences are two lines (the footer has six text lines now). Jump line `aria-label` "Jump to a section". "Guests (338 with hits) · Fewer than 10 episodes", the same number as "Show all 338 guests" |
| F19 | Done | Last element of the data area, after Guests and directly above the source lines. Browser test checks the position |
| F20 | Done | Every page test runs with `Date.now` set to the pull date plus one day. `autocomplete="off"` on the six radios |
| F21 | Done | README: a pull needs the network and the Keychain; a full `--refresh` is about 5,500 calls; the 2027-05-07 row also names `~/.cache/gilmore-cast/raw/` and `~/git/ideas/gilmore-cast/research-data/*.out.txt`; the refusal cases and the new data rules. This file: row S1.3 now states the 2 real calls |

### Side effects and one thing outside the list

| What | Detail |
|---|---|
| Order of the no-hits regulars | Ties were settled by each person's biggest movie, including ones under $25 million. Those are no longer published for a regular with no hits, so within that group the order now falls to the biggest published movie, then the actor's name |
| Security 1.10's second grep | Now returns nothing: "The Pallbearer" (the title that matched "bearer") was one of the 679 |
| `fetch.py` now knows three page rules | The six settings, the two lines under a setting, and the named movie's id. `tests/test_fetch.py` fails if `index.html` or `app.js` disagree |
| Invisible characters in source files (not in the fix list) | Where the first build meant to write escapes such as the zero-width and direction-control characters in `fetch.py`'s cleaning pattern, the files held the characters themselves: the editing tool had converted them. Behavior was right and tests passed, but a source file with invisible direction characters is a hazard. All five code and test files are plain ASCII now, with escapes, and a script test fails if any of them or `data/cast.js` stops being ASCII |
| Not changed | The empty shared-list sentence (content finding 12) and "Turn on JavaScript to see the cast tables." are in neither list of `fix-list.md` |

### Not verified in the fix pass

| What | Status |
|---|---|
| iOS Safari, Android Chrome on a phone, Firefox, desktop Safari | Not run; Chromium only |
| Screen readers (the new `aria-label`, the pressed state, the status line with links) | Not run |
| Safari's limit on address changes | Not reproduced in Safari; the test uses a `replaceState` that always throws |
| The live page after this commit | After the push; in the hand-back |
