/* The page in a real browser (Chromium through Playwright), at phone and desktop width, light and dark.
 *
 *     PLAYWRIGHT_PATH=<folder holding the playwright module> node --test artifacts/gilmore-cast/tests/page.test.js
 *
 * Optional: SHOTS_DIR=<folder> saves a few stills there (tests/capture.js takes the review set).
 * Nothing is served on a port: each request is answered from the artifact folder, and any other host is refused.
 *
 * The drawing asks for a hardware WebGL context and refuses software rendering, so the browser is started
 * with the GPU on (GPU_ARGS). Started without them it renders in software, which is how the tests here see
 * the page on a device that cannot show the drawing. Chromium cannot start inside a command sandbox.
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
const OWN_FILES = ["", "app.js", "data/cast.js", "logic.js", "stage.js", "style.css", "tmdb-logo.svg",
  "vendor/three/OrbitControls.js", "vendor/three/three.core.js", "vendor/three/three.module.js"];
const GPU_ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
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
test.before(async () => { browser = await chromium.launch({ args: GPU_ARGS }); });
test.after(async () => { await browser.close(); });

/* Opens the page. `replace` maps a file name to a function(body) -> body, or to null for a 404. */
async function open(t, { size = PHONE, dark = false, url = "", replace = {}, now = PULL_TIME + DAY, init = null, using = null, context: extra = {} } = {}) {
  const context = await (using || browser).newContext(Object.assign(
    { viewport: size, colorScheme: dark ? "dark" : "light", hasTouch: size.width < 500 }, extra));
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

/* The page with its lists shown and, unless stage is false, the drawing's first frame on screen. */
async function ready(t, options = {}) {
  const page = await open(t, options);
  await page.waitForSelector("#app:not([hidden])");
  if (options.stage !== false) { await drew(page); }
  return page;
}

const inspect = (page) => page.evaluate(() => window.GilmoreCastPage.inspect());
const drew = (page) => page.waitForFunction(() => {
  const now = window.GilmoreCastPage && window.GilmoreCastPage.inspect();
  return Boolean(now) && now.frames > 0;
});
/* Waits for the frame that follows a change (frames are drawn on the next animation frame). */
async function settled(page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return inspect(page);
}
const bar = (page) => page.locator("#bar").inputValue();
const body = async (page, key) => (await inspect(page)).bodies.find((b) => b.key === key);
/* The id of the one cast member with this actor's name, as the data file has it. */
const idOf = (page, actor) => page.evaluate((name) => window.GILMORE_CAST.people.filter((p) => p.name === name)[0].id, actor);
const movieId = (page, title) => page.evaluate((name) => window.GILMORE_CAST.movies.filter((m) => m.title === name)[0].id, title);
/* The cube's outline on screen, worked out here from the view the stage reports (turn, tilt, scale):
 * the eight corners of a 20 px cube turned 35 degrees, seen from that angle. Not the page's own code. */
function cubeCorners(now) {
  const a = now.turn * Math.PI / 180, t = now.tilt * Math.PI / 180, spin = 35 * Math.PI / 180, half = 10 * now.scale;
  const corners = [];
  for (const i of [-1, 1]) { for (const j of [-1, 1]) { for (const k of [-1, 1]) {
    const x = half * (i * Math.cos(spin) + k * Math.sin(spin)), y = half * j, z = half * (-i * Math.sin(spin) + k * Math.cos(spin));
    corners.push([x * Math.cos(a) - z * Math.sin(a), x * Math.sin(t) * Math.sin(a) - y * Math.cos(t) + z * Math.sin(t) * Math.cos(a)]);
  } } }
  return corners;
}
/* Is the point inside the hull of the corners? True when it is a weighted mix of them: checked by the
 * turning direction against every pair that forms an outer side. */
function insideHull(corners, px, py) {
  return !corners.some((p, i) => corners.some((q, j) => {
    if (i === j) { return false; }
    const side = (x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const outerSide = corners.every((c) => side(c[0], c[1]) <= 1e-9);       // every corner on one side: an outer side
    return outerSide && side(px, py) > 1e-9;
  }));
}
/* How far a label's box is from a body's outline, by walking the box's edge in quarter-pixel steps
 * (0 or less: over it). A movie is a circle; a cube is the hull of its corners. */
function boxGap(label, body, corners) {
  let nearest = Infinity;
  const step = 0.25;
  const along = [];
  for (let x = label.left; x <= label.left + label.w; x += step) { along.push([x, label.top], [x, label.top + label.h]); }
  for (let y = label.top; y <= label.top + label.h; y += step) { along.push([label.left, y], [label.left + label.w, y]); }
  if (body.kind !== "p") {
    const inside = body.x > label.left && body.x < label.left + label.w && body.y > label.top && body.y < label.top + label.h;
    for (const [x, y] of along) { nearest = Math.min(nearest, Math.hypot(x - body.x, y - body.y) - body.r); }
    return inside ? -1 : nearest;
  }
  // A cube: a point of the box's edge inside the hull, or a corner of the cube inside the box, is an overlap.
  for (const [x, y] of along) { if (insideHull(corners, x - body.x, y - body.y)) { return -1; } }
  if (corners.some(([cx, cy]) => body.x + cx > label.left && body.x + cx < label.left + label.w && body.y + cy > label.top && body.y + cy < label.top + label.h)) { return -1; }
  // Otherwise the distance from the box's edge to the hull's sides.
  const sides = [];
  corners.forEach((p, i) => corners.forEach((q, j) => {
    if (i < j && corners.every((c) => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) <= 1e-9) ||
        i < j && corners.every((c) => (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) >= -1e-9)) { sides.push([p, q]); }
  }));
  for (const [x, y] of along) {
    for (const [p, q] of sides) {
      const ex = q[0] - p[0], ey = q[1] - p[1];
      const t = Math.max(0, Math.min(1, ((x - body.x - p[0]) * ex + (y - body.y - p[1]) * ey) / (ex * ex + ey * ey || 1)));
      nearest = Math.min(nearest, Math.hypot(x - body.x - p[0] - ex * t, y - body.y - p[1] - ey * t));
    }
  }
  return nearest;
}
/* Checks the label rules on what is on screen now; returns the counts.
 *   every label within 4 px of its own body's outline, and not on it
 *   no label over a cube that is not its own
 *   no two labels overlapping
 *   no movie title over a movie that is not its own (the largest movie's label, which is always shown, is counted apart) */
function checkLabels(now, where) {
  const byKey = new Map(now.bodies.map((b) => [b.key, b]));
  const cubes = now.bodies.filter((b) => b.kind === "p");
  const movies = now.bodies.filter((b) => b.kind === "m");
  const corners = cubeCorners(now);
  // The outline the stage used is the one worked out here.
  const reported = now.cube.map((c) => [c.x, c.y]);
  for (const [x, y] of reported) {
    assert.ok(corners.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 0.01), where + ": the stage's cube outline has a corner at " + x.toFixed(2) + "," + y.toFixed(2) + " that the view does not give");
  }
  let titlesOverMovies = 0, largestOverMovie = 0, farthest = 0;
  const largest = movies.reduce((a, b) => (a.r > b.r ? a : b), movies[0] || { key: "" }).key;
  now.labels.forEach((label, i) => {
    const own = byKey.get(label.key);
    const gap = boxGap(label, own, corners);
    assert.ok(gap > 0 && gap <= 4, where + ": the label of " + label.key + " is " + gap.toFixed(2) + " px from its body");
    farthest = Math.max(farthest, gap);
    for (const cube of cubes) {
      if (cube !== own) { assert.ok(boxGap(label, cube, corners) > 0, where + ": the label of " + label.key + " lies over the cube " + cube.key); }
    }
    if (own.kind === "m") {
      const over = movies.filter((movie) => movie !== own && movie.x !== null && boxGap(label, movie, corners) < 0).length;
      if (label.key === largest) { largestOverMovie += over; } else { titlesOverMovies += over; }
    }
    now.labels.forEach((other, j) => {
      if (i < j) {
        assert.ok(label.left + label.w <= other.left || other.left + other.w <= label.left || label.top + label.h <= other.top || other.top + other.h <= label.top,
          where + ": the labels of " + label.key + " and " + other.key + " overlap");
      }
    });
  });
  assert.equal(titlesOverMovies, 0, where + ": movie titles lying over a movie that is not their own");
  const labelled = new Set(now.labels.map((label) => label.key));
  return { named: cubes.filter((b) => labelled.has(b.key)).length, cubes: cubes.length,
    titled: movies.filter((b) => !b.hollow && labelled.has(b.key)).length, movies: movies.filter((b) => !b.hollow).length,
    largestOverMovie, farthest };
}
/* Bodies with less than a 4 px sliver showing past a nearer one. */
const hiddenNow = (now) => now.bodies.filter((b) => now.bodies.some((other) => other !== b && other.depth > b.depth &&
  Math.hypot(b.x - other.x, b.y - other.y) + Math.max(b.rx, b.ry) - Math.max(other.rx, other.ry) < 4)).length;

async function tapBody(page, key) {
  await page.locator("#stage-view").scrollIntoViewIfNeeded();
  const at = await body(page, key);
  const edge = await page.locator("#stage-view").boundingBox();
  await page.mouse.click(edge.x + at.x, edge.y + at.y);
  return settled(page);
}

/* The nine controls that move a drawing; how many of them are disabled now. */
const VIEW_CONTROLS = ["drag-switch", "titles-switch", "zoom-in", "zoom-out", "reset-view", "turn-left", "turn-right", "tilt-up", "tilt-down"];
const controlsOff = (page) => page.evaluate((ids) => ids.filter((id) => document.getElementById(id).disabled).length, VIEW_CONTROLS);
/* Waits until the row under the stage says why there is no drawing, and returns what it says. */
async function hintState(page) {
  await page.waitForSelector("#stage-hint.state");
  return page.locator("#stage-hint").innerText();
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
  assert.deepEqual(await page.locator("script").evaluateAll((tags) => tags.map((s) => [s.getAttribute("src"), s.type, Boolean(s.integrity)])),
    [["data/cast.js", "", false], ["logic.js", "", false], ["stage.js", "module", true], ["app.js", "", false]]);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /<style|\sstyle=|\son[a-z]+=|javascript:/i);
  assert.equal(await count(page, 'a[href^="http"]'), 1);
  assert.equal(await page.locator('a[href^="http"]').getAttribute("rel"), "noopener noreferrer");
  assert.equal(await count(page, "nav, input[type=radio]"), 0, "the jump line and the radio grid are gone");
  assert.deepEqual(await page.locator("select").evaluateAll((all) => all.map((s) => [s.id, s.getAttribute("autocomplete")])),
    [["bar", "off"], ["eps", "off"], ["go-to", "off"]]);
  assert.equal(await page.locator('meta[name="viewport"]').getAttribute("content"), "width=device-width, initial-scale=1, viewport-fit=cover");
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

test("first screen at 390 x 844: title, both pickers, the status and summary, and the whole drawing; the details sit directly under it", async (t) => {
  const page = await ready(t);
  const boxes = await page.evaluate(() => {
    const box = (node) => { const r = node.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; };
    return ["h1", "#drawing-heading", "#bar", "#eps", "#draw-status", ".summary", "#stage-view", "#stage-hint", "#details", "#drag-switch", ".to-lists", ".key"].map((q) => box(document.querySelector(q)));
  });
  boxes.forEach(([top], i) => {
    if (i > 0) { assert.ok(top >= boxes[i - 1][1] - 1, "item " + i + " follows item " + (i - 1)); }
  });
  const view = boxes[6], hint = boxes[7], details = boxes[8], buttons = boxes[9];
  assert.ok(view[1] <= PHONE.height, "the whole drawing is on the first screen; it ends at " + view[1]);
  // The drawing: 48% of the small viewport height, between 300 and 480 px, in the page's flow; the hint row is under it.
  assert.ok(Math.abs((view[1] - view[0]) - 0.48 * PHONE.height) <= 2, "drawing height " + (view[1] - view[0]));
  assert.ok(details[0] - hint[1] <= 12, "the details start " + (details[0] - hint[1]) + " px under the hint row");
  assert.ok(buttons[0] >= details[1], "the buttons come after the details");
  // With nothing selected the details are one row: the picker, and nothing kept blank.
  assert.ok(details[1] - details[0] <= 56, "the details take " + (details[1] - details[0]) + " px with nothing selected");
  assert.equal(await text(page, "#details-body"), "");
  assert.equal((await page.evaluate(() => document.querySelector("main").innerText)).split("Select a cast member or movie for details.").length - 1, 1, "that sentence appears once");
  assert.deepEqual(await page.locator("#stage").evaluate((n) => [getComputedStyle(n).position, getComputedStyle(n).overflowY]), ["relative", "hidden"]);
  const short = await ready(t, { size: { width: 390, height: 500 } });
  assert.equal(await short.locator("#stage-view").evaluate((n) => Math.round(n.getBoundingClientRect().height)), 300, "never under 300 px");
  // On a wide screen the frame is 640 px, the two pickers sit side by side, and the same order holds.
  const desk = await ready(t, { size: DESK });
  assert.equal(await desk.locator("#stage").evaluate((n) => Math.round(n.getBoundingClientRect().height)), 640);
  const pickers = await desk.evaluate(() => ["bar", "eps"].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left), Math.round(r.right)]; }));
  assert.ok(pickers[0][0] === pickers[1][0] && pickers[0][2] < pickers[1][1], "side by side at 1280 px: " + JSON.stringify(pickers));
  const narrow = await ready(t, { size: { width: 899, height: 800 } });
  const stacked = await narrow.evaluate(() => ["bar", "eps"].map((id) => Math.round(document.getElementById(id).getBoundingClientRect().top)));
  assert.ok(stacked[1] > stacked[0], "one above the other under 900 px");
  const deskDetails = await desk.evaluate(() => [document.getElementById("stage").getBoundingClientRect().bottom, document.getElementById("details").getBoundingClientRect().top, document.getElementById("drag-switch").getBoundingClientRect().top]);
  assert.ok(deskDetails[1] - deskDetails[0] <= 12 && deskDetails[2] > deskDetails[1], "details directly under the stage at 1280 px too");
});

