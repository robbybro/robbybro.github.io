/* The page in a real browser (Chromium through Playwright), at phone and desktop width, light and dark.
 *
 *     PLAYWRIGHT_PATH=<folder holding the playwright module> node --test artifacts/gilmore-cast/tests/page.test.js
 *
 * Optional: SHOTS_DIR=<folder> saves the review captures there.
 * Nothing is served on a port: each request is answered from the artifact folder, and any other host is refused.
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

if (!process.env.PLAYWRIGHT_PATH) {
  throw new Error("Set PLAYWRIGHT_PATH to the folder that holds the playwright module.");
}
const { chromium } = require(process.env.PLAYWRIGHT_PATH);

const ROOT = path.dirname(__dirname);
const BASE = "http://gilmore.test/artifacts/gilmore-cast/";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const OWN_FILES = ["", "app.js", "data/cast.js", "style.css", "tmdb-logo.svg"];
const PHONE = { width: 390, height: 844 };
const DESK = { width: 1280, height: 900 };
const NO_MATCH = "No cast member matches. Try a first name.";
const DOT = String.fromCharCode(183);          // the middle dot between the parts of a line
const DAY = 86400000;

// The page hides itself 180 days after the pull. Every test runs with the page's clock set to the
// day after the pull, so this suite does not start failing on the day the data expires.
const PULLED = /"fetched":"(\d{4})-(\d{2})-(\d{2})"/.exec(fs.readFileSync(path.join(ROOT, "data", "cast.js"), "utf8"));
const PULL_TIME = Date.UTC(Number(PULLED[1]), Number(PULLED[2]) - 1, Number(PULLED[3]));

let browser;
test.before(async () => { browser = await chromium.launch(); });
test.after(async () => { await browser.close(); });

/* Opens the page. `replace` maps a file name to a function(body) -> body, or to null for a 404. */
async function open(t, { size = PHONE, dark = false, url = "", replace = {}, now = PULL_TIME + DAY, init = null } = {}) {
  const context = await browser.newContext({ viewport: size, colorScheme: dark ? "dark" : "light", hasTouch: size.width < 500 });
  t.after(() => context.close());
  await context.addInitScript((time) => { Date.now = () => time; }, now);
  if (init) { await context.addInitScript(init); }
  const page = await context.newPage();
  page.messages = [];
  page.requested = [];
  page.on("console", (m) => page.messages.push(m.type() + ": " + m.text()));
  page.on("pageerror", (e) => page.messages.push("pageerror: " + e.message));
  await page.route("**/*", (route) => {
    const target = new URL(route.request().url());
    if (target.origin + "/" !== new URL("/", BASE).href || !target.pathname.startsWith(new URL(BASE).pathname)) {
      page.requested.push(target.href);
      return route.abort();
    }
    const name = target.pathname.slice(new URL(BASE).pathname.length);
    page.requested.push(name);
    const file = path.join(ROOT, name || "index.html");
    if (replace[name] === null || !fs.existsSync(file)) { return route.fulfill({ status: 404, body: "" }); }
    let body = fs.readFileSync(file);
    if (replace[name]) { body = replace[name](body.toString("utf8")); }
    return route.fulfill({ status: 200, contentType: TYPES[path.extname(file)], body });
  });
  await page.goto(BASE + url);
  return page;
}

async function ready(t, options) {
  const page = await open(t, options);
  await page.waitForSelector("#app:not([hidden])");
  return page;
}

const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const text = (page, selector) => page.locator(selector).first().innerText();
const count = (page, selector) => page.locator(selector).count();
const firstPull = (page) => page.evaluate(() => window.GILMORE_CAST.fetched === "2026-12-08");
const digits = (words) => Number(words.replace(/[^\d]/g, ""));

async function shot(page, name) {
  if (process.env.SHOTS_DIR) { await page.screenshot({ path: path.join(process.env.SHOTS_DIR, name + ".png") }); }
}

test("loads clean at 390 and 1280 px, light and dark: own files only, nothing in the console, no sideways scroll", async (t) => {
  for (const size of [PHONE, DESK]) {
    for (const dark of [false, true]) {
      const page = await ready(t, { size, dark });
      const label = size.width + (dark ? " dark" : " light");
      await page.waitForFunction(() => document.querySelector(".source-logo").complete);
      assert.deepEqual(page.messages, [], label);
      assert.deepEqual([...new Set(page.requested)].sort(), OWN_FILES, label);
      assert.equal(await noSideScroll(page), true, label);
      assert.ok(await page.evaluate(() => document.querySelector(".source-logo").naturalWidth > 0), label + ": logo drew");
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      assert.equal(background, dark ? "rgb(25, 25, 25)" : "rgb(255, 255, 255)", label);
      await shot(page, size.width + (dark ? "-dark" : "-light") + "-default");
    }
  }
});

