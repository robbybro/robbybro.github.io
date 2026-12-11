/* Takes the review stills of the page, and the measurements a still cannot show.
 *
 *     PLAYWRIGHT_PATH=<folder holding the playwright module> node artifacts/gilmore-cast/tests/capture.js <url> <output folder> [folder]
 *
 * <url> is the page, for example https://robbybro.com/artifacts/gilmore-cast/ . With the optional third
 * argument the same address is answered from that folder instead of the network (to try a change before
 * it is published); nothing is served on a port.
 *
 * A still cannot show turning, so every view is a fixed one, reached through the page's own buttons and
 * keys: nothing here reaches into the page to move the camera. Stills are at scale 1, except share-390.png
 * and share-1280.png at scale 2. evidence.json holds the numbers: sizes, counts, frame counts, console
 * output, the hosts each page asked for.
 *
 * Chromium is started with its GPU on, because the drawing refuses software rendering; the fallback still
 * comes from a second browser started without it. Chromium cannot start inside a command sandbox.
 *
 * A still of a section that the stage sticks out of sideways (the stage is 880 px wide on a wide screen,
 * the column of text 688) is widened to show the whole stage.
 */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const logic = require("../logic.js");

if (!process.env.PLAYWRIGHT_PATH || process.argv.length < 4) {
  console.error("usage: PLAYWRIGHT_PATH=<folder> node capture.js <url> <output folder> [folder to answer from]");
  process.exit(2);
}
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const URL_BASE = process.argv[2].replace(/[?#].*$/, "");
const OUT = path.resolve(process.argv[3]);
const LOCAL = process.argv[4] ? path.resolve(process.argv[4]) : null;
const GPU_ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const PHONE = { width: 390, height: 844 };
const SHORT = { width: 390, height: 667 };
const DESK = { width: 1280, height: 900 };
const evidence = { url: URL_BASE, taken: new Date().toISOString(), stills: [], pages: [] };

fs.mkdirSync(OUT, { recursive: true });

async function open(browser, size, { query = "", context: extra = {}, wait = true } = {}) {
  const context = await browser.newContext(Object.assign({ viewport: size, deviceScaleFactor: 1, hasTouch: size.width < 500, isMobile: size.width < 500 }, extra));
  const page = await context.newPage();
  const record = { size: size.width + "x" + size.height, query, console: [], hosts: new Set() };
  evidence.pages.push(record);
  page.on("console", (m) => record.console.push(m.type() + ": " + m.text()));
  page.on("pageerror", (e) => record.console.push("pageerror: " + e.message));
  page.on("request", (request) => record.hosts.add(new URL(request.url()).host));
  if (LOCAL) {
    const base = new URL(URL_BASE);
    await page.route("**/*", (route) => {
      const target = new URL(route.request().url());
      if (target.host !== base.host || !target.pathname.startsWith(base.pathname)) { return route.abort(); }
      const file = path.join(LOCAL, target.pathname.slice(base.pathname.length) || "index.html");
      if (!file.startsWith(LOCAL) || !fs.existsSync(file)) { return route.fulfill({ status: 404, body: "" }); }
      return route.fulfill({ status: 200, contentType: TYPES[path.extname(file)], body: fs.readFileSync(file) });
    });
  }
  await page.goto(URL_BASE + query);
  if (wait) {
    await page.waitForSelector("#app:not([hidden])");
    await drew(page);
  }
  return page;
}

const inspect = (page) => page.evaluate(() => window.GilmoreCastPage.inspect());
const drew = (page) => page.waitForFunction(() => {
  const now = window.GilmoreCastPage && window.GilmoreCastPage.inspect();
  return Boolean(now) && now.frames > 0;
});
async function settled(page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return inspect(page);
}
async function press(page, id, times = 1) {
  for (let i = 0; i < times; i++) { await page.locator("#" + id).click({ force: true }); }
  return settled(page);
}
async function still(page, name, what, target) {
  const file = path.join(OUT, name + ".png");
  if (target === "page") {
    await page.screenshot({ path: file, fullPage: true });
  } else if (target) {
    // On a wide screen the stage is wider than the column of text and centered on it, so a still of a
    // section alone would cut the stage at both edges. Such a still is widened to take in the whole stage.
    const clip = await page.evaluate((selector) => {
      const box = document.querySelector(selector).getBoundingClientRect(), stage = document.getElementById("stage").getBoundingClientRect();
      const sticksOut = selector !== "#stage" && stage.width > 0 && stage.top >= box.top - 1 && stage.bottom <= box.bottom + 1 &&
        (stage.left < box.left || stage.right > box.right);
      if (!sticksOut) { return null; }
      const left = Math.min(box.left, stage.left), right = Math.max(box.right, stage.right);
      return { x: left + window.scrollX, y: box.top + window.scrollY, width: right - left, height: box.height };
    }, target);
    if (clip) { await page.screenshot({ path: file, fullPage: true, clip }); } else { await page.locator(target).screenshot({ path: file }); }
  } else {
    await page.screenshot({ path: file });
  }
  const view = page.viewportSize();
  evidence.stills.push({ file: name + ".png", viewport: view.width + "x" + view.height, shows: what, taken: new Date().toISOString() });
}
const counts = (now) => ({
  castMembers: now.bodies.filter((b) => b.kind === "p").length,
  movies: now.bodies.filter((b) => b.kind === "m" && !b.hollow).length,
  castMembersLabelled: now.bodies.filter((b) => b.kind === "p" && b.labelled).length,
  movieTitlesLabelled: now.bodies.filter((b) => b.kind === "m" && !b.hollow && b.labelled).length,
  lines: now.lines, turn: now.turn, tilt: now.tilt, zoom: now.zoom,
});
/* The label rules, measured on what is on screen: the farthest any label sits from its own body's
 * outline, how many lie over a cube that is not theirs, how many movie titles lie over a movie that is
 * not theirs (the largest movie's label, which is always shown, is counted apart), how many overlap
 * another label, and how many bodies show less than a 4 px sliver past a nearer one. A cube is its
 * six-sided outline in the current view; a movie is a circle. */
function labelRules(now) {
  const byKey = new Map(now.bodies.map((b) => [b.key, b]));
  const cubes = now.bodies.filter((b) => b.kind === "p");
  const movies = now.bodies.filter((b) => b.kind === "m");
  const largest = movies.reduce((a, b) => (a.r > b.r ? a : b), movies[0] || { key: "" }).key;
  const gap = (label, body) => {
    if (body.kind === "p") { return logic.convexGap(logic.boxCorners(label.left - body.x, label.top - body.y, label.w, label.h), now.cube); }   // 0: touching or over
    const dx = Math.max(label.left - body.x, 0, body.x - (label.left + label.w)), dy = Math.max(label.top - body.y, 0, body.y - (label.top + label.h));
    return Math.hypot(dx, dy) - body.r;                                                                                                        // under 0: over
  };
  let farthest = 0, onCubes = 0, titlesOnMovies = 0, largestOnMovies = 0, overlaps = 0;
  now.labels.forEach((label, i) => {
    const own = byKey.get(label.key);
    farthest = Math.max(farthest, gap(label, own));
    onCubes += cubes.filter((cube) => cube !== own && gap(label, cube) <= 0).length;
    if (own.kind === "m") {
      const over = movies.filter((movie) => movie !== own && gap(label, movie) < 0).length;
      if (label.key === largest) { largestOnMovies += over; } else { titlesOnMovies += over; }
    }
    overlaps += now.labels.filter((other, j) => i < j && !(label.left + label.w <= other.left || other.left + other.w <= label.left || label.top + label.h <= other.top || other.top + other.h <= label.top)).length;
  });
  const hidden = now.bodies.filter((b) => now.bodies.some((other) => other !== b && other.depth > b.depth &&
    Math.hypot(b.x - other.x, b.y - other.y) + Math.max(b.rx, b.ry) - Math.max(other.rx, other.ry) < 4)).length;
  return { labels: now.labels.length, farthestFromOwnBodyPx: Math.round(farthest * 10) / 10, lyingOverACube: onCubes,
    titlesOverAnotherMovie: titlesOnMovies, largestMovieLabelOverAnotherMovie: largestOnMovies, overlappingAnotherLabel: overlaps, bodiesHidden: hidden };
}
const idOf = (page, actor) => page.evaluate((name) => String(window.GILMORE_CAST.people.filter((p) => p.name === name)[0].id), actor);
async function tapBody(page, key) {
  await page.locator("#stage-view").scrollIntoViewIfNeeded();
  const at = (await inspect(page)).bodies.find((b) => b.key === key);
  const edge = await page.locator("#stage-view").boundingBox();
  await page.mouse.click(edge.x + at.x, edge.y + at.y);
  return settled(page);
}

(async () => {
  const browser = await chromium.launch({ args: GPU_ARGS });
  evidence.browser = "Chromium " + browser.version();
  // Proof the browser is on the GPU, read on a blank page of this script's own, never in the shipped page.
  const probe = await (await browser.newContext()).newPage();
  evidence.hardwareWebGL = await probe.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    return gl ? gl.getParameter(gl.VERSION) : null;
  });
  await probe.context().close();
  if (!evidence.hardwareWebGL) { throw new Error("this browser gave no hardware WebGL context; the drawing cannot be captured"); }

  for (const size of [PHONE, DESK]) {
    const w = size.width;
    evidence[w] = {};

    // 1. The starting view, twice with a fresh load between: the layout is the same every time.
    let page = await open(browser, size);
    const first = await settled(page);
    const firstPixels = await page.locator("#stage canvas").screenshot();
    await still(page, `01-reset-${w}-a`, "Starting view (turn 0, tilt 20 degrees, zoom 1), stage only", "#stage");
    await page.reload();
    await page.waitForSelector("#app:not([hidden])");
    await drew(page);
    const second = await settled(page);
    await still(page, `01-reset-${w}-b`, "The same after a reload", "#stage");
    evidence[w].reset = counts(first);
    evidence[w].resetLabelRules = labelRules(first);
    evidence[w].startingZoom = first.scale;
    evidence[w].sameBodiesAfterReload = JSON.stringify(first.bodies) === JSON.stringify(second.bodies);
    // The drawing itself, pixel for pixel (the canvas; the frame's border is not part of the comparison).
    evidence[w].samePixelsAfterReload = firstPixels.equals(await page.locator("#stage canvas").screenshot());
    evidence[w].sameLabelsAfterReload = JSON.stringify(first.labels) === JSON.stringify(second.labels);
    evidence[w].camera = first.camera;
    evidence[w].stageBox = await page.locator("#stage").evaluate((n) => { const r = n.getBoundingClientRect(); return { top: r.top, height: r.height, width: r.width }; });
    evidence[w].firstScreen = await page.evaluate(() => Object.fromEntries(["h1", "#bar", "#eps", "#draw-status", ".summary", "#stage", "#details", "#drag-switch", "#titles-switch", "#zoom-in", "#turn-left"]
      .map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [q, [Math.round(r.top), Math.round(r.bottom)]]; })));
    // The lists at $100 million: the four counts the request named; and no sideways scroll.
    evidence[w].listCounts = {};
    for (const actor of ["Melissa McCarthy", "Sean Gunn", "Lauren Graham", "Alexis Bledel"]) {
      evidence[w].listCounts[actor] = await page.locator("#regular-rows .row", { hasText: actor }).locator(".count").innerText();
    }
    evidence[w].sidewaysScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    evidence[w].ariaHidden = await page.evaluate(() => [document.querySelector("#stage canvas").getAttribute("aria-hidden"), document.getElementById("stage-labels").getAttribute("aria-hidden")]);
    // Body positions: none in the 16 px margin, and how many labels overlap each other (none may).
    const edge = await page.locator("#stage-view").boundingBox();
    evidence[w].bodiesInsideMargin = first.bodies.every((b) => b.x - b.r >= 15.5 && b.y - b.r >= 15.5 && b.x + b.r <= edge.width - 15.5 && b.y + b.r <= edge.height - 15.5);
    evidence[w].labels = await page.locator("#stage-labels .label").evaluateAll((nodes) => {
      const boxes = nodes.map((n) => n.getBoundingClientRect());
      let overlaps = 0;
      boxes.forEach((a, i) => boxes.forEach((b, j) => { if (i < j && !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)) { overlaps += 1; } }));
      return { count: nodes.length, overlaps, sizes: [...new Set(nodes.map((n) => getComputedStyle(n).fontSize))], text: nodes.map((n) => n.innerText.replace(/\n/g, " ")) };
    });

    // 11. The size key beside bodies of the same amounts.
    await still(page, `11-size-key-${w}`, "Starting view with the controls and the key under it", "#drawing");
    evidence[w].sizeKey = await page.evaluate(() => {
      const now = window.GilmoreCastPage.inspect();
      const revenue = new Map(window.GILMORE_CAST.movies.map((m) => ["m" + m.id, [m.title, m.revenue]]));
      const discs = [...document.querySelectorAll(".key-sizes li")].map((li) => ({ label: li.innerText.trim(), diameterPx: li.querySelector(".disc").getBoundingClientRect().width }));
      const drawn = now.bodies.filter((b) => b.kind === "m" && !b.hollow).map((b) => ({ title: revenue.get(b.key)[0], revenue: revenue.get(b.key)[1], diameterPx: Math.round(b.r * 200) / 100 }))
        .sort((a, b) => b.revenue - a.revenue);
      const nearest = (amount) => drawn.reduce((best, m) => (Math.abs(m.revenue - amount) < Math.abs(best.revenue - amount) ? m : best));
      return { key: discs, largestDrawn: drawn[0], smallestDrawn: drawn[drawn.length - 1],
        drawnNearest: { "$100 million": nearest(100e6), "$500 million": nearest(500e6), "$2 billion": nearest(2e9) },
        areaPerDollarSpread: (() => { const k = drawn.map((m) => m.diameterPx * m.diameterPx / m.revenue); return (Math.max(...k) - Math.min(...k)) / Math.max(...k); })() };
    });

    // 16. "Show movie titles" on at the starting view: which titles are shown, then off again.
    const movieTitles = new Map(await page.evaluate(() => window.GILMORE_CAST.movies.map((m) => ["m" + m.id, m.title])));
    const titledNow = (now) => now.labels.filter((label) => label.key.startsWith("m")).map((label) => movieTitles.get(label.key));
    await page.locator("#titles-switch").click({ force: true });
    const withTitles = await settled(page);
    evidence[w].movieTitlesOn = Object.assign(counts(withTitles), { pressed: await page.locator("#titles-switch").getAttribute("aria-pressed"),
      rules: labelRules(withTitles), titles: titledNow(withTitles) });
    evidence[w].movieTitlesOff = { titles: titledNow(first) };
    await still(page, `16-movie-titles-on-${w}`, "Starting view with Show movie titles on: titles are placed before names", "#stage");
    await page.locator("#titles-switch").click({ force: true });
    await settled(page);

    // 15. Nothing is drawn while nothing changes.
    const idleBefore = (await inspect(page)).frames;
    await page.waitForTimeout(5000);
    evidence[w].framesInFiveIdleSeconds = (await inspect(page)).frames - idleBefore;

    // 2. Turned a quarter and a half turn; 3. from above and from below; 5. zoomed out.
    evidence[w].turn90 = counts(await press(page, "turn-right", 6));
    await still(page, `02-turn-90-${w}`, "Six presses of Turn right", "#stage");
    evidence[w].turn180 = counts(await press(page, "turn-right", 6));
    await still(page, `02-turn-180-${w}`, "Twelve presses of Turn right", "#stage");
    await press(page, "reset-view");
    evidence[w].tiltTop = counts(await press(page, "tilt-up", 6));
    await still(page, `03-tilt-top-${w}`, "Tilt up to the limit (80 degrees): from above", "#stage");
    evidence[w].tiltBottom = counts(await press(page, "tilt-down", 16));
    await still(page, `03-tilt-bottom-${w}`, "Tilt down to the limit (80 degrees below level)", "#stage");
    await press(page, "reset-view");
    evidence[w].zoomOut = counts(await press(page, "zoom-out", 2));
    await still(page, `05-zoom-out-${w}`, "Zoom out to the limit (half the starting view)", "#stage");
    evidence[w].limits = await page.evaluate(() => Object.fromEntries(["zoom-in", "zoom-out", "tilt-up", "tilt-down"].map((id) => [id, document.getElementById(id).getAttribute("aria-disabled")])));
    await press(page, "reset-view");

    // Sookie St. James, who has the most movies: selected (her titles are placed first), then zoomed in on her.
    const sookie = await idOf(page, "Melissa McCarthy");
    const hers = await page.evaluate((id) => window.GILMORE_CAST.movies.filter((m) => m.revenue >= 1e8 && m.cast.some(([who]) => String(who) === id)).map((m) => "m" + m.id), sookie);
    const titled = (now) => hers.filter((key) => now.labels.some((label) => label.key === key)).length;
    const stageNow = await page.locator("#stage-view").boundingBox();
    const inView = (now) => hers.filter((key) => { const b = now.bodies.find((x) => x.key === key); return b.x >= 0 && b.y >= 0 && b.x <= stageNow.width && b.y <= stageNow.height; }).length;
    await page.locator("#go-to").selectOption(sookie);
    const picked = await press(page, "reset-view");
    evidence[w].sookieSelected = { herMovies: hers.length, titled: titled(picked), rules: labelRules(picked) };
    await still(page, `07-sookie-selected-${w}`, "Sookie St. James selected at the starting view: her movies are titled first", "#drawing");
    if (w < 500) {
      // What a phone shows after the selection: the stage at the top of the screen, her details directly under it.
      await page.locator("#stage").evaluate((n) => window.scrollTo(0, n.getBoundingClientRect().top + window.scrollY - 8));
      await settled(page);
      evidence[w].sookieSelected.screen = await page.evaluate(() => Object.fromEntries(["#stage", "#details-body", "#go-to", "#drag-switch"]
        .map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [q, [Math.round(r.top), Math.round(r.bottom)]]; })));
      evidence[w].sookieSelected.firstLine = (await page.locator("#details-body").innerText()).split("\n")[0];
      await still(page, `07-sookie-selected-${w}-screen`, "The same on the phone's screen: the stage, and her details directly under it");
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    await page.locator("#go-to").selectOption(sookie);
    await page.locator("#close-details").click();
    const close = await press(page, "zoom-in", 3);
    evidence[w].sookieZoomedIn = { zoom: close.zoom, herMoviesOnStage: inView(close), titled: titled(close), rules: labelRules(close) };
    await still(page, `04-zoom-in-sookie-${w}`, "Sookie St. James brought to the middle with the picker, nothing selected, three presses of Zoom in (3.4 times)", "#stage");
    await press(page, "reset-view");

    // 4. Zoomed in on Kirk Gleason and the movies he shares (the picker brings him to the middle).
    const kirk = await idOf(page, "Sean Gunn");
    await page.locator("#go-to").selectOption(kirk);
    await page.locator("#close-details").click();
    evidence[w].zoomIn = counts(await press(page, "zoom-in", 3));
    await still(page, `04-zoom-in-kirk-${w}`, "Kirk Gleason brought to the middle with the picker, then three presses of Zoom in (3.4 times)", "#stage");
    await press(page, "reset-view");

    // 7. Selections, with the details under the drawing.
    await page.locator("#go-to").selectOption(kirk);
    await press(page, "reset-view");
    await still(page, `07-kirk-selected-${w}`, "Kirk Gleason selected: ring, his movies ringed, the rest dimmed, details below", "#drawing");
    await page.locator("#details-body .text-button", { hasText: "Thor: Love and Thunder, 2022" }).click();
    await press(page, "reset-view");
    await still(page, `07-thor-selected-${w}`, "Thor: Love and Thunder selected: its two cast members ringed", "#drawing");
    await page.locator("#go-to").selectOption(await idOf(page, "Alexis Bledel"));
    await press(page, "reset-view");
    await still(page, `07-rory-selected-${w}`, "Rory Gilmore selected at $100 million: the hollow movie beside her, the under lines in the details", "#drawing");
    await page.locator("#close-details").click();
    await page.context().close();

    // 8. The smallest and the largest setting, and a setting where no movie has two cast members.
    page = await open(browser, size, { query: "?bar=25" });
    evidence[w].bar25 = counts(await settled(page));
    await still(page, `08-bar-25-${w}`, "$25 million: the smallest circles, with rings on the ones under 4 px", "#stage");
    await page.locator("#bar").selectOption("1000");
    evidence[w].bar1000 = counts(await settled(page));
    await still(page, `08-bar-1000-${w}`, "$1 billion", "#stage");
    await page.locator("#shared-only").click();
    await settled(page);
    await still(page, `08-none-shared-${w}`, "$1 billion with the shared-only switch on: the sentence and the two buttons", "#drawing");
    await page.context().close();

    // 9. One episode or more: the cap, then the next group.
    page = await open(browser, size, { query: "?eps=1" });
    const capped = await settled(page);
    evidence[w].eps1 = Object.assign(counts(capped), { fit: capped.scale, summary: await page.locator(".summary").innerText() });
    await still(page, `09-eps-1-${w}`, "1 episode or more: 40 cast members, the summary line above");
    await page.locator("#draw-more").click();
    const grown = await settled(page);
    const where = new Map(grown.bodies.map((b) => [b.key, b]));
    evidence[w].eps1More = Object.assign(counts(grown), {
      earlierBodiesMoved: capped.bodies.filter((b) => where.get(b.key).x !== b.x || where.get(b.key).y !== b.y).length,
      summary: await page.locator(".summary").innerText() });
    await page.evaluate(() => window.scrollTo(0, 0));
    await still(page, `09-eps-1-more-${w}`, "After Show 40 more cast members: the view is unchanged, the new group is outside");
    // 10. Search: a guest beyond the first 40, and a movie title.
    await page.locator("#find").fill("hamm");
    evidence[w].searchHamm = Object.assign(counts(await settled(page)), { details: (await page.locator("#details-body").innerText()).split("\n")[0] });
    await still(page, `10-search-hamm-${w}`, "Search for hamm at 1 episode or more", "#drawing");
    await page.locator("#find").fill("guardians");
    evidence[w].searchGuardians = counts(await settled(page));
    await still(page, `10-search-guardians-${w}`, "Search for guardians", "#drawing");
    await page.context().close();
  }

  // 6. The first screen on a phone, switch off and on; 15. touch-action, and what a finger does.
  let page = await open(browser, PHONE);
  const touch = () => page.locator("#stage").evaluate((n) => getComputedStyle(n).touchAction);
  evidence.phone = { pointerCoarse: await page.evaluate(() => matchMedia("(pointer: coarse)").matches), switchOff: { touchAction: await touch(), hint: await page.locator("#stage-hint").innerText(), label: await page.locator("#drag-switch").innerText() } };
  await still(page, "06-first-screen-390-switch-off", "First screen at 390 x 844, the drag switch off");
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (x, fromY, toY) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: fromY }] });
    for (let step = 1; step <= 8; step++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + step * 6, y: fromY + (toY - fromY) * step / 8 }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(300);
    const now = await settled(page);
    return { scrollY: await page.evaluate(() => window.scrollY), turn: now.turn, tilt: now.tilt };
  };
  let box = await page.locator("#stage").boundingBox();
  evidence.phone.switchOff.fingerDragOnStage = await swipe(box.x + 150, box.y + box.height / 2, box.y + box.height / 2 - 200);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("#drag-switch").click({ force: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  evidence.phone.switchOn = { touchAction: await touch(), hint: await page.locator("#stage-hint").innerText(), pressed: await page.locator("#drag-switch").getAttribute("aria-pressed"),
    outline: await page.locator("#stage").evaluate((n) => getComputedStyle(n).outlineWidth + " " + getComputedStyle(n).outlineStyle) };
  await still(page, "06-first-screen-390-switch-on", "First screen at 390 x 844, the drag switch on (outline, hint line)");
  box = await page.locator("#stage").boundingBox();
  evidence.phone.switchOn.fingerDragOnStage = await swipe(box.x + 150, box.y + box.height / 2, box.y + box.height / 2 - 120);
  await page.evaluate(() => window.scrollTo(0, 160));       // bring the buttons onto the screen
  await page.waitForTimeout(150);
  const below = await page.locator("#zoom-out").boundingBox();
  evidence.phone.switchOn.fingerDragFromButtons = Object.assign({ startedAtScrollY: 160 }, await swipe(below.x + 20, below.y + 20, below.y - 230));
  await page.context().close();

  // The whole page at 390 px, from a page of its own: a full-page still makes this browser forget it is
  // a touch screen, which would change the hint line and the switch's label in anything taken after it.
  page = await open(browser, PHONE);
  await still(page, "06-whole-page-390", "The whole page at 390 px, the drag switch off", "page");
  await page.context().close();

  // 13. Other phone states.
  page = await open(browser, SHORT);
  evidence.short = { stageVisiblePx: await page.locator("#stage").evaluate((n) => Math.round(Math.min(window.innerHeight, n.getBoundingClientRect().bottom) - n.getBoundingClientRect().top)),
    stageHeight: await page.locator("#stage").evaluate((n) => n.getBoundingClientRect().height) };
  await still(page, "13-first-screen-390x667", "First screen at 390 x 667");
  await page.context().close();
  page = await open(browser, PHONE);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await settled(page);
  evidence.text200 = { sidewaysScroll: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    labelSizes: await page.locator("#stage-labels .label").evaluateAll((nodes) => [...new Set(nodes.map((n) => getComputedStyle(n).fontSize))]) };
  await still(page, "13-390-text-200", "390 px with text at 200%", "#drawing");
  await page.context().close();
  page = await open(browser, PHONE, { context: { colorScheme: "dark" } });
  await still(page, "13-390-dark", "390 px, dark", "#drawing");
  await page.context().close();
  page = await open(browser, PHONE);
  await page.evaluate(() => { document.documentElement.style.filter = "grayscale(1)"; });
  await still(page, "13-390-greyscale", "390 px with color removed: cubes and spheres still tell the two kinds apart", "#drawing");
  await page.context().close();
  page = await open(browser, PHONE, { context: { reducedMotion: "reduce" } });
  const calmBefore = (await inspect(page)).frames;
  const calm = await press(page, "turn-right");
  evidence.reducedMotion = { framesForOneButtonStep: calm.frames - calmBefore, turn: calm.turn };
  await still(page, "13-390-reduced-motion-turn", "Reduced motion: one press of Turn right, drawn in one frame", "#stage");
  await page.context().close();

  // 14. Desktop.
  page = await open(browser, DESK);
  evidence.desk = { pointerCoarse: await page.evaluate(() => matchMedia("(pointer: coarse)").matches), hint: await page.locator("#stage-hint").innerText(), switchLabel: await page.locator("#drag-switch").innerText() };
  await still(page, "14-1280-light-first-screen", "First screen at 1280 x 900, light");
  await page.locator("#eps").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  evidence.desk.focusAfterTwoTabs = await page.evaluate(() => document.activeElement.id);
  await still(page, "14-1280-focus-stage", "Keyboard focus on the stage");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  evidence.desk.focusAfterFourTabs = await page.evaluate(() => document.activeElement.id);
  await page.locator("#zoom-in").scrollIntoViewIfNeeded();
  await still(page, "14-1280-focus-button", "Keyboard focus on a button");
  await page.context().close();
  page = await open(browser, DESK, { context: { colorScheme: "dark" } });
  await still(page, "14-1280-dark", "First screen at 1280 x 900, dark");
  await page.context().close();

  // 12. When the drawing cannot run: the browser drops it; scripts are off; no hardware WebGL.
  page = await open(browser, PHONE);
  await page.evaluate(() => document.querySelector("#stage canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext());
  await page.waitForSelector("#stage-hint.state");
  evidence.contextLost = { hint: await page.locator("#stage-hint").innerText(), button: await page.locator("#note-again").innerText(),
    controlsDisabled: await page.evaluate(() => ["drag-switch", "titles-switch", "zoom-in", "zoom-out", "reset-view", "turn-left", "turn-right", "tilt-up", "tilt-down"].filter((id) => document.getElementById(id).disabled).length) };
  await still(page, "12-context-lost-390", "The browser dropped the drawing (forced by this script): the line and Try again", "#drawing");
  await page.locator("#note-again").click();
  await drew(page);
  evidence.contextLost.afterTryAgain = counts(await settled(page));
  await page.context().close();
  page = await open(browser, PHONE, { context: { javaScriptEnabled: false }, wait: false });
  evidence.scriptsOff = { text: await page.locator("noscript").innerText().catch(() => "") };
  await still(page, "12-scripts-off-390", "Scripts off");
  await page.context().close();
  await browser.close();

  const plain = await chromium.launch();
  page = await open(plain, PHONE, { wait: false });
  await page.waitForSelector("#draw-fallback:not([hidden])");
  evidence.noHardwareWebGL = { text: await page.locator("#draw-fallback").innerText(), listRows: await page.locator("#regular-rows .row").count(), canvases: await page.locator("canvas").count() };
  await still(page, "12-no-drawing-390", "A browser that renders in software (started without the GPU): the text block and the lists");
  await still(page, "12-no-drawing-390-page", "The same, the whole page", "page");
  await page.context().close();
  await plain.close();

  // "Show more" through every group at the widest choice, with the processor slowed four times: how long
  // each press holds the page (the click handler, start to finish), then how long a rotation does.
  const slow = await chromium.launch({ args: GPU_ARGS });
  page = await open(slow, PHONE, { query: "?bar=25&eps=1" });
  const throttle = await page.context().newCDPSession(page);
  await throttle.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  evidence.showMore = { cpuSlowedTimes: 4, query: "?bar=25&eps=1", viewport: "390x844", presses: [] };
  while (await page.locator("#draw-more").isVisible()) {
    const label = await page.locator("#draw-more").innerText();
    const ms = await page.evaluate(() => { const button = document.getElementById("draw-more"); const from = performance.now(); button.click(); return performance.now() - from; });
    const after = await settled(page);
    evidence.showMore.presses.push({ label, handlerMs: Math.round(ms), castMembersAfter: after.bodies.filter((b) => b.kind === "p").length, bodiesAfter: after.bodies.length });
  }
  await page.evaluate(() => {
    window.longest = 0;
    new PerformanceObserver((list) => { list.getEntries().forEach((entry) => { window.longest = Math.max(window.longest, entry.duration); }); }).observe({ entryTypes: ["longtask"] });
  });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(4000);
  evidence.showMore.rotationWithEveryGroupShown = { longestTaskMs: Math.round(await page.evaluate(() => window.longest)), bodies: (await settled(page)).bodies.length };
  await throttle.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await page.context().close();
  await slow.close();

  // The two stills for sharing, at scale 2.
  const sharp = await chromium.launch({ args: GPU_ARGS });
  for (const size of [PHONE, DESK]) {
    page = await open(sharp, size, { context: { deviceScaleFactor: 2 } });
    await settled(page);
    await page.screenshot({ path: path.join(OUT, `share-${size.width}.png`) });
    evidence.stills.push({ file: `share-${size.width}.png`, viewport: size.width + "x" + size.height + " at scale 2", shows: "First screen", taken: new Date().toISOString() });
    await page.context().close();
  }
  await sharp.close();

  evidence.pages.forEach((record) => { record.hosts = [...record.hosts]; });
  // three.js itself logs one line when the context is dropped; that page is the one this script forced.
  evidence.consoleMessages = evidence.pages.reduce((sum, record) => sum + record.console.filter((line) => !/Context Lost/.test(line)).length, 0);
  evidence.hostsAsked = [...new Set(evidence.pages.flatMap((record) => record.hosts))];
  fs.writeFileSync(path.join(OUT, "evidence.json"), JSON.stringify(evidence, null, 2) + "\n");
  console.log(`${evidence.stills.length} stills and evidence.json in ${OUT}`);
  for (const w of [390, 1280]) {
    const r = evidence[w].reset;
    console.log(`${w} px, starting view: ${r.castMembers} cast members (${r.castMembersLabelled} named), ${r.movies} movies (${r.movieTitlesLabelled} titled), ${r.lines} lines; ` +
      `with Sookie St. James selected ${evidence[w].sookieSelected.titled} of her ${evidence[w].sookieSelected.herMovies} movies titled`);
  }
  for (const w of [390, 1280]) {
    const on = evidence[w].movieTitlesOn;
    console.log(`${w} px, Show movie titles on: ${on.movieTitlesLabelled} of ${on.movies} titled, ${on.castMembersLabelled} of ${on.castMembers} named: ${on.titles.join("; ")}`);
  }
  console.log(`Show more at ?bar=25&eps=1, processor slowed 4 times, handler ms per press: ${evidence.showMore.presses.map((press) => press.handlerMs).join(", ")}; ` +
    `rotation with every group shown, longest task ${evidence.showMore.rotationWithEveryGroupShown.longestTaskMs} ms`);
  console.log(`lists at $100 million: ${Object.entries(evidence[390].listCounts).map(([actor, hits]) => actor + " " + hits).join(", ")}; sideways scroll at 390 px: ${evidence[390].sidewaysScroll}`);
  console.log(`console messages across all pages: ${evidence.consoleMessages}; hosts asked: ${evidence.hostsAsked.join(", ")}`);
})().catch((error) => { console.error(error); process.exit(1); });