test("the box office picker: six options, $100 million by default, state in the address, no history entries", async (t) => {
  const page = await ready(t);
  assert.deepEqual(await page.locator("#bar option").allInnerTexts(),
    ["$25 million", "$50 million", "$100 million", "$200 million", "$500 million", "$1 billion"]);
  assert.equal(await text(page, 'label[for="bar"]'), "A hit earned at least");
  assert.equal(await bar(page), "100");
  assert.equal(await text(page, "#status"), "Showing movies that earned $100 million or more worldwide.");
  assert.equal(new URL(page.url()).search, "");
  const before = await page.evaluate(() => [history.length, document.querySelector("#regular-rows .count").textContent]);

  await page.locator("#bar").selectOption("500");
  assert.equal(await text(page, "#status"), "Showing movies that earned $500 million or more worldwide.");
  assert.equal(await text(page, "#draw-status"), "Showing cast members with 10 or more episodes and movies that earned $500 million or more worldwide.");
  assert.equal(new URL(page.url()).search, "?bar=500");
  assert.deepEqual(await page.locator(".column-head").allInnerTexts(), ["Hits at $500 million or more", "Hits at $500 million or more"]);
  assert.notEqual(await text(page, "#regular-rows .count"), before[1]);
  await shot(page, "390-light-500-million");

  await page.locator("#bar").selectOption("1000");
  assert.equal(await text(page, "#status"), "Showing movies that earned $1 billion or more worldwide.");
  assert.equal(new URL(page.url()).search, "?bar=1000");
  assert.equal(await page.evaluate(() => history.length), before[0], "replaceState only");

  await page.reload();
  await page.waitForSelector("#app:not([hidden])");
  assert.equal(await bar(page), "1000");
  assert.deepEqual(page.messages, []);
});

test("an address with a value that is not an option falls back to $100 million", async (t) => {
  for (const url of ["?bar=137", "?bar=abc", "?bar=", "?bar=-100", "?bar=1e3x"]) {
    const page = await ready(t, { url });
    assert.equal(await bar(page), "100", url);
  }
});