test("the head carries the title, description, robots, referrer and the content policy", async (t) => {
  const page = await ready(t);
  assert.equal(await page.title(), "Where the Gilmore Girls cast went");
  assert.equal(await text(page, "h1"), "Where the Gilmore Girls cast went");
  const meta = (name) => page.locator(`meta[name="${name}"]`).getAttribute("content");
  assert.equal(await meta("description"), "See which Gilmore Girls cast members appeared in hit movies, which movies put two of them together, and who has the most hits.");
  assert.equal(await meta("robots"), "noindex, nofollow");
  assert.equal(await meta("referrer"), "no-referrer");
  assert.equal(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content"),
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
  assert.equal(await count(page, "script:not([src]), style, img:not(.source-logo), link:not([rel=stylesheet])"), 0);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /<style|\sstyle=|\son[a-z]+=|javascript:/i);
  assert.equal(await count(page, 'a[href^="http"]'), 1);
  assert.equal(await page.locator('a[href^="http"]').getAttribute("rel"), "noopener noreferrer");
  assert.equal(await page.locator("nav.jump").getAttribute("aria-label"), "Jump to a section");
  assert.deepEqual(await page.locator('input[name="bar"]').evaluateAll((radios) => radios.map((r) => r.getAttribute("autocomplete"))),
    ["off", "off", "off", "off", "off", "off"]);
});

test("the policy is enforced: an inline style and a call out are both refused", async (t) => {
  const page = await ready(t);
  const result = await page.evaluate(async () => {
    const probe = document.createElement("p");
    probe.setAttribute("style", "width: 123px");
    document.body.appendChild(probe);
    let called = "allowed";
    try { await fetch("https://api.themoviedb.org/3/configuration"); } catch (e) { called = "refused"; }
    return { width: getComputedStyle(probe).width, called };
  });
  assert.notEqual(result.width, "123px");
  assert.equal(result.called, "refused");
  assert.deepEqual(page.requested.filter((r) => r.startsWith("http")), [], "the refused call never left the page");
});

test("first screen at 390 px: title, the search field, the control, the status sentence and the top four rows, in that order", async (t) => {
  const page = await ready(t);
  const boxes = await page.evaluate(() => {
    const box = (node) => { const r = node.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
    return [document.querySelector("h1"), document.querySelector(".jump"), document.getElementById("find"),
      document.querySelector(".options"), document.getElementById("status"),
      ...[...document.querySelectorAll("#regular-rows .row")].slice(0, 4)].map(box);
  });
  assert.equal(boxes.length, 9);
  boxes.forEach(([top, bottom], i) => {
    assert.ok(bottom <= PHONE.height, "item " + i + " ends at " + bottom);
    if (i > 0) { assert.ok(top >= boxes[i - 1][1] - 1, "item " + i + " follows item " + (i - 1)); }
  });
});

test("the control: six options, $100 million by default, state in the address, arrow keys, no history entries", async (t) => {
  const page = await ready(t);
  assert.deepEqual(await page.locator(".option label").allInnerTexts(),
    ["$25 million", "$50 million", "$100 million", "$200 million", "$500 million", "$1 billion"]);
  assert.equal(await text(page, "#setting-label"), "A hit earned at least");
  assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "100");
  assert.equal(await text(page, "#status"), "Showing movies that earned $100 million or more worldwide.");
  assert.equal(new URL(page.url()).search, "");
  const before = await page.evaluate(() => [history.length, document.querySelector("#regular-rows .count").textContent]);

  await page.locator("#bar-500").check();        // the radio itself covers its label, so a tap lands on a real input
  assert.equal(await text(page, "#status"), "Showing movies that earned $500 million or more worldwide.");
  assert.equal(new URL(page.url()).search, "?bar=500");
  assert.deepEqual(await page.locator(".column-head").allInnerTexts(), ["Hits at $500 million or more", "Hits at $500 million or more"]);
  assert.notEqual(await text(page, "#regular-rows .count"), before[1]);
  await shot(page, "390-light-500-million");

  await page.keyboard.press("ArrowRight");
  assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "1000");
  assert.equal(await text(page, "#status"), "Showing movies that earned $1 billion or more worldwide.");
  assert.equal(new URL(page.url()).search, "?bar=1000");
  assert.equal(await page.evaluate(() => history.length), before[0], "replaceState only");

  await page.reload();
  await page.waitForSelector("#app:not([hidden])");
  assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "1000");
  assert.deepEqual(page.messages, []);
});

test("an address with a value that is not an option falls back to $100 million", async (t) => {
  for (const url of ["?bar=137", "?bar=abc", "?bar=", "?bar=-100", "?bar=1e3x"]) {
    const page = await ready(t, { url });
    assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "100", url);
  }
});

test("targets: options and buttons 48 px, links and rows 44 px, search field 48 px with 16 px text", async (t) => {
  const page = await ready(t);
  const sizes = await page.evaluate(() => {
    const heights = (selector) => [...document.querySelectorAll(selector)].filter((n) => n.offsetParent)
      .map((n) => Math.round(n.getBoundingClientRect().height));
    const find = document.getElementById("find");
    return {
      options: heights(".option label"), buttons: heights(".plain-button"), jump: heights(".jump a"),
      rows: heights(".row summary"), castLines: heights("#shared-list .cast li"), find: heights("#find"),
      findFont: getComputedStyle(find).fontSize, tapPad: getComputedStyle(document.querySelector(".person-link"), "::before").top,
      matchPad: getComputedStyle(document.querySelector("#find-status a"), "::before").top,
      smallest: Math.min(...[...document.querySelectorAll("body *")].filter((n) => n.offsetParent && n.textContent.trim())
        .map((n) => parseFloat(getComputedStyle(n).fontSize))),
      gaps: (() => { const o = [...document.querySelectorAll(".option")].map((n) => n.getBoundingClientRect());
        return [Math.round(o[1].left - o[0].right), Math.round(o[3].top - o[0].bottom)]; })(),
    };
  });
  assert.ok(sizes.options.length === 6 && sizes.options.every((h) => h >= 48), "options " + sizes.options);
  assert.ok(sizes.buttons.length >= 3 && sizes.buttons.every((h) => h >= 48), "buttons " + sizes.buttons);
  assert.ok(sizes.jump.length === 3 && sizes.jump.every((h) => h >= 44), "jump links " + sizes.jump);
  assert.ok(sizes.rows.length > 5 && sizes.rows.every((h) => h >= 48), "rows");
  assert.ok(sizes.castLines.length > 0 && sizes.castLines.every((h) => h >= 44), "cast lines " + sizes.castLines);
  assert.equal(sizes.tapPad, "-11px");
  assert.equal(sizes.matchPad, "-12px");
  assert.deepEqual(sizes.find, [48]);
  assert.equal(sizes.findFont, "16px");
  assert.ok(sizes.smallest >= 14, "smallest text is " + sizes.smallest + " px");
  assert.deepEqual(sizes.gaps, [8, 8], "options sit 3 across with 8 px gaps");
});

test("a row opens to its hits; the count equals the lines; bars share one scale and one zero line", async (t) => {
  const page = await ready(t);
  const row = page.locator("#regular-rows .row").first();
  const hits = digits(await row.locator(".count").innerText());
  assert.equal(await row.evaluate((n) => n.open), false);
  await row.locator("summary").click();
  assert.equal(await row.evaluate((n) => n.open), true);
  assert.equal(await row.locator(".hits li").count(), hits);
  assert.match(await row.locator(".episodes").innerText(), /^[\d,]+ episodes?$/);
  assert.match(await row.locator(".hits li .billing").first().innerText(), /^Billed [\d,]+(st|nd|rd|th)$/);
  await page.evaluate(() => window.scrollTo(0, 380));
  await shot(page, "390-light-first-row-open");

  const bars = await page.evaluate(() => [...document.querySelectorAll(".row")].map((r) => {
    const bar = r.querySelector(".bar").getBoundingClientRect(), track = r.querySelector(".track").getBoundingClientRect();
    return { hits: Number(r.querySelector(".count").textContent.replace(/[^\d]/g, "")), width: bar.width, height: bar.height,
      fromZero: bar.left - track.left, track: track.width };
  }));
  const perHit = bars[0].width / bars[0].hits;
  for (const bar of bars) {
    assert.ok(Math.abs(bar.width - bar.hits * perHit) < 0.6, "length is the count");
    assert.ok(Math.abs(bar.fromZero - 1) < 0.6, "starts at the zero line");
    assert.ok(bar.width <= bar.track + 0.6 && bar.height <= 24);
  }
  assert.deepEqual(page.messages, [], "setting the bar width raised no policy error");

  // Sorted by hits, never fewer above more.
  const counts = bars.slice(0, await count(page, "#regular-rows .row")).map((b) => b.hits);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
});