test("targets: pickers and buttons 48 px, links and rows 44 px, search field 48 px with 16 px text, nothing under 14 px", async (t) => {
  const page = await ready(t);
  const sizes = await page.evaluate(() => {
    const heights = (selector) => [...document.querySelectorAll(selector)].filter((n) => n.offsetParent)
      .map((n) => Math.round(n.getBoundingClientRect().height));
    const find = document.getElementById("find");
    return {
      pickers: heights("select"), buttons: heights(".plain-button"),
      rows: heights(".row summary"), castLines: heights("#shared-list .cast li"), find: heights("#find"),
      findFont: getComputedStyle(find).fontSize, pickerFont: getComputedStyle(document.getElementById("eps")).fontSize,
      tapPad: getComputedStyle(document.querySelector(".person-link"), "::before").top,
      linkPad: getComputedStyle(document.querySelector(".summary a"), "::before").top,
      smallest: Math.min(...[...document.querySelectorAll("body *")].filter((n) => n.offsetParent && n.textContent.trim())
        .map((n) => parseFloat(getComputedStyle(n).fontSize))),
      labels: [...document.querySelectorAll("#stage-labels .label")].map((n) => getComputedStyle(n).fontSize),
      gaps: (() => { const o = ["zoom-in", "zoom-out", "turn-left"].map((id) => document.getElementById(id).getBoundingClientRect());
        return [Math.round(o[1].left - o[0].right), Math.round(o[2].top - o[0].bottom)]; })(),
      widths: ["zoom-in", "zoom-out", "reset-view", "turn-left", "turn-right", "tilt-up", "tilt-down"].map((id) => Math.round(document.getElementById(id).getBoundingClientRect().width)),
    };
  });
  assert.ok(sizes.pickers.length === 3 && sizes.pickers.every((h) => h >= 48), "pickers " + sizes.pickers);
  assert.ok(sizes.buttons.length >= 11 && sizes.buttons.every((h) => h >= 48), "buttons " + sizes.buttons);
  assert.ok(sizes.widths.every((w) => w >= 80), "view buttons are at least 80 px wide: " + sizes.widths);
  assert.ok(sizes.rows.length > 5 && sizes.rows.every((h) => h >= 48), "rows");
  assert.ok(sizes.castLines.length > 0 && sizes.castLines.every((h) => h >= 44), "cast lines " + sizes.castLines);
  assert.equal(sizes.tapPad, "-11px");
  assert.equal(sizes.linkPad, "-12px");
  assert.deepEqual(sizes.find, [48]);
  assert.equal(sizes.findFont, "16px");
  assert.equal(sizes.pickerFont, "16px");
  assert.ok(sizes.smallest >= 14, "smallest text is " + sizes.smallest + " px");
  assert.ok(sizes.labels.length > 0 && sizes.labels.every((size) => size === "14px"), "labels in the drawing are 14 px");
  assert.deepEqual(sizes.gaps, [8, 8], "buttons sit 8 px apart");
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
  assert.equal(await bar(page), "50");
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

test("headings, and the links between the drawing and the lists", async (t) => {
  const page = await ready(t);
  assert.deepEqual(await page.locator("h2").allInnerTexts(), ["Cast members and their hit movies", "Regular and guest lists"]);
  assert.deepEqual(await page.locator("h3").allInnerTexts(), ["Who has the most hits", "Movies they share", "Guests"]);
  // The link to the lists is below the stage and its buttons.
  const down = page.locator(".to-lists a");
  assert.equal(await down.innerText(), "Go to the regular and guest lists");
  assert.ok(await page.evaluate(() => document.querySelector(".to-lists").getBoundingClientRect().top > document.getElementById("turn-left").getBoundingClientRect().bottom));
  assert.equal(await count(page, "#drawing a[href='#lists']:not(#note-lists):not(#draw-fallback a)"), 1);
  await down.click();
  assert.equal(new URL(page.url()).hash, "#lists");
  await page.waitForFunction(() => Math.abs(document.getElementById("lists").getBoundingClientRect().top) < 2);
  assert.equal(await text(page, "#lists > .sub"), "The Cast members with at least choice changes only the drawing. Regulars have 10 or more episodes.");
  const up = page.locator("#guests .back a");
  assert.equal(await up.innerText(), "Go to cast members and their hit movies");
  await up.click();
  assert.equal(new URL(page.url()).hash, "#drawing");
  await page.waitForFunction(() => Math.abs(document.getElementById("drawing").getBoundingClientRect().top) < 2);
  for (const id of ["guests", "connected", "most-hits", "lists", "zero"]) {
    const direct = await ready(t, { url: "#" + id });
    await direct.waitForFunction((x) => Math.abs(document.getElementById(x).getBoundingClientRect().top) < 2, id);
  }
  assert.equal(await page.locator("noscript").evaluate((n) => n.textContent), '<p class="notice">Turn on JavaScript to see the cast lists and the drawing that joins cast members to movies.</p>');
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

test("search sits between the details and the lists, filters all three lists, and links to where the matches are", async (t) => {
  const page = await ready(t);
  assert.equal(await text(page, 'label[for="find"]'), "Find a character, actor or movie");
  assert.equal(await page.locator("#find").getAttribute("placeholder"), null);
  assert.equal(await page.locator("#find").inputValue(), "");
  const tops = await page.evaluate(() => ["#stage", "#details", "#find", "#shared-only", "#lists", "#most-hits"].map((q) => document.querySelector(q).getBoundingClientRect().top));
  assert.deepEqual(tops, [...tops].sort((a, b) => a - b), "drawing, details, search, the shared-only switch, lists");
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

  // A movie's title finds the cast members whose hit it is, and the movie itself among the shared ones.
  await page.locator("#find").fill("thor: love");
  assert.deepEqual(await page.locator("#regular-rows .row .lead-name").allInnerTexts(), ["Sookie St. James", "Kirk Gleason, Mick"]);
  assert.deepEqual(await page.locator("#shared-list .movie .title").allInnerTexts(), ["Thor: Love and Thunder, 2022"]);
  assert.match(await text(page, "#find-status"), /^Matches: 2 regulars, 1 shared movie, \d+ guests?\.$/);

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
  await page.locator("#find").pressSequentially("gil");
  await page.locator("#regular-rows summary").first().click();
  await page.locator("#zoom-in").click();
  await page.locator("#turn-left").click();
  await page.locator("#drag-switch").click();
  await page.locator("#shared-only").click();
  assert.equal(await page.evaluate(() => window.replaced), 0, "typing, opening a row, turning and zooming do not touch the address");
  await page.locator("#bar").selectOption("500");
  await page.locator("#bar").selectOption("500");
  assert.equal(await page.evaluate(() => window.replaced), 1);
  assert.doesNotMatch(page.url(), /cam|zoom|turn|tilt/, "the view is never in the address");

  const refusing = () => { history.replaceState = () => { throw new DOMException("too many calls", "SecurityError"); }; };
  const strict = await ready(t, { url: "?guests=1", init: refusing });
  await strict.locator("#bar").selectOption("200");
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
    assert.equal(await bar(page), "500");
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
    lastInApp: n === document.getElementById("lists").lastElementChild && document.getElementById("lists") === document.getElementById("app").lastElementChild }));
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
  const lastDay = await ready(t, { now: PULL_TIME + 180 * DAY, stage: false });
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
  const page = await ready(t, { size: DESK, replace: { "data/cast.js": (body) => body.replace(/"name":"[^"]*"/g, '"name":"' + hostile + '"').replace(/"title":"[^"]*"/g, '"title":"' + hostile + '"') } });
  await page.locator("#include-guests").click();
  await page.locator("#unknown-summary").click();
  await page.waitForFunction(() => document.querySelectorAll("#unknown-list .movie").length > 0);
  await page.locator("#regular-rows summary").first().click();
  assert.equal(await page.title(), "Where the Gilmore Girls cast went");
  assert.equal(await count(page, "#app img, #app script, #app [onerror]"), 0);
  assert.match(await text(page, "#regular-rows .other-name"), /^<img src=x onerror=/);
  assert.match(await page.locator("#shared-list .person-link").first().getAttribute("aria-label"), /, go to their hits$/);
  // The picker and the details carry the same strings as text too.
  await page.locator("#go-to").selectOption({ index: 1 });
  assert.match(await text(page, "#details-body .card-line"), /^<img src=x onerror=/);
  assert.match(await text(page, "#details-body .card-list .text-button"), /^<img src=x onerror=/);
  assert.ok(await count(page, "#go-to option") > 1);
  assert.equal(await count(page, "#app img, #app script, #app [onerror], #app [class*='<'], #app [id*='<']"), 0);
  assert.equal(await page.title(), "Where the Gilmore Girls cast went");
  assert.deepEqual(page.messages, []);

  // And the drawing's labels: a title that is markup shows as its letters, and makes no element.
  const marked = await ready(t, { size: DESK, replace: { "data/cast.js": (body) => body.replace(/"title":"[^"]*"/g, '"title":"\\u003cb\\u003ebold\\u003c/b\\u003e \\u003ci\\u003e"') } });
  const labels = await marked.locator("#stage-labels .label").allInnerTexts();
  assert.ok(labels.filter((label) => /^<b>bold<\/b>\s<i>, \d{4}$/.test(label)).length > 5, labels.slice(0, 3).join(" | "));
  assert.equal(await count(marked, "#stage-labels b, #stage-labels i, #stage-labels :not(div):not(span)"), 0);
  assert.deepEqual(marked.messages, []);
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
  const order = (p) => p.evaluate(() => [...document.querySelectorAll("h1, h2, h3, select, #draw-status, #stage, #drag-switch, #turn-left, .key, #details, #status, .row, #zero, #unknown, #find, #shared-only, #include-guests, .movie, footer")]
    .map((n) => ({ name: n.id || n.textContent.slice(0, 20), top: n.getBoundingClientRect().top + window.scrollY }))
    .sort((a, b) => a.top - b.top).map((x) => x.name));
  assert.deepEqual(await order(page), await order(await ready(t)));
  // On a wide screen the stage is 880 by 640 px, wider than the column of text and centered on it.
  assert.deepEqual(await page.locator("#stage").evaluate((n) => { const r = n.getBoundingClientRect(); return [r.width, r.height, r.left + r.width / 2]; }), [880, 640, 640]);
  for (const width of [900, 959, 960, 1000]) {
    const narrow = await ready(t, { size: { width, height: 800 } });
    assert.equal(await noSideScroll(narrow), true, width + " px");
    assert.equal(await narrow.locator("#stage").evaluate((n) => n.getBoundingClientRect().width), width < 960 ? 688 : 880, width + " px");
  }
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
      const style = getComputedStyle(n);
      return { key: n.id || n.className || n.tagName, last: n.matches("footer a"),
        ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2 };
    });
    seen.add(at.key);
    if (!at.ring) { ringless += 1; }
    if (at.last) { break; }
  }
  assert.ok(stops > 50 && stops < 200, "reached the footer link after " + stops + " stops");
  for (const key of ["bar", "eps", "stage", "go-to", "drag-switch", "titles-switch", "zoom-in", "zoom-out", "reset-view", "turn-left", "turn-right", "tilt-up",
    "tilt-down", "find", "shared-only", "SUMMARY", "zero-lower", "include-guests", "person-link", "guests-more", "unknown-summary"]) {
    assert.ok(seen.has(key), key + " reached by Tab; saw " + [...seen].join(", "));
  }
  assert.equal(ringless, 0, "every focused control shows a ring");
  await page.locator("#regular-rows summary").first().focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#regular-rows .row").first().evaluate((n) => n.open), true);
});

// ====================================================================== the drawing

const HINT = {
  touchOff: "Dragging scrolls the page. Use Zoom in and Zoom out to zoom the drawing. Select a cast member or movie for details.",
  touchOn: "Drag to turn the view. Pinch to zoom. Select a cast member or movie for details.",
  mouseOff: "Drag to turn the view. Hold Control or Command and scroll to zoom. Select a cast member or movie for details.",
  mouseOn: "Drag to turn the view. Scroll to zoom. Select a cast member or movie for details.",
  stopped: "The drawing stopped. Select Try again to draw it again. If it stops again, reload the page.",
  stoppedForGood: "The drawing stopped. Reload the page to draw it again. The lists below still work.",
};

test("the drawing appears: cast members and movies in an orthographic view, with its words around it", async (t) => {
  for (const size of [PHONE, DESK]) {
    const page = await ready(t, { size });
    const now = await inspect(page);
    const data = await page.evaluate(() => {
      const cast = window.GILMORE_CAST;
      const regulars = new Set(cast.people.filter((p) => p.episodes >= 10).map((p) => p.id));
      const hits = cast.movies.filter((m) => m.revenue >= 1e8 && m.cast.some(([id]) => regulars.has(id)));
      const withHit = new Set(hits.flatMap((m) => m.cast.map(([id]) => id).filter((id) => regulars.has(id))));
      return { people: withHit.size, movies: hits.length, regulars: regulars.size,
        shared: hits.filter((m) => m.cast.filter(([id]) => regulars.has(id)).length >= 2).length,
        lines: hits.reduce((sum, m) => sum + m.cast.filter(([id]) => regulars.has(id)).length, 0) };
    });
    assert.equal(now.camera, "OrthographicCamera", "no perspective: a body is the same size at any depth");
    assert.deepEqual([now.turn, now.tilt, now.zoom], [0, 20, 1], "the starting view");
    assert.equal(now.bodies.filter((b) => b.kind === "p").length, data.people);
    assert.equal(now.bodies.filter((b) => b.kind === "m" && !b.hollow).length, data.movies);
    assert.equal(now.lines, data.lines);
    assert.equal(await text(page, "#drawing-heading"), "Cast members and their hit movies");
    assert.equal(await text(page, "#draw-status"), "Showing cast members with 10 or more episodes and movies that earned $100 million or more worldwide.");
    assert.equal(await text(page, "#draw-summary"), `${data.people} cast members and ${data.movies} movies. ${data.shared} movies have two or more cast members.`);
    assert.equal(await page.locator("#draw-describe").evaluate((n) => n.textContent), `A drawing of ${data.people} cast members and ${data.movies} movies, with a line from each movie to every cast member in it. ${data.shared} movies have two or more cast members. The lists have the same information.`);
    assert.equal(await page.locator("#draw-describe").isHidden(), true, "the long sentence is the screen reader's description only");
    // The cast members left out are regulars here, and the lists name them in one group: the link goes there.
    assert.equal(await text(page, "#draw-extra"), `${data.regulars - data.people} cast members have no hit at $100 million.`);
    assert.equal(await text(page, "#draw-no-hit"), "Go to cast members with no hit");
    assert.equal(await page.locator("#draw-no-hit").getAttribute("href"), "#zero");
    assert.equal(await count(page, "#zero-list li"), data.regulars - data.people);
    // Every body is inside the stage with the 16 px margin, and every label is whole, inside it, and clear of the others.
    checkLabels(now, size.width + " px");
    const edge = await page.locator("#stage-view").boundingBox();
    for (const b of now.bodies) {
      assert.ok(b.x >= 16 && b.y >= 16 && b.x <= edge.width - 16 && b.y <= edge.height - 16, b.key + " at " + b.x + "," + b.y);
    }
    const labels = await page.locator("#stage-labels .label").evaluateAll((nodes) => nodes.map((n) => {
      const r = n.getBoundingClientRect(), stage = n.parentElement.getBoundingClientRect();
      return { l: r.left - stage.left, t: r.top - stage.top, r: r.right - stage.left, b: r.bottom - stage.top, text: n.innerText,
        cut: n.scrollWidth > n.clientWidth + 1, lines: n.children.length };
    }));
    assert.ok(labels.length > 0 && labels.length <= 150);
    assert.equal(labels.length, now.bodies.filter((b) => b.labelled).length);
    for (const a of labels) {
      assert.ok(a.l >= 0 && a.t >= 0 && a.r <= edge.width && a.b <= edge.height && !a.cut && a.lines <= (/, \$[\d.]+ (million|billion)$/.test(a.text.replace(/\n/g, " ")) ? 3 : 2), "label inside the stage: " + a.text);
      for (const b of labels) {
        if (a !== b) { assert.ok(a.r <= b.l + 0.5 || b.r <= a.l + 0.5 || a.b <= b.t + 0.5 || b.b <= a.t + 0.5, a.text + " over " + b.text); }
      }
    }
    assert.equal(await noSideScroll(page), true);
    assert.deepEqual(page.messages, []);
    await shot(page, size.width + "-drawing");
  }
});

test("the drawing is the same on every load", async (t) => {
  for (const size of [PHONE, DESK]) {
    const first = await inspect(await ready(t, { size }));
    const second = await inspect(await ready(t, { size }));
    assert.deepEqual(second.bodies, first.bodies);
    assert.deepEqual(second.labels, first.labels, "the labels too");
    assert.ok(first.bodies.length > 50);
  }
});

test("what assistive technology gets: a named group with the summary as its description; the picture itself is hidden", async (t) => {
  const page = await ready(t);
  const stage = page.locator("#stage");
  assert.equal(await stage.getAttribute("role"), "group");
  assert.equal(await stage.getAttribute("tabindex"), "0");
  assert.equal(await stage.getAttribute("aria-label"), "Cast members and the movies they appeared in");
  assert.equal(await stage.getAttribute("aria-describedby"), "draw-describe draw-keys");
  assert.equal(await page.locator("#draw-keys").evaluate((n) => n.textContent), "Arrow keys turn the view. Plus and minus zoom. Escape closes details.");
  assert.equal(await page.locator("#draw-keys").isHidden(), true);
  assert.equal(await page.locator("#stage canvas").getAttribute("aria-hidden"), "true");
  assert.equal(await page.locator("#stage-labels").getAttribute("aria-hidden"), "true");
  assert.equal(await page.locator("#details-body").getAttribute("aria-live"), "polite");
  assert.equal(await page.locator("#draw-status").getAttribute("role"), "status");
  assert.equal(await count(page, "#stage canvas"), 1);
});

test("size: a movie's disc area is in proportion to its box office, and the key's circles are the drawing's own scale", async (t) => {
  for (const [size, rMax] of [[PHONE, 24], [DESK, 32]]) {
    const page = await ready(t, { size, url: "?bar=25" });
    const now = await inspect(page);
    const revenue = await page.evaluate(() => Object.fromEntries(window.GILMORE_CAST.movies.map((m) => ["m" + m.id, m.revenue])));
    const largest = Math.max(...Object.values(revenue));
    const movies = now.bodies.filter((b) => b.kind === "m");
    assert.ok(movies.length > 100);
    for (const b of movies) {
      const expected = rMax * now.scale * Math.sqrt(revenue[b.key] / largest);
      assert.ok(Math.abs(b.r - expected) <= 0.006, b.key + ": " + b.r + " px, expected " + expected.toFixed(2));
    }
    const top = movies.reduce((a, b) => (a.r > b.r ? a : b));
    assert.equal(revenue[top.key], largest);
    assert.ok(top.r <= rMax + 0.01, "the largest movie is " + top.r + " px in radius at the starting view");
    const smallest = movies.reduce((a, b) => (a.r < b.r ? a : b));
    assert.ok(smallest.r < rMax * Math.sqrt(26e6 / largest) * now.scale + 0.2, "no floor: the smallest is " + smallest.r + " px");
    // The key: three circles whose width is the diameter of a movie of that amount.
    assert.equal(await page.locator(".key").getAttribute("aria-label"), "Key");
    assert.deepEqual(await page.locator(".key-marks li").allInnerTexts(), ["Cast member", "Movie", "Movie that earned under $25 million"]);
    assert.equal(await text(page, ".key-caption"), "Movie circle size is worldwide box office");
    assert.deepEqual(await page.locator(".key-sizes li").allInnerTexts(), ["$100 million", "$500 million", "$2 billion"]);
    const discs = await page.locator(".key-sizes .disc").evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().width));
    [100e6, 500e6, 2e9].forEach((amount, i) => {
      assert.ok(Math.abs(discs[i] - 2 * rMax * now.scale * Math.sqrt(amount / largest)) <= 0.02, "key disc " + i + " is " + discs[i]);
    });
    assert.ok(Math.abs((discs[1] * discs[1]) / (discs[0] * discs[0]) - 5) < 0.1, "five times the box office is five times the area");
    assert.deepEqual(await page.locator(".key p").allInnerTexts(), [
      "A line joins each movie to every cast member in it.",
      "Movie circle size is worldwide box office",
      "The three circles match the drawing after Reset view. Every cast member is drawn the same size.",
      "Billing is the place in the movie's cast list on The Movie Database, not the size of the part."]);
    // Cubes are one size; zoom scales everything alike and leaves the key as it was.
    assert.equal(new Set(now.bodies.filter((b) => b.kind === "p").map((b) => b.r)).size, 1);
    await page.locator("#zoom-in").click();
    const zoomed = await settled(page);
    const again = zoomed.bodies.find((b) => b.key === top.key);
    assert.ok(Math.abs(again.r / top.r - 1.5) < 0.01);
    assert.deepEqual(await page.locator(".key-sizes .disc").evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().width)), discs);
  }
});

/* How wide each of these discs is drawn, in px, read from a still of the canvas (the labels and rings
 * are taken off for the still). From each center, outward both ways along (ax, ay), to where the
 * background's color begins. The still is read on a blank page of the test's own, never by the page. */
async function drawnWidths(page, discs) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await settled(page);
  await page.locator("#stage-labels").evaluate((n) => { n.hidden = true; });
  const png = await page.locator("#stage canvas").screenshot();
  await page.locator("#stage-labels").evaluate((n) => { n.hidden = false; });
  const probe = await page.context().newPage();
  const widths = await probe.evaluate(async ([still, wanted]) => {
    const image = new Image();
    image.src = "data:image/png;base64," + still;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const pen = canvas.getContext("2d");
    pen.drawImage(image, 0, 0);
    const data = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    const color = (x, y) => { const i = (Math.round(y) * canvas.width + Math.round(x)) * 4; return [data[i], data[i + 1], data[i + 2]]; };
    const ground = color(3, 3);
    const drawn = (x, y) => { const c = color(x, y); return Math.hypot(c[0] - ground[0], c[1] - ground[1], c[2] - ground[2]) > 30; };
    return wanted.map((disc) => {
      const reach = (way) => { let t = 0; while (t < 300 && drawn(disc.x + way * t * disc.ax, disc.y + way * t * disc.ay)) { t += 0.25; } return t; };
      return reach(1) + reach(-1);
    });
  }, [png.toString("base64"), discs]);
  await probe.close();
  return widths;
}