test("the 2026-12-08 pull: the values a reviewer checks", async (t) => {
  const page = await ready(t);
  if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
  const row = (actor) => page.locator("#regular-rows .row", { hasText: actor });
  const opened = async (actor) => { await row(actor).locator("summary").click(); return row(actor).locator(".hits li"); };

  assert.equal(await text(page, "#regulars-total"), "44");
  assert.deepEqual(await page.locator("#regular-rows .row .lead-name").allInnerTexts().then((x) => x.slice(0, 2)),
    ["Sookie St. James", "Kirk Gleason, Mick"]);
  assert.equal(await row("Melissa McCarthy").locator(".count").innerText(), "14 hits");
  assert.equal(await row("Melissa McCarthy").locator(".other-name").innerText(), "Melissa McCarthy");
  const mccarthy = await opened("Melissa McCarthy");
  assert.equal(await mccarthy.count(), 14);
  assert.equal(await mccarthy.filter({ hasText: "Spy, 2015" }).locator(".billing").innerText(), "Billed 1st");
  assert.equal(await mccarthy.filter({ hasText: "Bridesmaids, 2011" }).locator(".amount").innerText(), "$288 million");

  assert.equal(await row("Sean Gunn").locator(".count").innerText(), "9 hits");
  assert.equal(await row("Sean Gunn").locator(".biggest").innerText(), "Biggest hit: Avengers: Endgame, $2.9 billion");
  const gunn = await opened("Sean Gunn");
  assert.equal(await gunn.first().innerText().then((s) => s.replace(/\s+/g, " ")), "Avengers: Endgame, 2019 $2.9 billion Billed 40th");

  assert.equal(await row("Lauren Graham").locator(".count").innerText(), "3 hits");
  assert.equal(await row("Alexis Bledel").locator(".count").innerText(), "1 hit");
  const agena = await opened("Keiko Agena");
  assert.equal(await agena.first().innerText().then((s) => s.replace(/\s+/g, " ")), "Transformers: Dark of the Moon, 2011 $1.1 billion Billed 34th");

  // Archive material is not a part played: one character, and the episodes without it.
  const herrmann = row("Edward Herrmann");
  assert.equal(await herrmann.locator(".lead-name").innerText(), "Richard Gilmore");
  await herrmann.locator("summary").click();
  assert.equal(await herrmann.locator(".episodes").innerText(), "153 episodes");
  assert.doesNotMatch(await herrmann.evaluate((n) => n.textContent), /archive/i);

  // The movie the request named: visible on Rory's closed row, and Sin City is her hit.
  const rory = row("Alexis Bledel");
  assert.equal(await rory.evaluate((n) => n.open), false);
  assert.equal(await rory.locator("summary .under").innerText(), "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million.");
  assert.ok(await rory.locator("summary .under").isVisible());
  await rory.locator("summary").click();
  assert.equal(await rory.locator(".hits .title").innerText(), "Sin City, 2005");
  assert.deepEqual(await rory.locator(".panel .under").allInnerTexts(), ["The Sisterhood of the Traveling Pants 2, 2008, earned $44 million, under $100 million."]);

  // Guests lead with the actor; the character and the episodes follow.
  const offerman = page.locator("#guest-rows .row").first();
  assert.equal(await offerman.locator(".lead-name").innerText(), "Nick Offerman");
  assert.equal(await offerman.locator(".other-name").innerText(), "Beau Belleville, 2 episodes");

  // Evan Almighty leads once guests are included. A regular leads with the character, a guest with the actor.
  await page.locator("#include-guests").click();
  const first = page.locator("#shared-list .movie").first();
  assert.equal(await first.locator(".title").innerText(), "Evan Almighty, 2007");
  assert.equal(await first.locator(".cast-count").innerText(), "11 cast members");
  assert.equal(await first.locator(".cast li").count(), 11);
  const graham = first.locator(".cast li").first();
  assert.equal(await graham.locator(".person-link").innerText(), "Lorelai Gilmore");
  assert.equal(await graham.locator(".person-link").getAttribute("aria-label"), "Lorelai Gilmore, go to their hits");
  assert.equal(await graham.locator(".cast-detail").innerText(), `Lauren Graham ${DOT} 157 episodes ${DOT} Billed 3rd`);
  await page.locator("#shared-more").click();
  const hamm = page.locator("#shared-list .movie", { hasText: "Bridesmaids, 2011" }).locator(".cast li", { hasText: "Jon Hamm" });
  assert.equal(await hamm.locator(".person-link").innerText(), "Jon Hamm");
  assert.equal(await hamm.locator(".person-link").getAttribute("aria-label"), "Jon Hamm, go to their hits");
  assert.equal(await hamm.locator(".cast-detail").innerText(), `Peyton Sanders ${DOT} 1 episode ${DOT} Billed 48th`);
  const dennis = page.locator("#shared-list .movie", { hasText: "Catch Me If You Can, 2002" }).locator(".cast li", { hasText: "Alfred Dennis" });
  assert.equal(await dennis.locator(".cast-detail").innerText(), `Mr. Fink, Town Elder ${DOT} 2 episodes ${DOT} Billed 69th`);
});

test("regulars with no hits are one group: complete, no arrows, with the next lower setting one tap away", async (t) => {
  const page = await ready(t);
  const total = digits(await text(page, "#regulars-total"));
  const rows = await count(page, "#regular-rows .row");
  const zeros = await count(page, "#zero-list li");
  assert.ok(zeros > 0);
  assert.equal(rows + zeros, total, "every regular is listed once");
  assert.equal(await count(page, "#zero details, #zero summary, #zero .tally"), 0);
  assert.equal(await text(page, "#zero-sentence"), "No regular has a movie that earned $100 million or more worldwide.");
  assert.equal(await text(page, "#zero-count"), "0 hits");
  // Character, comma, actor: real text, so it reads the same with the styles off.
  const pairs = await page.locator("#zero-list li").evaluateAll((items) => items.map((li) =>
    [li.textContent, li.querySelector(".lead-name").textContent, li.querySelector(".other-name").textContent]));
  for (const [line, lead, other] of pairs) { assert.equal(line, lead + ", " + other); }
  assert.equal(await text(page, "#zero-lower"), "Show $50 million or more");

  await page.locator("#zero-lower").click();
  assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "50");
  assert.equal(await page.evaluate(() => document.activeElement.id), "status");
  assert.equal(await text(page, "#status"), "Showing movies that earned $50 million or more worldwide.");
  assert.equal(await text(page, "#zero-lower"), "Show $25 million or more");
  await page.locator("#zero-lower").click();
  assert.equal(await page.locator("#zero-lower").isHidden(), true, "no lower setting than $25 million");
  assert.equal(await text(page, "#zero-sentence"), "No regular has a movie that earned $25 million or more worldwide.");
});