test("size, as drawn: each movie's width in the picture's own pixels is twice R_max times the square root of its box office over the largest", async (t) => {
  // $1 billion and 100 episodes: a few large movies standing apart, each with one line to its cast member.
  for (const [size, rMax] of [[DESK, 32], [PHONE, 24]]) {
    const page = await ready(t, { size, url: "?bar=1000&eps=100" });
    const now = await settled(page);
    const data = await page.evaluate(() => ({ largest: Math.max(...window.GILMORE_CAST.movies.map((m) => m.revenue || 0)),
      movies: Object.fromEntries(window.GILMORE_CAST.movies.map((m) => ["m" + m.id, { revenue: m.revenue, cast: m.cast.map(([who]) => "p" + who) }])) }));
    const movies = now.bodies.filter((b) => b.kind === "m");
    assert.ok(movies.length >= 2, movies.length + " movies drawn");
    const discs = movies.map((movie) => {
      // Measured across the movie's line to its cast member, so the line adds nothing to the width.
      const cube = now.bodies.find((b) => b.kind === "p" && data.movies[movie.key].cast.includes(b.key));
      const far = Math.hypot(cube.x - movie.x, cube.y - movie.y);
      return { x: movie.x, y: movie.y, ax: -(cube.y - movie.y) / far, ay: (cube.x - movie.x) / far };
    });
    const widths = await drawnWidths(page, discs);
    movies.forEach((movie, at) => {
      const expected = 2 * rMax * now.scale * Math.sqrt(data.movies[movie.key].revenue / data.largest);
      assert.ok(expected > 20, movie.key + " is large enough to measure: " + expected.toFixed(1) + " px");
      assert.ok(Math.abs(widths[at] - expected) <= 2.5, movie.key + " at " + size.width + " px is drawn " + widths[at] + " px wide; its box office says " + expected.toFixed(2));
    });
    // Zoomed, the drawn width follows.
    await page.locator("#zoom-in").click();
    const closer = await settled(page);
    const again = closer.bodies.filter((b) => b.kind === "m");
    const edge = await page.locator("#stage-view").boundingBox();
    const whole = again.map((movie, at) => ({ movie, at })).filter(({ movie }) => movie.x - movie.r > 4 && movie.y - movie.r > 4 && movie.x + movie.r < edge.width - 4 && movie.y + movie.r < edge.height - 4);
    const zoomedWidths = await drawnWidths(page, whole.map(({ movie, at }) => ({ x: movie.x, y: movie.y, ax: discs[at].ax, ay: discs[at].ay })));
    whole.forEach(({ movie }, k) => {
      const expected = 2 * rMax * closer.scale * Math.sqrt(data.movies[movie.key].revenue / data.largest);
      assert.ok(Math.abs(zoomedWidths[k] - expected) <= 3, movie.key + " zoomed is drawn " + zoomedWidths[k] + " px wide; expected " + expected.toFixed(2));
    });
    assert.deepEqual(page.messages, []);
  }
});