test("movies they share: regulars only, then with guests; ten first; state in the address", async (t) => {
  const page = await ready(t);
  assert.equal(await text(page, "#shared-lead"), "Movies with two or more regulars, at $100 million or more worldwide.");
  const toggle = page.locator("#include-guests");
  const look = () => toggle.evaluate((b) => ({ fill: getComputedStyle(b).backgroundColor, weight: getComputedStyle(b).fontWeight,
    mark: getComputedStyle(b, "::before").content, markWidth: getComputedStyle(b, "::before").borderRightWidth }));
  assert.equal(await toggle.innerText(), "Include guests");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  assert.deepEqual(await look(), { fill: "rgba(0, 0, 0, 0)", weight: "400", mark: "none", markWidth: "0px" });
  const regularsOnly = await count(page, "#shared-list .movie");
  assert.ok(regularsOnly >= 1 && regularsOnly <= 10);

  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await toggle.innerText(), "Include guests", "the label never changes");
  // On: an outline button, bold, with a drawn check mark; not filled.
  assert.deepEqual(await look(), { fill: "rgba(0, 0, 0, 0)", weight: "700", mark: '""', markWidth: "2px" });
  assert.equal(await text(page, "#shared-lead"), "Movies with two or more regulars or guests, at $100 million or more worldwide.");
  assert.equal(new URL(page.url()).search, "?guests=1");
  assert.equal(await count(page, "#shared-list .movie"), 10);
  const more = page.locator("#shared-more");
  assert.match(await more.innerText(), /^Show all [\d,]+ movies$/);
  const all = digits(await more.innerText());
  const blocks = await page.evaluate(() => [...document.querySelectorAll("#shared-list .movie")].map((m) => ({
    said: Number(m.querySelector(".cast-count").textContent.replace(/[^\d]/g, "")), lines: m.querySelectorAll(".cast li").length })));
  blocks.forEach((b, i) => {
    assert.ok(b.said === b.lines && b.lines >= 2, "the count is the number of lines");
    if (i > 0) { assert.ok(blocks[i - 1].lines >= b.lines, "most cast members first"); }
  });
  await page.locator("#connected").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById("connected").scrollIntoView());
  await shot(page, "390-light-shared-with-guests");

  await more.click();
  assert.equal(await count(page, "#shared-list .movie"), all);
  assert.equal(await more.innerText(), "Show fewer movies");
  assert.equal(await noSideScroll(page), true);
  await more.click();
  assert.equal(await count(page, "#shared-list .movie"), 10);

  await page.reload();
  await page.waitForSelector("#app:not([hidden])");
  assert.equal(await page.locator("#include-guests").getAttribute("aria-pressed"), "true");
  assert.deepEqual(page.messages, []);
});

test("a character in a shared movie leads to that person's row: opened, focused, and in the address", async (t) => {
  const page = await ready(t, { url: "?guests=1" });
  await page.locator("#find").fill("a");                       // a search in progress must not hide the target
  const link = page.locator("#shared-list .person-link").last();
  const name = await link.innerText();
  await link.focus();
  await page.keyboard.press("Enter");                          // works from the keyboard
  assert.match(new URL(page.url()).hash, /^#p\d+$/);
  assert.equal(new URL(page.url()).search, "?guests=1");
  const landed = await page.evaluate(() => {
    const at = document.activeElement, row = at.closest("details");
    const box = row.getBoundingClientRect();
    return { tag: at.tagName, open: row.open, flashed: row.classList.contains("flash"), name: row.querySelector(".lead-name").textContent,
      onScreen: box.top >= 0 && box.top < window.innerHeight, search: document.getElementById("find").value };
  });
  assert.deepEqual(landed, { tag: "SUMMARY", open: true, flashed: true, name, onScreen: true, search: "" });

  // The same address opens the same row on a fresh load, even for a guest below the first 25.
  const lastGuest = await page.evaluate(() => {
    const cast = window.GILMORE_CAST;
    const guests = new Set(cast.people.filter((p) => p.episodes < 10).map((p) => p.id));
    const hits = new Map();
    cast.movies.filter((m) => m.revenue >= 1e8).forEach((m) => m.cast.forEach(([id]) => { if (guests.has(id)) hits.set(id, (hits.get(id) || 0) + 1); }));
    return [...hits].filter(([, n]) => n === 1).pop()[0];
  });
  const fresh = await ready(t, { url: "#p" + lastGuest });
  await fresh.waitForFunction(() => document.activeElement.tagName === "SUMMARY");
  assert.equal(await fresh.evaluate(() => document.activeElement.closest("details").open), true);
  assert.ok(await count(fresh, "#guest-rows .row") > 25);
  for (const hash of ["#p999999999999", "#p0", "#pabc", "#p-1", "#nothing"]) {
    const page2 = await ready(t, { url: hash });
    assert.deepEqual(page2.messages, [], hash);
    assert.equal(await count(page2, "#guest-rows .row"), 25, hash);
  }
});

test("section links land on their sections", async (t) => {
  const page = await ready(t);
  assert.deepEqual(await page.locator(".jump a").allInnerTexts(), ["Who has the most hits", "Movies they share", "Guests"]);
  assert.deepEqual(await page.locator("h2").allInnerTexts(), ["Who has the most hits", "Movies they share", "Guests"]);
  for (const [words, id] of [["Guests", "guests"], ["Movies they share", "connected"], ["Who has the most hits", "most-hits"]]) {
    await page.locator(".jump a", { hasText: words }).click();
    assert.equal(new URL(page.url()).hash, "#" + id);
    await page.waitForFunction((x) => Math.abs(document.getElementById(x).getBoundingClientRect().top) < 2, id);
  }
  const direct = await ready(t, { url: "#guests" });
  await direct.waitForFunction(() => Math.abs(document.getElementById("guests").getBoundingClientRect().top) < 2);
});

test("guests: 25 rows, each with its episodes; show all, then fewer", async (t) => {
  const page = await ready(t);
  assert.equal(await count(page, "#guest-rows .row"), 25);
  for (const line of await page.locator("#guest-rows .row .other-name").allInnerTexts()) {
    assert.match(line, /, [1-9] episodes?$/);
  }
  const more = page.locator("#guests-more");
  assert.match(await more.innerText(), /^Show all [\d,]+ guests$/);
  const all = digits(await more.innerText());
  assert.deepEqual(await page.locator("#guests .sub").allInnerTexts(),
    [`Guests (${all.toLocaleString("en-US")} with hits) ${DOT} Fewer than 10 episodes`, "Guests with no hits are not listed."]);
  await more.click();
  assert.equal(await count(page, "#guest-rows .row"), all);
  assert.equal(await more.innerText(), "Show fewer guests");
  assert.equal(await page.evaluate(() => [...document.querySelectorAll("#guest-rows .count")].every((n) => !/^0 /.test(n.textContent))), true);
  assert.equal(await noSideScroll(page), true);
  await more.click();
  assert.equal(await count(page, "#guest-rows .row"), 25);
});

test("search sits above the control, filters all three lists, and links to where the matches are", async (t) => {
  const page = await ready(t);
  assert.equal(await text(page, 'label[for="find"]'), "Find a character or actor in all three lists");
  assert.equal(await page.locator("#find").getAttribute("placeholder"), null);
  assert.equal(await page.locator("#find").inputValue(), "");
  const tops = await page.evaluate(() => ["nav.jump", "#find", ".options", "#most-hits"].map((q) => document.querySelector(q).getBoundingClientRect().top));
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b), "jump line, search, control, lists");
  assert.equal(await page.locator("#find-status").isHidden(), true, "no status line until something is typed");
  const regular = await page.evaluate(() => document.querySelector("#regular-rows .row .other-name").textContent);

  await page.locator("#find").fill(regular.toUpperCase());
  assert.equal(await count(page, "#regular-rows .row"), 1);
  assert.equal(await count(page, "#zero-list li"), 0);
  const shared = await count(page, "#shared-list .movie");
  assert.equal(await text(page, "#find-status"), `Matches: 1 regular, ${shared} shared ${shared === 1 ? "movie" : "movies"}, 0 guests.`);
  assert.deepEqual(await page.locator("#find-status a").evaluateAll((links) => links.map((a) => a.getAttribute("href"))),
    ["#most-hits", "#connected", "#guests"]);
  assert.equal(await text(page, "#guests-no-match"), NO_MATCH);
  assert.ok(await page.locator("#shared-list .movie").evaluateAll((nodes, who) => nodes.every((n) => n.textContent.includes(who)), regular));
  await page.locator("#find-status a").nth(1).click();
  assert.equal(new URL(page.url()).hash, "#connected");
  await page.waitForFunction(() => Math.abs(document.getElementById("connected").getBoundingClientRect().top) < 2);
  assert.equal(await page.locator("#find").inputValue(), regular.toUpperCase(), "following a match keeps the search");

  await page.locator("#find").fill("zzzzqq");
  assert.equal(await count(page, ".row") + await count(page, "#zero-list li") + await count(page, "#shared-list .movie"), 0);
  assert.equal(await text(page, "#find-status"), "Matches: 0 regulars, 0 shared movies, 0 guests.");
  for (const id of ["regulars-no-match", "shared-no-match", "guests-no-match"]) {
    assert.ok(await page.locator("#" + id).isVisible(), id);
    assert.equal(await text(page, "#" + id), NO_MATCH);
  }
  assert.equal(await page.locator("#zero").isHidden(), true);

  await page.locator("#find").fill(".*");                      // never read as a pattern
  assert.equal(await count(page, ".row"), 0);
  await page.locator("#find").fill("");
  assert.equal(await count(page, "#guest-rows .row"), 25);
  assert.equal(await page.locator("#find-status").isHidden(), true);
  assert.deepEqual(page.messages, []);
});