test("a rotated phone or a resized window lays the drawing out again and keeps the reader's turn, tilt and zoom", async (t) => {
  const page = await ready(t, { size: PHONE });
  await page.locator("#go-to").selectOption(String(await idOf(page, "Sean Gunn")));
  await page.locator("#turn-right").click({ force: true });
  await page.locator("#turn-right").click({ force: true });
  await page.locator("#tilt-up").click({ force: true });
  await page.locator("#zoom-in").click({ force: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  const before = await settled(page);
  const boxBefore = await page.locator("#stage-view").boundingBox();
  assert.deepEqual([before.turn, before.tilt, before.zoom], [-30, 30, 1.5]);

  await page.setViewportSize({ width: 844, height: 390 });       // the phone on its side
  await page.waitForFunction((width) => document.getElementById("stage-view").getBoundingClientRect().width !== width, boxBefore.width);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  const after = await settled(page);
  const boxAfter = await page.locator("#stage-view").boundingBox();
  assert.notDeepEqual([boxAfter.width, boxAfter.height], [boxBefore.width, boxBefore.height], "the stage changed size");
  assert.deepEqual([after.turn, after.tilt, after.zoom], [before.turn, before.tilt, before.zoom], "turn, tilt and zoom are the reader's");
  const kirkKey = "p" + (await idOf(page, "Sean Gunn"));
  assert.equal(new URL(page.url()).hash, "#" + kirkKey, "the selection stays");
  const kirk = after.bodies.find((b) => b.key === kirkKey);
  assert.ok(Math.abs(kirk.x - boxAfter.width / 2) < 1 && Math.abs(kirk.y - boxAfter.height / 2) < 1, "and stays in the middle: " + kirk.x + "," + kirk.y);
  assert.equal(await noSideScroll(page), true);
  assert.deepEqual(page.messages, []);
});

test("a selection that a choice removes leaves the address too", async (t) => {
  // A guest with a hit, drawn at 1 episode or more and not at 10.
  const page = await ready(t, { size: DESK, url: "?eps=1" });
  const guest = await page.evaluate(() => {
    const drawn = new Set(window.GilmoreCastPage.inspect().bodies.map((b) => b.key));
    return window.GILMORE_CAST.people.filter((p) => p.episodes < 10 && drawn.has("p" + p.id))[0].id;
  });
  await page.locator("#go-to").selectOption(String(guest));
  await settled(page);
  assert.equal(new URL(page.url()).hash, "#p" + guest);
  assert.equal(await page.locator("#close-details").isVisible(), true);
  await page.locator("#eps").selectOption("10");
  await settled(page);
  assert.equal(await text(page, "#details-body"), "", "the details clear");
  assert.equal(new URL(page.url()).hash, "", "and the address no longer names them");
  assert.equal(new URL(page.url()).search, "");
  // The same when the shared-only switch removes the selection.
  const lone = await page.evaluate(() => {
    const drawn = new Set(window.GilmoreCastPage.inspect().bodies.map((b) => b.key));
    const shared = new Set();
    window.GILMORE_CAST.movies.forEach((m) => { if (m.revenue >= 1e8 && m.cast.filter(([who]) => drawn.has("p" + who)).length >= 2) { m.cast.forEach(([who]) => shared.add(who)); } });
    return window.GILMORE_CAST.people.filter((p) => drawn.has("p" + p.id) && !shared.has(p.id))[0].id;
  });
  await page.locator("#go-to").selectOption(String(lone));
  await settled(page);
  assert.equal(new URL(page.url()).hash, "#p" + lone);
  await page.locator("#shared-only").click();
  await settled(page);
  assert.equal(new URL(page.url()).hash, "");
  assert.deepEqual(page.messages, []);
});

test("a tap selects the body under it and fills the details; the view does not move; Close details clears it", async (t) => {
  const page = await ready(t, { size: DESK });
  if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
  assert.equal(await text(page, "#details-body"), "");
  assert.equal(await page.locator("#close-details").isHidden(), true);
  assert.equal(await text(page, 'label[for="go-to"]'), "Show a cast member");
  assert.equal(await page.locator("#go-to").inputValue(), "", "nothing is chosen for the reader");
  assert.equal(await page.locator("#go-to option").first().innerText(), "No cast member selected");
  const kirk = await idOf(page, "Sean Gunn");
  const before = await inspect(page);
  const after = await tapBody(page, "p" + kirk);
  assert.deepEqual([after.turn, after.tilt, after.zoom], [before.turn, before.tilt, before.zoom]);
  assert.deepEqual(after.bodies.find((b) => b.key === "p" + kirk).x, before.bodies.find((b) => b.key === "p" + kirk).x, "a tap never moves the view");
  assert.equal(new URL(page.url()).hash, "#p" + kirk);

  assert.equal(await text(page, "#details-body .card-name"), "Kirk Gleason, Mick");
  // What was picked is named in the first line directly under the stage, above the buttons and the key.
  const where = await page.evaluate(() => { const top = (q) => document.querySelector(q).getBoundingClientRect().top;
    return { stageEnd: document.getElementById("stage").getBoundingClientRect().bottom, name: top("#details-body .card-name"), buttons: top("#drag-switch"), key: top(".key"),
      first: document.getElementById("details-body").firstElementChild.className }; });
  assert.ok(where.name - where.stageEnd <= 16 && where.name < where.buttons && where.buttons < where.key && where.first === "card-name", JSON.stringify(where));
  assert.deepEqual(await page.locator("#details-body > p").allInnerTexts(), ["Kirk Gleason, Mick", "Sean Gunn", `139 episodes ${DOT} 9 hits`,
    "The Wolf of Wall Street"].slice(0, 3).concat(await page.locator("#details-body .under").allInnerTexts()));
  const lines = await page.locator("#details-body .card-list li").allInnerTexts();
  assert.equal(lines.length, 9);
  assert.equal(lines[0].replace(/\s+/g, " "), `Avengers: Endgame, 2019 ${DOT} $2.9 billion ${DOT} Billed 40th`);
  assert.equal(await page.locator("#details-body .text-button").first().getAttribute("aria-label"), "Avengers: Endgame, 2019, show its cast members");
  assert.equal(await page.locator("#go-to").inputValue(), String(kirk));
  assert.equal(await page.locator("#close-details").innerText(), "Close details");
  // Rings: 3 px on the selection, 2 px on each of his nine movies; they all carry a label.
  const rings = await page.locator("#stage-labels .ring:not([hidden])").evaluateAll((nodes) => nodes.map((n) => [n.className, getComputedStyle(n).borderTopWidth]));
  assert.deepEqual(rings.filter(([name]) => name === "ring picked"), [["ring picked", "3px"]]);
  assert.equal(rings.filter(([name, width]) => name === "ring near" && width === "2px").length, 9);
  const shown = new Set(after.bodies.filter((b) => b.labelled).map((b) => b.key));
  assert.ok(shown.has("p" + kirk));
  await shot(page, "1280-kirk-selected");

  // A movie's title in the details selects the movie; the cast members in it are buttons back.
  const thor = await movieId(page, "Thor: Love and Thunder");
  await page.locator("#details-body .text-button", { hasText: "Thor: Love and Thunder, 2022" }).click();
  assert.equal(new URL(page.url()).hash, "#m" + thor);
  assert.deepEqual(await page.locator("#details-body > p").allInnerTexts(), ["Thor: Love and Thunder, 2022", "$761 million worldwide", "2 cast members"]);
  const cast = page.locator("#details-body .card-list li");
  assert.equal(await cast.count(), 2);
  const sookie = cast.filter({ hasText: "Sookie St. James" });
  assert.equal(await sookie.locator(".text-button").innerText(), "Sookie St. James");
  assert.equal(await sookie.locator(".text-button").getAttribute("aria-label"), "Sookie St. James, show their movies");
  assert.equal(await sookie.locator(".cast-detail").innerText(), `Melissa McCarthy ${DOT} 154 episodes ${DOT} Billed 23rd`);
  assert.equal(await page.locator("#go-to").inputValue(), "");
  // Chosen from the details, so the drawing brings it to the middle of the stage.
  const centered = await settled(page);
  const edge = await page.locator("#stage-view").boundingBox();
  const at = centered.bodies.find((b) => b.key === "m" + thor);
  assert.ok(Math.abs(at.x - edge.width / 2) < 1 && Math.abs(at.y - edge.height / 2) < 1, "Thor is at " + at.x + "," + at.y);
  assert.equal(await count(page, "#stage-labels .ring.near:not([hidden])"), 2);
  await cast.filter({ hasText: "Kirk Gleason" }).locator(".text-button").click();
  assert.equal(await text(page, "#details-body .card-name"), "Kirk Gleason, Mick");

  // The picker reaches a cast member without a precise tap.
  const rory = await idOf(page, "Alexis Bledel");
  await page.locator("#go-to").selectOption(String(rory));
  assert.equal(new URL(page.url()).hash, "#p" + rory);
  assert.deepEqual(await page.locator("#details-body > p").allInnerTexts(), ["Rory Gilmore", "Alexis Bledel", `157 episodes ${DOT} 1 hit`,
    "The Sisterhood of the Traveling Pants 2, 2008, earned $44 million, under $100 million.",
    "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million."]);
  // The movie the request named is drawn hollow beside her, with no line, and can be selected.
  const hollow = (await inspect(page)).bodies.filter((b) => b.hollow);
  assert.equal(hollow.length, 1);
  await page.locator("#reset-view").click();
  await tapBody(page, hollow[0].key);
  assert.deepEqual(await page.locator("#details-body > p").allInnerTexts(), ["The Sisterhood of the Traveling Pants, 2005", "$39 million worldwide", "1 cast member",
    "The Sisterhood of the Traveling Pants, 2005, earned $39 million, under $100 million."]);

  await page.locator("#close-details").click();
  assert.equal(await text(page, "#details-body"), "");
  assert.equal(new URL(page.url()).hash, "");
  await settled(page);
  assert.equal(await count(page, "#stage-labels .ring:not([hidden])"), 0);
  // A tap on empty space clears too.
  await tapBody(page, "p" + kirk);
  assert.equal(await page.locator("#close-details").isVisible(), true);
  const view = await page.locator("#stage-view").boundingBox();
  await page.mouse.click(view.x + 3, view.y + 3);
  assert.equal(await text(page, "#details-body"), "");
  // The stage keeps its width whatever is selected.
  await page.locator("#go-to").selectOption(String(await idOf(page, "Melissa McCarthy")));
  assert.equal(await page.locator("#stage").evaluate((n) => n.getBoundingClientRect().width), 880);
  assert.deepEqual(page.messages, []);
});

test("a second tap on the same spot selects the next body within reach; a tap that jitters a little does not turn the view", async (t) => {
  const page = await ready(t, { size: DESK });
  const now = await inspect(page);
  const edge = await page.locator("#stage-view").boundingBox();
  // A spot with two or more bodies within 22 px and no label over it.
  const onLabel = (x, y) => now.labels.some((l) => x >= l.left && x <= l.left + l.w && y >= l.top && y <= l.top + l.h);
  const near = (x, y) => now.bodies.filter((b) => Math.hypot(b.x - x, b.y - y) <= Math.max(22, b.kind === "p" ? Math.max(b.rx, b.ry) : b.r))
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  let spot = null;
  for (const a of now.bodies) {
    for (const b of now.bodies) {
      const x = (a.x + b.x) / 2 + 1.5, y = (a.y + b.y) / 2;
      if (a !== b && !spot && Math.hypot(a.x - b.x, a.y - b.y) < 30 && !onLabel(x, y) && near(x, y).length >= 2 &&
          Math.abs(Math.hypot(near(x, y)[0].x - x, near(x, y)[0].y - y) - Math.hypot(near(x, y)[1].x - x, near(x, y)[1].y - y)) > 1) { spot = { x, y }; }
    }
  }
  assert.ok(spot, "two bodies close together");
  const order = near(spot.x, spot.y).map((b) => b.key);
  const tap = async (dx = 0) => { await page.mouse.click(edge.x + spot.x + dx, edge.y + spot.y); await settled(page); return new URL(page.url()).hash.slice(1); };
  assert.equal(await tap(), order[0], "the nearest first");
  assert.equal(await tap(), order[1], "then the next");
  if (order.length === 2) { assert.equal(await tap(), order[0], "and round again"); }
  // Somewhere else: on a body far from that spot, with no label over it, that is the nearest there.
  const fresh = await settled(page);
  const covered = (b) => fresh.labels.some((l) => b.x >= l.left && b.x <= l.left + l.w && b.y >= l.top && b.y <= l.top + l.h);
  const far = fresh.bodies.find((b) => Math.hypot(b.x - spot.x, b.y - spot.y) > 80 && !covered(b) && b.x > 0 && b.y > 0 && b.x < edge.width && b.y < edge.height &&
    fresh.bodies.every((other) => other === b || Math.hypot(other.x - b.x, other.y - b.y) > 2));
  await page.mouse.click(edge.x + far.x, edge.y + far.y);
  await settled(page);
  assert.equal(new URL(page.url()).hash.slice(1), far.key, "a tap somewhere else starts over with the nearest body there");

  // A press that moves under the tap slop on its way up selects, and leaves the view exactly where it was.
  const before = await settled(page);
  const cube = before.bodies.find((b) => b.kind === "p");
  await page.mouse.move(edge.x + cube.x, edge.y + cube.y);
  await page.mouse.down();
  await page.mouse.move(edge.x + cube.x + 5, edge.y + cube.y + 3, { steps: 3 });
  await page.mouse.up();
  const after = await settled(page);
  assert.equal(new URL(page.url()).hash, "#" + cube.key);
  assert.deepEqual([after.turn, after.tilt, after.zoom], [before.turn, before.tilt, before.zoom], "a tap is not a turn");
  assert.deepEqual(after.bodies.map((b) => [b.x, b.y]), before.bodies.map((b) => [b.x, b.y]));
  assert.deepEqual(page.messages, []);
});

const HERS_ON_STAGE_ZOOMED = 9;           // of her 14, on the stage after three presses of Zoom in on her
const SOOKIE_TITLED_WHEN_SELECTED = { 390: 0, 1280: 11 };   // of her 14 movies, at the starting view with her selected, as built
const TITLES_AT_1280 = 45;                // movie titles at the starting view at 1280 px, as built; half of the 75 drawn is 38
const TITLES_WITH_SWITCH = { 390: 17, 1280: 52 };          // with "Show movie titles" on, as built

test("names and titles at the starting view: every cast member named at 390 and 1280 px; over half the movies titled at 1280 px; no title over another movie; the largest movie carries its amount", async (t) => {
  for (const size of [PHONE, DESK]) {
    const page = await ready(t, { size });
    if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
    const now = await inspect(page);
    const counts = checkLabels(now, size.width + " px");
    assert.deepEqual([counts.named, counts.cubes], [26, 26], "every cast member is named at " + size.width + " px");
    assert.equal(counts.movies, 75);
    assert.equal(counts.largestOverMovie, 0, "the largest movie's label lies over no other movie at " + size.width + " px");
    if (size === DESK) {
      assert.ok(counts.titled >= TITLES_AT_1280 && counts.titled >= 38, counts.titled + " of 75 movies titled at 1280 px");
      assert.equal(now.zoom === 1 && now.scale === 1, true, "at full size");
    } else {
      assert.ok(counts.titled >= 1, counts.titled + " of 75 movies titled at 390 px");
    }
    assert.equal(hiddenNow(now), 0, "no body starts out hidden at " + size.width + " px");
    // The largest movie on show carries its amount, so size can be read on the stage.
    const labels = (await page.locator("#stage-labels .label").allInnerTexts()).map((label) => label.replace(/\s+/g, " "));
    assert.ok(labels.includes("Avengers: Endgame, $2.9 billion"), "the largest movie's label at " + size.width + " px");
    assert.equal(labels.filter((label) => /\$/.test(label)).length, 1, "and only that one carries an amount");
    // Names are bold, titles are not, and both carry an outline in the surface color so they read over a movie.
    const look = await page.locator("#stage-labels .label").evaluateAll((nodes) => nodes.map((n) => {
      const style = getComputedStyle(n);
      return [style.fontWeight, style.webkitTextStrokeWidth, style.paintOrder, style.fontSize];
    }));
    assert.equal(look.filter(([weight]) => weight === "700").length, 26);
    assert.ok(look.every(([, stroke, order, font]) => stroke === "3px" && /^stroke/.test(order) && font === "14px"));
    assert.deepEqual(page.messages, []);
  }
});

test("the label rules hold when the view is turned, tilted and zoomed: nothing over a cube's real outline, every label within 4 px of its body", async (t) => {
  for (const size of [PHONE, DESK]) {
    const page = await ready(t, { size });
    const press = async (id, times) => { for (let i = 0; i < times; i++) { await page.locator("#" + id).click({ force: true }); } await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(80); return settled(page); };
    const views = [];
    views.push(["turned 30 degrees", await press("turn-right", 2)]);
    views.push(["and tilted to 70", await press("tilt-up", 5)]);
    views.push(["turned 45 more", await press("turn-right", 3)]);
    views.push(["tilted to 40 below level", await press("tilt-down", 11)]);
    views.push(["zoomed in twice", await press("zoom-in", 2)]);
    views.push(["a quarter turn the other way", await press("turn-left", 11)]);
    for (const [name, now] of views) {
      assert.ok(now.labels.length > 0, name);
      checkLabels(now, size.width + " px, " + name + " (turn " + now.turn + ", tilt " + now.tilt + ", zoom " + now.zoom + ")");
    }
    assert.deepEqual(views.map(([, now]) => [Math.abs(now.turn), now.tilt]), [[30, 20], [30, 70], [75, 70], [75, -40], [75, -40], [90, -40]]);
    assert.deepEqual(page.messages, []);
  }
});

test("Show movie titles: on, titles are placed before names; the selected cast member is still named", async (t) => {
  const reached = {};
  for (const size of [PHONE, DESK]) {
    const page = await ready(t, { size });
    if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
    const toggle = page.locator("#titles-switch");
    assert.equal(await toggle.innerText(), "Show movie titles");
    assert.equal(await toggle.getAttribute("aria-pressed"), "false", "off on every load");
    const off = checkLabels(await inspect(page), size.width + " px, switch off");
    await toggle.click();
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    assert.equal(await toggle.innerText(), "Show movie titles", "the label never changes");
    assert.deepEqual(await toggle.evaluate((b) => [getComputedStyle(b).fontWeight, getComputedStyle(b, "::before").content, getComputedStyle(b).backgroundColor]),
      ["700", '""', "rgba(0, 0, 0, 0)"], "on: bold, with a drawn check mark, not filled");
    const on = checkLabels(await settled(page), size.width + " px, switch on");
    assert.ok(on.titled > off.titled, size.width + " px: " + on.titled + " titles with the switch on, " + off.titled + " with it off");
    assert.ok(on.titled >= TITLES_WITH_SWITCH[size.width], size.width + " px: " + on.titled + " titles with the switch on");
    reached[size.width] = on;
    assert.equal(new URL(page.url()).search, "", "the switch is not in the address");
    // The selected cast member is always named, whatever the switch says.
    const unnamed = (await inspect(page)).bodies.find((b) => b.kind === "p" && !b.labelled);
    if (unnamed) {
      await page.locator("#go-to").selectOption(unnamed.key.slice(1));
      await page.locator("#reset-view").click({ force: true });
      await page.evaluate(() => window.scrollTo(0, 0));
      const picked = await settled(page);
      assert.ok(picked.labels.some((label) => label.key === unnamed.key), "the selected cast member is named");
      checkLabels(picked, size.width + " px, switch on, selected");
      await page.locator("#close-details").click({ force: true });
    }
    await toggle.click();
    await page.evaluate(() => window.scrollTo(0, 0));
    assert.deepEqual(checkLabels(await settled(page), size.width + " px, switch off again"), off, "off again: the order as before");
    assert.deepEqual(page.messages, []);
  }
  assert.ok(reached[390].named < 26, "at 390 px the titles take room from the names: " + reached[390].named + " named");
});

test("selecting a cast member titles their movies first; zoomed in on them, every one on the stage is titled; no title over another movie", async (t) => {
  for (const size of [DESK, PHONE]) {
    const page = await ready(t, { size });
    if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
    const top = async () => { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(80); return settled(page); };
    const sookie = await idOf(page, "Melissa McCarthy");
    const hers = await page.evaluate((id) => window.GILMORE_CAST.movies.filter((m) => m.revenue >= 1e8 && m.cast.some(([who]) => who === id)).map((m) => "m" + m.id), sookie);
    assert.equal(hers.length, 14);
    await page.locator("#go-to").selectOption(String(sookie));
    await page.locator("#reset-view").click({ force: true });
    const selected = await top();
    checkLabels(selected, size.width + " px, Sookie selected");
    const titledWhenSelected = selected.labels.filter((label) => hers.includes(label.key)).length;
    assert.ok(titledWhenSelected >= SOOKIE_TITLED_WHEN_SELECTED[size.width], titledWhenSelected + " of her 14 movies titled at the starting view with her selected at " + size.width + " px");
    assert.ok(selected.labels.some((label) => label.key === "p" + sookie));
    if (size !== DESK) { continue; }

    // Zoomed 3.4 times on her (three presses), selected or not, every one of her movies on the stage is
    // titled: labels are placed again after every change of view.
    await page.locator("#go-to").selectOption(String(sookie));
    for (let i = 0; i < 3; i++) { await page.locator("#zoom-in").click(); }
    const near = await top();      // her details stand between the stage and the buttons; the stage draws when it is back on screen
    assert.equal(near.zoom, 3.375);
    checkLabels(near, "zoomed in, selected");
    const edge = await page.locator("#stage-view").boundingBox();
    const onStage = (now) => hers.filter((key) => { const b = now.bodies.find((x) => x.key === key); return b.x >= 0 && b.y >= 0 && b.x <= edge.width && b.y <= edge.height; });
    assert.ok(onStage(near).length >= HERS_ON_STAGE_ZOOMED, onStage(near).length + " of her 14 movies are on the stage at this zoom");
    assert.deepEqual(onStage(near).filter((key) => !near.labels.some((label) => label.key === key)), [], "all of her movies on the stage are titled when zoomed in");
    await page.locator("#close-details").click();
    const plain = await top();
    assert.equal(plain.zoom, 3.375, "closing the details keeps the view");
    checkLabels(plain, "zoomed in, nothing selected");
    await page.locator("#zoom-out").click();
    assert.notDeepEqual((await top()).labels, plain.labels, "labels are placed again when the view changes");
    assert.deepEqual(page.messages, []);
  }
});

test("a label is part of its body: a tap on a name or a title selects what it names", async (t) => {
  for (const size of [PHONE, DESK]) {
    const page = await ready(t, { size });
    const now = await inspect(page);
    const tapLabel = async (label) => {
      await page.locator("#stage-view").scrollIntoViewIfNeeded();
      const at = await page.locator("#stage-view").boundingBox();
      await page.mouse.click(at.x + label.left + label.w / 2, at.y + label.top + label.h / 2);
      return settled(page);
    };
    const name = now.labels.find((label) => label.key.startsWith("p"));
    const view = await tapLabel(name);
    assert.equal(new URL(page.url()).hash, "#" + name.key, "a tap on a name selects that cast member");
    assert.deepEqual([view.turn, view.tilt, view.zoom], [now.turn, now.tilt, now.zoom], "and does not move the view");
    assert.equal(await page.locator("#close-details").isVisible(), true);
    await page.locator("#close-details").click();
    const again = await settled(page);
    const title = again.labels.find((label) => label.key.startsWith("m"));
    await tapLabel(title);
    assert.equal(new URL(page.url()).hash, "#" + title.key, "a tap on a title selects that movie");
    // The labels take no pointer events of their own, so a drag that starts on one still turns the drawing.
    assert.equal(await page.locator("#stage-labels").evaluate((n) => getComputedStyle(n).pointerEvents), "none");
    assert.deepEqual(page.messages, []);
  }
});

test("the episode picker changes who is drawn, not the lists; both settings live in the address", async (t) => {
  const page = await ready(t);
  assert.equal(await text(page, 'label[for="eps"]'), "Cast members with at least");
  assert.deepEqual(await page.locator("#eps option").allInnerTexts(), ["1 episode", "5 episodes", "10 episodes", "50 episodes", "100 episodes"]);
  assert.equal(await page.locator("#eps").inputValue(), "10");
  const rows = await count(page, "#regular-rows .row");
  const guests = await text(page, "#guests-total");
  const drawn = (await inspect(page)).bodies.filter((b) => b.kind === "p").length;

  await page.locator("#eps").selectOption("50");
  assert.equal(new URL(page.url()).search, "?eps=50");
  assert.equal(await text(page, "#draw-status"), "Showing cast members with 50 or more episodes and movies that earned $100 million or more worldwide.");
  const fewer = await settled(page);
  assert.ok(fewer.bodies.filter((b) => b.kind === "p").length < drawn);
  assert.match(await text(page, "#draw-summary"), /^\d+ cast members and \d+ movies\. \d+ movies? ha(s|ve) two or more cast members\.$/);
  assert.equal(await count(page, "#regular-rows .row"), rows, "the lists keep their own split at 10 episodes");
  assert.equal(await text(page, "#guests-total"), guests);
  assert.equal(await text(page, "#status"), "Showing movies that earned $100 million or more worldwide.");

  await page.locator("#eps").selectOption("1");
  assert.equal(await text(page, "#draw-status"), "Showing cast members with 1 or more episodes and movies that earned $100 million or more worldwide.");
  await page.locator("#bar").selectOption("200");
  assert.equal(new URL(page.url()).search, "?bar=200&eps=1");
  await page.reload();
  await page.waitForSelector("#app:not([hidden])");
  await drew(page);
  assert.deepEqual([await bar(page), await page.locator("#eps").inputValue()], ["200", "1"]);
  await page.locator("#eps").selectOption("10");
  assert.equal(new URL(page.url()).search, "?bar=200");
  assert.deepEqual(page.messages, []);
});

test("an address the page did not write falls back to the defaults and selects nothing", async (t) => {
  for (const url of ["?eps=999", "?eps=-1", "?eps=1e3", "?eps=%3Cimg%3E", "?eps[]=1", "?eps=10.5", "?eps=", "?cam=1,2,3&zoom=4", "#m1;alert(1)", "#mx",
    "#m999999999999", "#p1;", "#person-sookie-st-james", "?eps=5&eps=50#m0"]) {
    const page = await ready(t, { url });
    assert.equal(await page.locator("#eps").inputValue(), url.startsWith("?eps=5&") ? "5" : "10", url);
    assert.equal(await bar(page), "100", url);
    assert.equal(await text(page, "#details-body"), "", url);
    assert.equal(await page.title(), "Where the Gilmore Girls cast went", url);
    assert.deepEqual(page.messages, [], url);
  }
});

test("a movie or a cast member named in the address is selected and brought to the middle", async (t) => {
  const probe = await ready(t);
  if (!(await firstPull(probe))) { t.skip("data was refreshed"); return; }
  const thor = await movieId(probe, "Thor: Love and Thunder");
  const sookie = await idOf(probe, "Melissa McCarthy");
  for (const [hash, name] of [["#m" + thor, "Thor: Love and Thunder, 2022"], ["#p" + sookie, "Sookie St. James"]]) {
    const page = await ready(t, { url: hash });
    assert.equal(await text(page, "#details-body .card-name"), name);
    const now = await settled(page);
    const edge = await page.locator("#stage-view").boundingBox();
    const at = now.bodies.find((b) => b.key === hash.slice(1));
    assert.ok(Math.abs(at.x - edge.width / 2) < 1 && Math.abs(at.y - edge.height / 2) < 1);
    assert.equal(await page.evaluate(() => window.scrollY), 0, "the drawing is at the top; the page does not jump");
    assert.equal(new URL(page.url()).hash, hash);
  }
  // A movie that is not drawn at this setting selects nothing.
  const under = await ready(t, { url: "?bar=1000#m" + thor });
  assert.equal(await text(under, "#details-body"), "");
  assert.equal(new URL(under.url()).hash, "", "and its name leaves the address");

  // A selection that a filter removes leaves the address too.
  const nick = await idOf(probe, "Nick Offerman");
  const filtered = await ready(t, { size: DESK, url: "?eps=1#p" + nick });
  assert.equal(await text(filtered, "#details-body .card-name"), "Nick Offerman");
  await filtered.locator("#eps").selectOption("10");
  assert.equal(await text(filtered, "#details-body"), "");
  assert.equal(new URL(filtered.url()).hash, "", "the cast member is no longer drawn, and no longer in the address");
  await filtered.locator("#eps").selectOption("1");
  await tapBody(filtered, "p" + nick);
  await filtered.locator("#shared-only").click();
  await filtered.locator("#bar").selectOption("1000");
  assert.equal(new URL(filtered.url()).hash, "");
});

test("the drag switch: off, a finger scrolls the page over the drawing; on, it turns the drawing and the page stays", async (t) => {
  const page = await ready(t, { context: { hasTouch: true, isMobile: true } });
  assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), true, "a touch screen");
  const toggle = page.locator("#drag-switch");
  const stage = page.locator("#stage");
  const look = () => stage.evaluate((n) => ({ touch: getComputedStyle(n).touchAction, style: getComputedStyle(n).outlineStyle,
    outline: getComputedStyle(n).outlineStyle === "none" ? "0px" : getComputedStyle(n).outlineWidth }));
  assert.equal(await toggle.innerText(), "Drag to turn the view");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false", "off on every load");
  assert.deepEqual(await look(), { touch: "auto", outline: "0px", style: "none" });
  assert.equal(await text(page, "#stage-hint"), HINT.touchOff);
  assert.equal(await page.locator("#stage canvas").evaluate((n) => getComputedStyle(n).touchAction), "auto");
  assert.equal(await page.locator('meta[name="viewport"]').getAttribute("content").then((c) => /user-scalable|maximum-scale/.test(c)), false);

  const cdp = await page.context().newCDPSession(page);
  const swipe = async (fromY, toY, x) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: fromY }] });
    for (let step = 1; step <= 8; step++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + step * 6, y: fromY + (toY - fromY) * step / 8 }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(250);
    return settled(page);
  };
  const edge = await stage.boundingBox();
  const middle = edge.y + edge.height / 2;
  const start = await inspect(page);
  const scrolled = await swipe(middle, middle - 200, edge.x + 150);
  assert.ok(await page.evaluate(() => window.scrollY) > 100, "the page scrolled under the finger");
  assert.deepEqual([scrolled.turn, scrolled.tilt, scrolled.zoom], [start.turn, start.tilt, start.zoom], "and the drawing did not turn");

  await toggle.click();
  await page.evaluate(() => window.scrollTo(0, 0));     // the click may have brought the switch into view
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await toggle.innerText(), "Drag to turn the view", "the label never changes");
  assert.deepEqual(await toggle.evaluate((b) => [getComputedStyle(b).fontWeight, getComputedStyle(b, "::before").content, getComputedStyle(b).backgroundColor]),
    ["700", '""', "rgba(0, 0, 0, 0)"], "on: bold, with a drawn check mark, not filled");
  assert.deepEqual(await look(), { touch: "none", outline: "3px", style: "solid" });
  assert.equal(await text(page, "#stage-hint"), HINT.touchOn);
  const box = await stage.boundingBox();
  const turned = await swipe(box.y + box.height / 2, box.y + box.height / 2 - 120, box.x + 150);
  assert.equal(await page.evaluate(() => window.scrollY), 0, "the page stayed");
  assert.ok(Math.abs(turned.turn) > 5 && turned.tilt !== start.tilt, "the drawing turned to " + turned.turn + ", tilt " + turned.tilt);
  // A drag that starts outside the stage still scrolls the page (the buttons are brought onto the screen first).
  await page.locator("#zoom-out").evaluate((n) => window.scrollTo(0, n.getBoundingClientRect().top + window.scrollY - 600));
  await page.waitForTimeout(150);
  const from = await page.evaluate(() => window.scrollY);
  const below = await page.locator("#zoom-out").boundingBox();
  assert.ok(below.y > 0 && below.y + 30 < PHONE.height, "the button is on the screen");
  await swipe(below.y + 20, below.y - 230, below.x + 20);
  assert.ok(await page.evaluate(() => window.scrollY) > from + 100, "the page scrolls from the buttons");
  await page.evaluate(() => window.scrollTo(0, 0));

  // A tap still selects with the switch off or on, and Escape (with nothing selected) turns the switch off.
  await page.locator("#reset-view").click();
  await page.evaluate(() => window.scrollTo(0, document.getElementById("stage").getBoundingClientRect().top + window.scrollY - 8));   // the buttons are further down the page than the stage is tall
  await page.waitForTimeout(100);
  const cube = (await settled(page)).bodies.find((b) => b.kind === "p" && b.labelled);
  const view = await page.locator("#stage-view").boundingBox();
  await page.touchscreen.tap(view.x + cube.x, view.y + cube.y);
  await settled(page);
  assert.equal(await page.locator("#close-details").isVisible(), true, "a tap selects");
  await stage.focus();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#close-details").isHidden(), true, "Escape closes the details first");
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  assert.deepEqual(await look(), { touch: "auto", outline: "2px", style: "solid" }, "off again; the 2 px ring is the keyboard focus");
  assert.deepEqual(page.messages, []);
});