test("the address changes only when the state does, and a browser that refuses the change breaks nothing", async (t) => {
  const counting = () => {
    window.replaced = 0;
    const real = history.replaceState.bind(history);
    history.replaceState = (...args) => { window.replaced += 1; return real(...args); };
  };
  const page = await ready(t, { init: counting });
  assert.equal(await page.evaluate(() => window.replaced), 0, "loading the default view writes nothing");
  await page.locator("#find").pressSequentially("kirk gleason");
  await page.locator("#regular-rows summary").first().click();
  assert.equal(await page.evaluate(() => window.replaced), 0, "typing and opening a row do not touch the address");
  await page.locator("#bar-500").check();
  await page.locator("#bar-500").check();
  assert.equal(await page.evaluate(() => window.replaced), 1);

  const refusing = () => { history.replaceState = () => { throw new DOMException("too many calls", "SecurityError"); }; };
  const strict = await ready(t, { url: "?guests=1", init: refusing });
  await strict.locator("#bar-200").check();
  assert.equal(await text(strict, "#status"), "Showing movies that earned $200 million or more worldwide.");
  await strict.locator("#shared-list .person-link").first().click();
  assert.equal(await strict.evaluate(() => document.activeElement.closest("details").open), true, "the row still opens and takes focus");
  assert.deepEqual(strict.messages, []);
});

test("$1 billion: the empty states name the setting and offer the next lower one", async (t) => {
  const page = await ready(t, { url: "?bar=1000" });
  const none = page.locator("#shared-none");
  if (await none.isVisible()) {
    assert.equal(await none.innerText(), "No movie has two or more regulars at $1 billion or more worldwide.");
    assert.equal(await count(page, "#shared-list .movie"), 0);
    assert.equal(await text(page, "#shared-lower"), "Show $500 million or more");
    await page.locator("#shared-lower").click();
    assert.equal(await page.locator('input[name="bar"]:checked').inputValue(), "500");
    assert.equal(await page.evaluate(() => document.activeElement.id), "status");
  }
  // Force the other two empty states with data in which nothing earned anything.
  const empty = await ready(t, { url: "?guests=1", replace: { "data/cast.js": (body) => body.replace(/"revenue":\d+/g, '"revenue":null') } });
  assert.equal(await text(empty, "#shared-none"), "No movie has two or more cast members at $100 million or more worldwide.");
  assert.equal(await text(empty, "#guests-none"), "No guests have a movie that earned $100 million or more worldwide.");
  assert.equal(await text(empty, "#guests-lower"), "Show $50 million or more");
  assert.equal(await count(empty, ".row"), 0);
  assert.equal(await empty.evaluate(() => document.body.innerText.includes("$0")), false);
  assert.deepEqual(empty.messages, []);
});

test("unknown box office: one closed disclosure that lists every movie, each marked Unknown", async (t) => {
  const page = await ready(t);
  const expected = await page.evaluate(() => window.GILMORE_CAST.movies.filter((m) => m.revenue === null).length);
  const box = page.locator("#unknown");
  assert.equal(await box.evaluate((n) => n.open), false);
  const place = await box.evaluate((n) => ({ afterGuests: Boolean(document.getElementById("guests").compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING),
    beforeFooter: Boolean(n.compareDocumentPosition(document.querySelector("footer")) & Node.DOCUMENT_POSITION_FOLLOWING),
    lastInApp: n === document.getElementById("app").lastElementChild }));
  assert.deepEqual(place, { afterGuests: true, beforeFooter: true, lastInApp: true }, "at the foot of the page, above the source lines");
  assert.equal(await count(page, "#unknown-list .movie"), 0);
  assert.equal(await text(page, "#unknown-summary"), `Box office unknown for ${expected.toLocaleString("en-US")} movies`);
  await page.locator("#unknown-summary").click();
  await page.waitForFunction(() => document.querySelectorAll("#unknown-list .movie").length > 0);
  assert.equal(await count(page, "#unknown-list .movie"), expected);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll("#unknown-list .amount")].every((n) => n.textContent === "Unknown")), true);
  assert.equal(await page.evaluate((dot) => [...document.querySelectorAll("#unknown-list .cast li")].every((n) =>
    new RegExp("^.+ " + dot + " [\\d,]+ episodes? " + dot + " Bill").test(n.textContent)), DOT), true);
  assert.equal(await noSideScroll(page), true);
  // No unknown movie is counted anywhere as a hit.
  assert.equal(await page.evaluate(() => [...document.querySelectorAll(".hits .amount, .biggest")].some((n) => /Unknown/.test(n.textContent))), false);
});

test("no sideways scroll at 390 px in the widest states, at 320 px, and with text at 200%", async (t) => {
  const states = [
    { url: "?bar=25&guests=1", size: PHONE }, { url: "", size: { width: 320, height: 700 } }, { url: "?bar=25", size: PHONE, zoom: true },
  ];
  for (const state of states) {
    const page = await ready(t, state);
    if (state.zoom) { await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); }
    await page.locator("#guests-more").click();
    if (await page.locator("#shared-more").isVisible()) { await page.locator("#shared-more").click(); }
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
    await page.waitForFunction(() => document.querySelectorAll("#unknown-list .movie").length > 0);
    assert.equal(await noSideScroll(page), true, JSON.stringify(state));
    const clipped = await page.evaluate(() => [...document.querySelectorAll(".lead-name, .other-name, .title, .biggest, .cast li, .find-status")]
      .filter((n) => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== "inline").length);
    assert.equal(clipped, 0, "no name or title is cut off");
    assert.deepEqual(page.messages, []);
  }
});