test("with a mouse: a drag always turns the drawing; the wheel scrolls the page unless Ctrl is held or the switch is on", async (t) => {
  const page = await ready(t, { size: DESK });
  assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), false);
  assert.equal(await page.locator("#drag-switch").innerText(), "Scroll to zoom");
  assert.equal(await text(page, "#stage-hint"), HINT.mouseOff);
  const edge = await page.locator("#stage-view").boundingBox();
  const cx = edge.x + edge.width / 2, cy = edge.y + edge.height / 2;
  const start = await inspect(page);

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 80, cy + 30, { steps: 6 });
  await page.mouse.up();
  const dragged = await settled(page);
  assert.ok(Math.abs(dragged.turn - start.turn) > 5, "turned by a mouse drag to " + dragged.turn);
  assert.equal(await text(page, "#details-body"), "", "a drag is not a tap");
  assert.equal(new URL(page.url()).hash, "");

  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(150);
  assert.ok(await page.evaluate(() => window.scrollY) > 100, "a plain wheel scrolls the page");
  assert.equal((await settled(page)).zoom, dragged.zoom);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);

  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -300);
  await page.keyboard.up("Control");
  const zoomed = await settled(page);
  assert.ok(zoomed.zoom > dragged.zoom, "Ctrl and the wheel zoom the drawing: " + zoomed.zoom);
  assert.equal(await page.evaluate(() => window.scrollY), 0);

  await page.locator("#drag-switch").click();
  assert.equal(await text(page, "#stage-hint"), HINT.mouseOn);
  await page.locator("#stage-view").scrollIntoViewIfNeeded();
  const now = await page.locator("#stage-view").boundingBox();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.mouse.move(now.x + now.width / 2, now.y + now.height / 2);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(150);
  const out = await settled(page);
  assert.ok(out.zoom < zoomed.zoom, "with the switch on, a plain wheel zooms");
  assert.equal(await page.evaluate(() => window.scrollY), scrollBefore, "and the page stays");
  assert.deepEqual(page.messages, []);
});