test("data older than 180 days is not shown, and the page says what it needs", async (t) => {
  const expiredText = "The cast data is more than six months old, so this page no longer shows it. It needs a refresh before the lists come back.";
  const old = await open(t, { replace: { "data/cast.js": (body) => body.replace(/"fetched":"[^"]*"/, '"fetched":"2020-01-01"') } });
  await old.waitForSelector("#expired:not([hidden])");
  assert.equal(await text(old, "#expired"), expiredText);
  assert.equal(await old.locator("#app").isHidden(), true);
  assert.equal(await old.locator("#source-lines").isHidden(), true);
  const visible = await old.evaluate(() => document.body.innerText);
  assert.doesNotMatch(visible, /Gilmore, |episodes|million|2020/);
  assert.match(visible, /This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB\./);

  // The real file, with the clock moved: shown through day 180, hidden from day 181.
  const lastDay = await ready(t, { now: PULL_TIME + 180 * DAY });
  assert.equal(await lastDay.locator("#expired").isHidden(), true);
  const dayAfter = await open(t, { now: PULL_TIME + 181 * DAY });
  await dayAfter.waitForSelector("#expired:not([hidden])");
  assert.equal(await dayAfter.locator("#app").isHidden(), true);
});

test("when the data file is missing or broken the page says so", async (t) => {
  const emptied = (key) => (body) => body.replace(new RegExp('"' + key + '":\\[[^]*?\\n\\]'), '"' + key + '":[\n\n]');
  for (const replace of [{ "data/cast.js": null }, { "data/cast.js": () => "window.GILMORE_CAST = {\"people\": 3};" }, { "data/cast.js": () => "<html>" },
    { "data/cast.js": emptied("people") }, { "data/cast.js": emptied("movies") },
    { "data/cast.js": (body) => body.replace(',"movies":[', ',"films":[') }]) {
    const page = await open(t, { replace });
    await page.waitForSelector("#load-error:not([hidden])");
    assert.equal(await text(page, "#load-error"), "The cast data did not load. Reload the page to try again.");
    assert.equal(await page.locator("#app").isHidden(), true);
    assert.equal(await page.evaluate(() => /No cast member matches|No regular has/.test(document.body.innerText)), false);
  }
});

test("markup in the data is shown as text, never run", async (t) => {
  const hostile = '\\u003cimg src=x onerror=\\"document.title=1\\"\\u003e\\u003cscript\\u003edocument.title=2\\u003c/script\\u003e';
  const page = await ready(t, { replace: { "data/cast.js": (body) => body.replace(/"name":"[^"]*"/g, '"name":"' + hostile + '"').replace(/"title":"[^"]*"/g, '"title":"' + hostile + '"') } });
  await page.locator("#include-guests").click();
  await page.locator("#unknown-summary").click();
  await page.waitForFunction(() => document.querySelectorAll("#unknown-list .movie").length > 0);
  await page.locator("#regular-rows summary").first().click();
  assert.equal(await page.title(), "Where the Gilmore Girls cast went");
  assert.equal(await count(page, "#app img, #app script, #app [onerror]"), 0);
  assert.match(await text(page, "#regular-rows .other-name"), /^<img src=x onerror=/);
  assert.match(await page.locator("#shared-list .person-link").first().getAttribute("aria-label"), /, go to their hits$/);
  assert.deepEqual(page.messages, []);
});

test("footer: the source line, the scope sentences, the required notice, the pull date, one small logo", async (t) => {
  const page = await ready(t, { size: DESK });
  const date = await page.evaluate(() => {
    const [y, m, d] = window.GILMORE_CAST.fetched.split("-").map(Number);
    return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1] + " " + d + ", " + y;
  });
  assert.deepEqual(await page.locator("footer p").allInnerTexts(), [
    `Source: The Movie Database, pulled ${date}.`,
    "Movie acting credits only. Television and crew work are not counted.",
    "Movies with fewer than 20 votes on The Movie Database are left out.",
    "Episodes are counted across Gilmore Girls (2000 to 2007) and Gilmore Girls: A Year in the Life (2016).",
    "This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.",
    `Cast, credits and box-office figures come from The Movie Database (TMDB), fetched ${date}. TMDB data is community-edited and may be wrong or out of date.`,
  ]);
  const link = page.locator("footer a");
  assert.equal(await link.innerText(), "The Movie Database");
  assert.equal(await link.getAttribute("href"), "https://www.themoviedb.org/");
  assert.equal(await link.getAttribute("aria-label"), "The Movie Database (opens in a new tab)");
  assert.equal(await link.getAttribute("target"), "_blank");
  const sizes = await page.evaluate(() => ({ logo: document.querySelector(".source-logo").getBoundingClientRect().height,
    title: document.querySelector("h1").getBoundingClientRect().height, alt: document.querySelector(".source-logo").alt,
    images: document.images.length }));
  assert.ok(sizes.logo <= 16 && sizes.logo < sizes.title / 2, "the logo is smaller than the page's own title");
  assert.equal(sizes.alt, "The Movie Database");
  assert.equal(sizes.images, 1);
});

test("desktop: content capped near 720 px and centered; same order as the phone", async (t) => {
  const page = await ready(t, { size: DESK });
  const box = await page.evaluate(() => { const r = document.querySelector("main").getBoundingClientRect(); return [r.left, r.width, window.innerWidth]; });
  assert.equal(box[1], 720);
  assert.ok(Math.abs(box[0] - (box[2] - box[1]) / 2) < 1);
  const order = (p) => p.evaluate(() => [...document.querySelectorAll("h1, h2, legend, #status, .row, #zero, #unknown, #find, #include-guests, .movie, footer")]
    .map((n) => ({ name: n.id || n.textContent.slice(0, 20), top: n.getBoundingClientRect().top + window.scrollY }))
    .sort((a, b) => a.top - b.top).map((x) => x.name));
  assert.deepEqual(await order(page), await order(await ready(t)));
});

test("keyboard: every control is reachable, shows a focus ring, and a row opens with Enter", async (t) => {
  const page = await ready(t, { size: DESK });
  const seen = new Set();
  let ringless = 0;
  let stops = 0;
  for (; stops < 200; stops++) {             // Tab through the whole page, to the source link in the footer
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => {
      const n = document.activeElement;
      const ringOn = n.matches('input[type="radio"]') ? n.nextElementSibling : n;
      const style = getComputedStyle(ringOn);
      return { key: n.id || n.className || n.tagName, last: n.matches("footer a"),
        ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2 };
    });
    seen.add(at.key);
    if (!at.ring) { ringless += 1; }
    if (at.last) { break; }
  }
  assert.ok(stops > 50 && stops < 200, "reached the footer link after " + stops + " stops");
  for (const key of ["find", "bar-100", "SUMMARY", "zero-lower", "include-guests", "person-link", "guests-more", "unknown-summary"]) {
    assert.ok(seen.has(key), key + " reached by Tab; saw " + [...seen].join(", "));
  }
  assert.equal(ringless, 0, "every focused control shows a ring");
  await page.locator("#regular-rows summary").first().focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#regular-rows .row").first().evaluate((n) => n.open), true);
});