test("buttons and keys: fixed steps, limits that say so, Reset, and no frame drawn unless something changed", async (t) => {
  const page = await ready(t);
  // A real click each time. force: a button at its limit says so with aria-disabled and must still take the click quietly.
  const press = async (id, times = 1) => { for (let i = 0; i < times; i++) { await page.locator("#" + id).click({ force: true }); } return settled(page); };
  const disabled = (id) => page.locator("#" + id).getAttribute("aria-disabled");
  assert.deepEqual(await page.locator(".controls .plain-button").allInnerTexts(),
    [await page.locator("#drag-switch").innerText(), "Show movie titles", "Zoom in", "Zoom out", "Reset view", "Turn left", "Turn right", "Tilt up", "Tilt down"]);
  assert.equal(await count(page, ".controls button"), 9, "nine real buttons");
  const start = await inspect(page);

  assert.equal((await press("turn-right", 6)).turn, -90, "six presses of 15 degrees");
  assert.equal(Math.abs((await press("turn-right", 6)).turn), 180);
  assert.equal((await press("turn-left", 12)).turn, 0);
  assert.equal((await press("tilt-up", 6)).tilt, 80, "six presses of 10 degrees reach the limit");
  assert.equal(await disabled("tilt-up"), "true");
  assert.equal((await press("tilt-up")).tilt, 80, "and stay there");
  assert.equal((await press("tilt-down", 16)).tilt, -80);
  assert.equal(await disabled("tilt-down"), "true");
  assert.equal(await disabled("tilt-up"), "false");
  assert.equal(await page.locator("#tilt-down").isVisible(), true, "a button at its limit stays in place");

  assert.equal((await press("zoom-in")).zoom, 1.5);
  assert.equal((await press("zoom-in", 5)).zoom, 8, "zoom stops at 8 times");
  assert.equal(await disabled("zoom-in"), "true");
  assert.equal((await press("zoom-out", 9)).zoom, 0.5, "and at half");
  assert.equal(await disabled("zoom-out"), "true");
  const reset = await press("reset-view");
  assert.deepEqual([reset.turn, reset.tilt, reset.zoom], [0, 20, 1]);
  assert.deepEqual(reset.bodies.map((b) => [b.x, b.y]), start.bodies.map((b) => [b.x, b.y]), "Reset is the starting view exactly");

  // The same from the keyboard, with the stage focused; Tab leaves it.
  await page.locator("#stage").focus();
  const scrollAt = await page.evaluate(() => window.scrollY);
  const key = async (name) => { await page.keyboard.press(name); return settled(page); };
  assert.equal((await key("ArrowRight")).turn, -15);
  assert.equal((await key("ArrowLeft")).turn, 0);
  assert.equal((await key("ArrowUp")).tilt, 30);
  assert.equal((await key("ArrowDown")).tilt, 20);
  assert.equal((await key("+")).zoom, 1.5);
  assert.equal((await key("-")).zoom, 1);
  await key("ArrowUp");
  assert.deepEqual(await key("0").then((now) => [now.turn, now.tilt, now.zoom]), [0, 20, 1]);
  assert.equal(await page.evaluate(() => window.scrollY), scrollAt, "arrow keys on the stage do not scroll the page");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.id), "go-to", "Tab leaves the stage for the picker under it");

  // Nothing is drawn while nothing changes: no loop.
  const idle = (await inspect(page)).frames;
  await page.waitForTimeout(1200);
  assert.equal((await inspect(page)).frames, idle, "no frame in 1.2 idle seconds");
  await press("turn-left");
  assert.equal((await inspect(page)).frames, idle + 1, "one change, one frame");
  // Scrolled out of sight, a change draws nothing until the stage is back on screen.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  await page.evaluate(() => document.getElementById("turn-left").click());
  await page.waitForTimeout(300);
  assert.equal((await inspect(page)).frames, idle + 1, "no frame while the stage is off the screen");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction((n) => window.GilmoreCastPage.inspect().frames === n, idle + 2);
  assert.equal((await inspect(page)).turn, 30);
  assert.deepEqual(page.messages, []);
});

test("search in the drawing: what does not match goes; one match is selected; no match says so", async (t) => {
  const page = await ready(t, { size: DESK });
  if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
  const all = (await inspect(page)).bodies.length;
  await page.locator("#find").fill("guardians of");
  const found = await settled(page);
  assert.equal(found.bodies.filter((b) => b.kind === "m").length, 3, "the three Guardians movies");
  assert.equal(found.bodies.filter((b) => b.kind === "p").length, 2, "and the two cast members in them");
  assert.ok(found.bodies.length < all);
  assert.equal(await text(page, "#draw-summary"), "2 cast members and 3 movies. 3 movies have two or more cast members.");
  assert.equal(await text(page, "#draw-extra"), "18 cast members have no hit at $100 million.");
  assert.equal(await count(page, "#stage-labels .ring.found:not([hidden])"), 3);
  assert.equal(found.bodies.filter((b) => b.kind === "m" && b.labelled).length, 3, "matches are labelled");
  await shot(page, "1280-search-guardians");

  await page.locator("#find").fill("lorelai");
  await settled(page);
  assert.equal(await text(page, "#details-body .card-name"), "Lorelai Gilmore", "the one match is selected");
  assert.match(new URL(page.url()).hash, /^#p\d+$/);

  await page.locator("#find").fill("zzzzqq");
  await settled(page);
  assert.equal(await hintState(page), NO_MATCH, "the row under the stage says so");
  assert.equal(await page.locator("#stage-note").isHidden(), true, "and the stage offers nothing");
  assert.equal(await controlsOff(page), 9, "nothing to turn or zoom");
  assert.equal(await text(page, "#draw-summary"), "", "no summary of nothing");
  assert.equal(await text(page, "#details-body"), "");
  assert.equal(new URL(page.url()).hash, "", "the selection the search removed leaves the address");
  assert.equal((await inspect(page)).bodies.length, 0);
  await page.locator("#find").fill("");
  assert.equal((await settled(page)).bodies.length, all);
  assert.equal(await page.locator("#stage-note").isHidden(), true);
  assert.equal(await text(page, "#stage-hint"), HINT.mouseOff, "the hint is back");
  assert.equal(await controlsOff(page), 0);
  assert.deepEqual(page.messages, []);
});

test("the cap: 40 cast members at a time; Show more adds a group outside and moves nothing already drawn", async (t) => {
  const page = await ready(t, { size: DESK, url: "?eps=1" });
  if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
  const first = await inspect(page);
  assert.equal(first.bodies.filter((b) => b.kind === "p").length, 40);
  assert.ok(first.bodies.length <= 2000 && first.lines <= 10000);
  assert.equal(await text(page, "#draw-extra"), "Showing 40 of the 364 cast members who have a hit, the 40 with the most hits. 330 more cast members have no hit at $100 million. The lists do not show guests with no hits.");
  assert.equal(await page.locator("#draw-no-hit").isHidden(), true, "guests with no hit are not in the lists: no link");
  const more = page.locator("#draw-more");
  assert.equal(await more.innerText(), "Show 40 more cast members");
  await page.locator("#zoom-in").click();
  await page.locator("#turn-left").click();
  const before = await settled(page);
  await tapBody(page, before.bodies.find((b) => b.kind === "p" && b.x > 100 && b.x < 500 && b.y > 100 && b.y < 400).key);
  const selected = new URL(page.url()).hash;

  await more.click();
  const after = await settled(page);
  assert.equal(after.bodies.filter((b) => b.kind === "p").length, 80);
  assert.deepEqual([after.turn, after.tilt, after.scale], [before.turn, before.tilt, before.scale], "the view stays where the reader put it");
  const now = new Map(after.bodies.map((b) => [b.key, b]));
  for (const b of before.bodies) {
    assert.deepEqual([now.get(b.key).x, now.get(b.key).y, now.get(b.key).r], [b.x, b.y, b.r], b.key + " did not move");
  }
  assert.equal(new URL(page.url()).hash, selected, "the selection stays");
  assert.equal(await text(page, "#draw-extra"), "Showing 80 of the 364 cast members who have a hit, the 80 with the most hits. 330 more cast members have no hit at $100 million. The lists do not show guests with no hits.");
  assert.match(await text(page, "#draw-summary"), /^80 cast members and \d+ movies\. /);
  // With a search: the same sentence names those who match.
  await page.locator("#find").fill("a");
  assert.match(await text(page, "#draw-extra"), /^Showing 40 of the \d+ cast members who match\. 330 more cast members have no hit at \$100 million\. The lists do not show guests with no hits\.$/);
  await page.locator("#find").fill("");
  await page.locator("#draw-more").click();
  await settled(page);
  assert.equal(await count(page, "#stage-labels .label") <= 150, true);
  assert.equal(await count(page, "#go-to option"), 81);
  // Changing a setting starts again from the first 40.
  await page.locator("#bar").selectOption("200");
  assert.equal((await settled(page)).bodies.filter((b) => b.kind === "p").length, 40);
  assert.deepEqual(page.messages, []);
});

test("only movies with two or more cast members: the switch, and what the stage says when nothing is left", async (t) => {
  const page = await ready(t);
  if (!(await firstPull(page))) { t.skip("data was refreshed"); return; }
  const toggle = page.locator("#shared-only");
  assert.equal(await toggle.innerText(), "Only movies with two or more cast members");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  await toggle.click();
  assert.equal(await toggle.getAttribute("aria-pressed"), "true");
  assert.equal(await toggle.innerText(), "Only movies with two or more cast members", "the label never changes");
  const shared = await settled(page);
  assert.deepEqual([shared.bodies.filter((b) => b.kind === "p").length, shared.bodies.filter((b) => b.kind === "m").length], [5, 5]);
  assert.equal(await text(page, "#draw-summary"), "5 cast members and 5 movies. 5 movies have two or more cast members.");
  assert.equal(new URL(page.url()).search, "", "the switch is not in the address");

  // $1 billion: no movie there has two of the regulars.
  await page.locator("#bar").selectOption("1000");
  await settled(page);
  assert.equal(await hintState(page), "No movie that earned $1 billion or more has two or more cast members with 10 or more episodes.");
  assert.equal(await text(page, "#stage-note-text"), "", "said once, under the stage");
  assert.equal(await controlsOff(page), 9, "the switches and the zoom, turn and tilt buttons are off");
  assert.deepEqual(await page.locator("#stage-note .plain-button:not([hidden])").allInnerTexts(), ["Show 5 or more episodes", "Show $500 million or more"]);
  assert.equal((await inspect(page)).bodies.length, 0);
  assert.equal(await toggle.isVisible(), true, "the switch itself is the way back");
  await page.locator("#note-dollars").click();
  assert.equal(await bar(page), "500");
  assert.equal(await page.evaluate(() => document.activeElement.id), "draw-status", "focus moves to the status sentence");
  assert.equal(await page.locator("#stage-note").isHidden(), true);
  assert.ok((await settled(page)).bodies.length > 0);

  // Nobody at this episode setting has a hit: the sentence names both settings and offers the steps down.
  await toggle.click();
  await page.locator("#bar").selectOption("1000");
  await page.locator("#eps").selectOption("100");
  const top = await settled(page);
  if (top.bodies.length === 0) {
    assert.equal(await hintState(page), "No cast member with 100 or more episodes has a movie that earned $1 billion or more worldwide.");
  }
  const none = await ready(t, { url: "?eps=100", replace: { "data/cast.js": (body) => body.replace(/"revenue":\d+/g, '"revenue":null') } , stage: false });
  assert.equal(await hintState(none), "No cast member with 100 or more episodes has a movie that earned $100 million or more worldwide.");
  assert.deepEqual(await none.locator("#stage-note .plain-button:not([hidden])").allInnerTexts(), ["Show 50 or more episodes", "Show $50 million or more"]);
  await none.locator("#note-episodes").click();
  assert.equal(await none.locator("#eps").inputValue(), "50");
  assert.equal(await none.evaluate(() => document.activeElement.id), "draw-status");
  const lowest = await ready(t, { url: "?eps=1&bar=25", replace: { "data/cast.js": (body) => body.replace(/"revenue":\d+/g, '"revenue":null') }, stage: false });
  assert.equal(await hintState(lowest), "No cast member with 1 or more episodes has a movie that earned $25 million or more worldwide.");
  assert.equal(await lowest.locator("#stage-note").isHidden(), true, "no step lower than the lowest");
  assert.deepEqual(page.messages.concat(none.messages, lowest.messages), []);

  // Where the cap of 40 is in play, the switch is judged on the cast members actually drawn: every movie
  // on the stage has two or more of them, group after group.
  const capped = await ready(t, { size: DESK, url: "?bar=25&eps=1" });
  await capped.locator("#shared-only").click();
  for (let group = 1; group <= 3; group++) {
    const now = await settled(capped);
    const [cast, movies, shared] = (await text(capped, "#draw-summary")).match(/\d[\d,]*/g).slice(0, 3).map((n) => Number(n.replace(/,/g, "")));
    assert.equal(shared, movies, "group " + group + ": every drawn movie has two or more drawn cast members (" + (await text(capped, "#draw-summary")) + ")");
    assert.ok(cast <= 40 * group && cast > 0 && movies > 0);
    assert.equal(now.bodies.filter((b) => b.kind === "m").length, movies);
    assert.ok(now.lines >= 2 * movies, now.lines + " lines for " + movies + " movies");
    if (await capped.locator("#draw-more").isVisible()) { await capped.locator("#draw-more").click(); }
  }
  assert.deepEqual(capped.messages, []);
});

test("more than the ceilings allow: nothing is drawn, the stage says so, and the lists carry on", async (t) => {
  // Forty cast members with sixty movies each, every one a hit at $100 million and none at $200 million: 2,440 bodies, over the 2,000 ceiling.
  const crowd = () => {
    const people = [], movies = [];
    for (let p = 1; p <= 40; p++) {
      people.push({ id: p, name: "Actor " + p, episodes: 20, characters: ["Part " + p] });
      for (let m = 1; m <= 60; m++) { movies.push({ id: p * 1000 + m, title: "Movie " + p + "-" + m, year: 2000, revenue: 15e7 + m, cast: [[p, 0]] }); }
    }
    return "window.GILMORE_CAST = " + JSON.stringify({ source: "The Movie Database", fetched: "2026-12-08", tv_ids: [4586, 68799], people, movies }) + ";";
  };
  const page = await ready(t, { replace: { "data/cast.js": crowd }, stage: false });
  assert.equal(await hintState(page), "40 cast members and 2,400 movies are too many to draw at once.");
  assert.equal(await controlsOff(page), 9);
  assert.deepEqual(await page.locator("#stage-note .plain-button:not([hidden])").allInnerTexts(), ["Show 50 or more episodes", "Show $200 million or more"]);
  assert.equal(await page.locator("#note-lists").innerText(), "Go to the regular and guest lists");
  const now = await inspect(page);
  assert.deepEqual([now.bodies.length, now.lines], [0, 0], "no body and no line was made");
  assert.equal(await count(page, "#stage-labels .label"), 0);
  assert.equal(await text(page, "#draw-summary"), "");
  assert.equal(await count(page, "#regular-rows .row"), 40, "the lists are whole");
  await page.locator("#note-dollars").click();
  assert.equal(await bar(page), "200");
  assert.equal(await hintState(page), "No cast member with 10 or more episodes has a movie that earned $200 million or more worldwide.");
  assert.equal(await page.locator("#note-lists").isHidden(), true);
  assert.deepEqual(page.messages, []);
});

test("when the browser will not start the drawing, a text block stands in and the lists work", async (t) => {
  // Started without the GPU, Chromium renders in software, which the drawing refuses.
  const plain = await chromium.launch();
  t.after(() => plain.close());
  const page = await ready(t, { using: plain, stage: false });
  await page.waitForSelector("#draw-fallback:not([hidden])");
  assert.deepEqual(await page.locator("#draw-fallback p").allInnerTexts(),
    ["The drawing cannot be shown in this browser. The lists below show the same cast members and movies.", "Go to the regular and guest lists"]);
  assert.equal(await page.locator("#draw-fallback a").getAttribute("href"), "#lists");
  for (const gone of ["#stage", "#eps", "#draw-status", ".summary", ".controls", "#titles-switch", "#zoom-in", ".to-lists", ".key", "#details", "#shared-only", "#lists > .sub", "#guests .back"]) {
    assert.equal(await page.locator(gone).first().isHidden(), true, gone + " is not shown");
  }
  for (const kept of ["#drawing-heading", "#bar", "#find", "#lists-heading", "#regular-rows .row", "#include-guests"]) {
    assert.equal(await page.locator(kept).first().isVisible(), true, kept + " is shown");
  }
  assert.equal(await count(page, "canvas"), 0);
  assert.equal(await page.evaluate(() => window.GilmoreCastPage.inspect()), null);
  await page.locator("#bar").selectOption("500");
  assert.equal(await text(page, "#status"), "Showing movies that earned $500 million or more worldwide.");
  await page.locator("#find").fill("kirk");
  assert.equal(await count(page, "#regular-rows .row"), 1);
  assert.equal(await noSideScroll(page), true);
  assert.deepEqual(page.messages, [], "nothing thrown, nothing logged");
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /WebGL|3D|graphics|hardware|support/);
  await shot(page, "390-no-drawing");

  // A cast member named in the address goes to their row in the lists instead.
  const kirk = await idOf(page, "Sean Gunn");
  const linked = await ready(t, { using: plain, stage: false, url: "#p" + kirk });
  await linked.waitForFunction(() => document.activeElement.tagName === "SUMMARY");
  assert.equal(await linked.evaluate(() => document.activeElement.closest("details").querySelector(".lead-name").textContent), "Kirk Gleason, Mick");
});

test("when the drawing's files do not arrive or are not the files that were published, the lists still render", async (t) => {
  const cases = [
    ["a vendored file is missing", { "vendor/three/three.core.js": null }],
    ["the controls file is missing", { "vendor/three/OrbitControls.js": null }],
    ["stage.js is missing", { "stage.js": null }],
    ["stage.js was altered after its integrity value was written", { "stage.js": (body) => body + "\n// changed" }],
    ["a vendored file arrives broken", { "vendor/three/OrbitControls.js": () => "export { nothing here" }],
    ["a vendored file throws as it starts", { "vendor/three/OrbitControls.js": () => "throw new Error('broken'); export const OrbitControls = null;" }],
  ];
  for (const [what, replace] of cases) {
    const page = await ready(t, { replace, stage: false });
    await page.waitForSelector("#draw-fallback:not([hidden])");
    assert.equal(await count(page, "#regular-rows .row") > 5, true, what);
    assert.equal(await page.locator("#stage").isHidden(), true, what);
    // A file that is missing or altered is refused before any of it runs. One that arrives broken is the
    // browser's own error to report; the page still falls back and nothing of the page's own throws.
    const uncaught = page.messages.filter((m) => m.startsWith("pageerror"));
    if (/broken|throws/.test(what)) { assert.equal(uncaught.length, 1, what); } else { assert.deepEqual(uncaught, [], what + ": nothing uncaught"); }
    assert.equal(await page.locator("#guests-more").isVisible(), true, what);
  }
});

/* The test, not the page, asks the browser to drop the drawing's context. */
const loseDrawing = (page) => page.evaluate(() => {
  const gl = document.querySelector("#stage canvas").getContext("webgl2");
  window.dropped = gl.getExtension("WEBGL_lose_context");
  window.dropped.loseContext();
});

test("when the browser drops the drawing: the row under it says so, the controls are off, Try again brings the view back; after three tries in a row the button goes", async (t) => {
  const page = await ready(t, { size: DESK });
  await page.locator("#turn-right").click();
  await page.locator("#zoom-in").click();
  const before = await settled(page);
  assert.equal(await controlsOff(page), 0);
  await loseDrawing(page);
  assert.equal(await hintState(page), HINT.stopped, "the hint row carries the message, not a drag instruction");
  assert.equal(await text(page, "#stage-note-text"), "", "said once");
  assert.deepEqual(await page.locator(".stage-note-actions > :not([hidden])").allInnerTexts(), ["Try again"]);
  assert.equal(await controlsOff(page), 9, "the two switches and the zoom, turn and tilt buttons are disabled");
  assert.equal(await page.evaluate(() => window.GilmoreCastPage.inspect()), null);
  assert.equal(await count(page, "#regular-rows .row") > 5, true, "the page is still there");
  const frozen = await page.evaluate(() => new Promise((done) => { let n = 0; const tick = () => { n += 1; if (n < 5) { requestAnimationFrame(tick); } else { done(true); } }; tick(); }));
  assert.equal(frozen, true);

  await page.locator("#note-again").click();
  await drew(page);
  const back = await settled(page);
  assert.equal(await page.locator("#stage-note").isHidden(), true);
  assert.equal(await text(page, "#stage-hint"), HINT.mouseOff);
  assert.equal(await controlsOff(page), 0);
  assert.deepEqual([back.turn, back.tilt, back.zoom], [before.turn, before.tilt, before.zoom], "the view the reader had");
  assert.equal(back.bodies.length, before.bodies.length);
  assert.equal(await count(page, "#stage canvas"), 1);

  // Twice more it comes back. The fourth stop in a row: no button, and the sentence says to reload.
  for (let again = 0; again < 2; again++) {
    await loseDrawing(page);
    assert.equal(await hintState(page), HINT.stopped);
    await page.locator("#note-again").click();
    await drew(page);
  }
  await loseDrawing(page);
  await page.waitForFunction((words) => document.getElementById("stage-hint").textContent === words, HINT.stoppedForGood);
  assert.equal(await page.locator("#stage-note").isHidden(), true, "Try again is gone");
  assert.equal(await controlsOff(page), 9);
  assert.equal(await count(page, "#regular-rows .row") > 5, true, "the lists below still work");
  assert.deepEqual(page.messages.filter((m) => m.startsWith("pageerror")), []);
});

test("a restarted drawing that stays up counts as recovered: a fifth stop still offers Try again", async (t) => {
  // The page waits 30 seconds (STEADY_MS) before it counts a restart as holding; here that one wait is a fifth of a second.
  const quick = () => { const real = window.setTimeout; window.setTimeout = (run, ms, ...rest) => real(run, ms === 30000 ? 200 : ms, ...rest); };
  const page = await ready(t, { size: DESK, init: quick });
  for (let round = 0; round < 5; round++) {
    await loseDrawing(page);
    assert.equal(await hintState(page), HINT.stopped, "stop " + (round + 1));
    await page.locator("#note-again").click();
    await drew(page);
    await page.waitForTimeout(400);
  }
  assert.ok((await settled(page)).bodies.length > 0);
  assert.deepEqual(page.messages.filter((m) => m.startsWith("pageerror")), []);
});

test("the drawing leaves the data file's records as they were, and asks the page for no new request", async (t) => {
  const page = await ready(t, { size: DESK, url: "?eps=1" });
  await page.locator("#draw-more").click();
  await page.locator("#eps").selectOption("5");
  await page.locator("#find").fill("a");
  await settled(page);
  const keys = await page.evaluate(() => [[...new Set(window.GILMORE_CAST.people.map((p) => Object.keys(p).join()))], [...new Set(window.GILMORE_CAST.movies.map((m) => Object.keys(m).join()))]]);
  assert.deepEqual(keys, [["id,name,episodes,characters"], ["id,title,year,revenue,cast"]]);
  assert.deepEqual([...new Set(page.requested)].sort(), OWN_FILES);
  assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, ""]);
  assert.deepEqual(page.messages, []);
});

test("390 px with the drawing in its widest states, 320 px, 200% text, dark, and reduced motion: no sideways scroll, nothing cut", async (t) => {
  const states = [
    { url: "?eps=1&bar=25", size: PHONE }, { url: "", size: { width: 320, height: 700 } }, { url: "", size: PHONE, zoom: true },
    { url: "", size: PHONE, dark: true }, { url: "", size: PHONE, context: { reducedMotion: "reduce" } },
  ];
  for (const state of states) {
    const page = await ready(t, state);
    if (state.zoom) { await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; }); }
    const cube = (await settled(page)).bodies.find((b) => b.kind === "p");
    await tapBody(page, cube.key);
    await page.locator("#drag-switch").click();
    assert.equal(await noSideScroll(page), true, JSON.stringify(state));
    const cut = await page.evaluate(() => [...document.querySelectorAll(".controls .plain-button, #shared-only, #close-details, #details-body *, .key li, .key p, .stage-hint, .summary, label")]
      .filter((n) => n.offsetParent && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== "inline").map((n) => n.id || n.className));
    assert.deepEqual(cut, [], JSON.stringify(state));
    assert.ok((await page.locator("#stage-labels .label").evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).fontSize))).every((s) => s === "14px"));
    if (state.dark) {
      assert.equal(await page.locator("#stage-view").evaluate((n) => getComputedStyle(n).getPropertyValue("--draw-movie").trim()), "#338ced");
    }
    if (state.context) {
      // Reduced motion: a button step lands at once, with no frames in between.
      const frames = (await inspect(page)).frames;
      await page.locator("#turn-left").click();
      const now = await settled(page);
      assert.equal(now.frames, frames + 1);
    }
    assert.deepEqual(page.messages, [], JSON.stringify(state));
  }
});
