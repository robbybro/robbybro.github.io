/* Tests for the page's pure functions (logic.js), run against the real data/cast.js, and for what
 * the sources and the vendored files must and must not contain.
 *
 *     node --test artifacts/gilmore-cast/tests/logic.test.js      (from the repo root)
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.dirname(__dirname);
const read = (name) => fs.readFileSync(path.join(ROOT, name), "utf8");
const crypto = require("node:crypto");
const app = require(path.join(ROOT, "logic.js"));

const sandbox = { window: {} };
vm.runInNewContext(read("data/cast.js"), sandbox);
const data = sandbox.window.GILMORE_CAST;
const model = app.buildModel(data);

// The control's values come from index.html, the one place they are written.
const options = (id) => [.../<select id="([a-z-]+)"[^>]*>([\s\S]*?)<\/select>/g[Symbol.matchAll](read("index.html"))]
  .filter((m) => m[1] === id).flatMap((m) => [...m[2].matchAll(/<option value="(\d+)"/g)].map((o) => Number(o[1])));
const SETTINGS = options("bar");
const million = (n) => n * 1e6;
const person = (name) => {
  const found = [...model.byId.values()].filter((p) => p.name === name);
  assert.equal(found.length, 1, name);
  return found[0];
};
const FIRST_PULL = data.fetched === "2026-12-08";   // numbers below are that pull's; a refresh skips them

test("the control has the six settings, in order", () => {
  assert.deepEqual(SETTINGS, [25, 50, 100, 200, 500, 1000]);
});

test("ordinals, with the teens", () => {
  const cases = { 1: "1st", 2: "2nd", 3: "3rd", 4: "4th", 11: "11th", 12: "12th", 13: "13th", 21: "21st", 22: "22nd",
    23: "23rd", 34: "34th", 48: "48th", 101: "101st", 111: "111th", 112: "112th", 113: "113th", 122: "122nd" };
  for (const [n, words] of Object.entries(cases)) { assert.equal(app.ordinal(Number(n)), words); }
});

test("billing is the 0-based order plus one; a missing order says so", () => {
  assert.equal(app.billed(0), "Billed 1st");
  assert.equal(app.billed(33), "Billed 34th");
  assert.equal(app.billed(46), "Billed 47th");
  assert.equal(app.billed(47), "Billed 48th");
  assert.equal(app.billed(null), "Billing unknown");
});

test("plurals and thousands", () => {
  assert.equal(app.plural(1, "hit", "hits"), "1 hit");
  assert.equal(app.plural(0, "hit", "hits"), "0 hits");
  assert.equal(app.plural(157, "episode", "episodes"), "157 episodes");
  assert.equal(app.plural(2206, "movie", "movies"), "2,206 movies");
});

test("money is spelled out: whole millions, then one decimal from $1 billion", () => {
  assert.equal(app.money(288383523, SETTINGS), "$288 million");
  assert.equal(app.money(39053061, SETTINGS), "$39 million");
  assert.equal(app.money(1123794079, SETTINGS), "$1.1 billion");
  assert.equal(app.money(2942661253, SETTINGS), "$2.9 billion");
  assert.equal(app.money(2000000000, SETTINGS), "$2.0 billion");
  assert.equal(app.money(1000000000, SETTINGS), "$1.0 billion");
  assert.equal(app.money(20440, SETTINGS), "under $1 million");
  for (const m of model.movies) {
    if (m.revenue !== null) { assert.doesNotMatch(app.money(m.revenue, SETTINGS), /\d[MB]\b|\$0|,\d{3} million/); }
  }
});

test("a rounded amount never reaches a setting the movie did not reach", () => {
  assert.equal(app.money(199603202, SETTINGS), "$199 million");
  assert.equal(app.money(24800000, SETTINGS), "$24 million");
  assert.equal(app.money(999700000, SETTINGS), "$999 million");
  assert.equal(app.money(999700000, []), "$999 million");
  assert.equal(app.money(200000000, SETTINGS), "$200 million");
  assert.equal(app.money(760928081, SETTINGS), "$761 million");      // ordinary rounding everywhere else
  for (const m of model.movies) {
    if (m.revenue === null) { continue; }
    const shown = app.money(m.revenue, SETTINGS);
    for (const s of SETTINGS) {
      const label = s === 1000 ? "$1.0 billion" : "$" + s + " million";
      if (shown === label) { assert.ok(m.revenue >= million(s), m.title + " shown as " + shown); }
    }
  }
});

test("dates read as December 8, 2026", () => {
  assert.equal(app.longDate("2026-12-08"), "December 8, 2026");
  assert.equal(app.longDate("2027-01-31"), "January 31, 2027");
  assert.equal(app.longDate("12/08/2026"), "");
});

test("data older than 180 days is expired; an unreadable date is expired", () => {
  const day = 86400000, pulled = Date.UTC(2026, 11, 8);
  assert.equal(app.isExpired("2026-12-08", pulled), false);
  assert.equal(app.isExpired("2026-12-08", pulled + 180 * day), false);
  assert.equal(app.isExpired("2026-12-08", pulled + 180 * day + 1), true);
  assert.equal(app.isExpired("soon", pulled), true);
  assert.equal(app.isExpired(undefined, pulled), true);
});

test("search text ignores case and accents, and four letters that carry their mark inside", () => {
  assert.equal(app.fold("Zo\u00eb KIRK"), "zoe kirk");
  assert.equal(app.fold("S\u00f8ren \u0110or\u0111e \u0141\u00f3d\u017a Stra\u00dfe"), "soren dorde lodz strasse");
  // The one name in the data that needs it.
  const soren = [...model.byId.values()].filter((p) => /S\u00f8ren/.test(p.name));
  if (FIRST_PULL) {
    assert.equal(soren.length, 1);
    assert.equal(app.matches(soren[0], app.fold("soren")), true);
  }
});

test("a file of the wrong shape gives no model; bad records are skipped", () => {
  const one = { id: 1, name: "A", episodes: 12, characters: ["X"] };
  const film = { id: 10, title: "Known", year: 2000, revenue: 5e8, cast: [[1, 0]] };
  for (const bad of [undefined, null, {}, { people: [], movies: [] }, { people: [one], movies: [film], fetched: "x" },
    { people: {}, movies: [film], fetched: "2026-12-08" },
    // An empty list is a broken pull, never a cast with no movies: the page must say the data did not load.
    { people: [], movies: [], fetched: "2026-12-08" }, { people: [], movies: [film], fetched: "2026-12-08" },
    { people: [one], movies: [], fetched: "2026-12-08" }, { people: [one], fetched: "2026-12-08" },
    { movies: [film], fetched: "2026-12-08" },
    // Records that all fail validation leave an empty list too.
    { people: [{ id: "1", name: "A", episodes: 1, characters: [] }], movies: [film], fetched: "2026-12-08" },
    { people: [one], movies: [{ id: 10, title: "No cast we know", year: 2000, revenue: 5e8, cast: [[99, 0]] }], fetched: "2026-12-08" }]) {
    assert.equal(app.buildModel(bad), null, JSON.stringify(bad));
  }
  assert.notEqual(app.buildModel({ people: [one], movies: [film], fetched: "2026-12-08" }), null);
  const m = app.buildModel({ fetched: "2026-12-08", people: [
    { id: 1, name: "A", episodes: 12, characters: ["X", 7, ""] }, { id: "2", name: "B", episodes: 1, characters: [] }, null,
  ], movies: [
    { id: 10, title: "Known", year: 2000, revenue: 5e8, cast: [[1, 0], [99, 1], "x"] },
    { id: 11, title: "Zero is not a revenue", year: 2000, revenue: 0, cast: [[1, 0]] },
    { id: 12, title: "Nobody we know", year: 2000, revenue: 5e8, cast: [[99, 0]] },
    { id: 13, title: "Unknown", year: 2000, revenue: null, cast: [[1, null]] },
  ] });
  assert.equal(m.byId.size, 1);
  assert.equal(m.byId.get(1).character, "X");
  assert.deepEqual(m.movies.map((x) => x.id), [10, 13]);
  assert.deepEqual(m.unknown.map((x) => x.id), [13]);
  assert.equal(m.byId.get(1).credits.length, 1);
});

test("the published file holds only the allowed fields", () => {
  assert.deepEqual(Object.keys(data), ["source", "fetched", "tv_ids", "people", "movies"]);
  assert.deepEqual([...data.tv_ids], [4586, 68799]);
  for (const p of data.people) { assert.deepEqual(Object.keys(p), ["id", "name", "episodes", "characters"]); }
  for (const m of data.movies) {
    assert.deepEqual(Object.keys(m), ["id", "title", "year", "revenue", "cast"]);
    assert.ok(m.revenue === null || (Number.isSafeInteger(m.revenue) && m.revenue > 0), m.title);
    assert.ok(m.cast.length >= 1);
  }
  assert.equal(model.movies.length, data.movies.length, "the page reads every record the script wrote");
  assert.equal(model.byId.size, data.people.length);
});

test("regulars have 10 or more episodes, guests fewer, and nobody is in both", () => {
  assert.ok(model.regulars.length > 0 && model.guests.length > 0);
  assert.ok(model.regulars.every((p) => p.episodes >= app.REGULAR_MIN_EPISODES));
  assert.ok(model.guests.every((p) => p.episodes < app.REGULAR_MIN_EPISODES && p.episodes >= 1));
  assert.equal(model.regulars.length + model.guests.length, model.byId.size);
});

test("at every setting: hits are at or over it, unknown box office is never a hit, order is by hits then biggest movie", () => {
  for (const s of SETTINGS) {
    for (const group of [model.regulars, model.guests]) {
      const list = app.ranked(group, million(s));
      assert.equal(list.length, group.length);
      list.forEach((entry, i) => {
        assert.ok(entry.hits.every((c) => c.movie.revenue !== null && c.movie.revenue >= million(s)));
        assert.ok(entry.under.every((c) => c.movie.revenue !== null && c.movie.revenue < million(s)));
        assert.ok(entry.under.length <= 2);
        assert.equal(entry.hits.length + entry.person.credits.filter((c) => c.movie.revenue < million(s)).length,
          entry.person.credits.length);
        for (let k = 1; k < entry.hits.length; k++) {
          assert.ok(entry.hits[k - 1].movie.revenue >= entry.hits[k].movie.revenue, "biggest first");
        }
        if (i > 0) {
          const prev = list[i - 1];
          assert.ok(prev.hits.length >= entry.hits.length);
          if (prev.hits.length === entry.hits.length && entry.hits.length > 0) {
            assert.ok(prev.hits[0].movie.revenue >= entry.hits[0].movie.revenue, "ties by the bigger hit");
          }
        }
      });
    }
  }
});

test("the movies nearest under the setting are the two biggest below it", () => {
  const p = model.regulars.find((x) => x.credits.length >= 4);
  const s = p.credits[1].movie.revenue;             // a setting equal to their second-biggest movie
  const t = app.tally(p, s);
  assert.equal(t.hits.length >= 2, true);
  assert.deepEqual(t.under.map((c) => c.movie.id), p.credits.filter((c) => c.movie.revenue < s).slice(0, 2).map((c) => c.movie.id));
});

test("shared movies: two or more in scope, most cast members first, then box office; regulars-only is a subset", () => {
  for (const s of SETTINGS) {
    const regulars = app.sharedMovies(model, million(s), false);
    const everyone = app.sharedMovies(model, million(s), true);
    for (const [list, guests] of [[regulars, false], [everyone, true]]) {
      list.forEach((item, i) => {
        assert.ok(item.cast.length >= 2);
        assert.ok(item.movie.revenue >= million(s));
        assert.ok(guests || item.cast.every((c) => c.person.regular));
        const firstGuest = item.cast.findIndex((c) => !c.person.regular);
        assert.ok(firstGuest === -1 || item.cast.slice(firstGuest).every((c) => !c.person.regular), "regulars first");
        if (i > 0) {
          const prev = list[i - 1];
          assert.ok(prev.cast.length > item.cast.length ||
            (prev.cast.length === item.cast.length && prev.movie.revenue >= item.movie.revenue));
        }
      });
    }
    const all = new Set(everyone.map((x) => x.movie.id));
    assert.ok(regulars.every((x) => all.has(x.movie.id)));
  }
});

test("every published movie, cast member and cast pair can be shown at some setting", () => {
  // The page's own rules, run at all six settings: a row's hits and the lines under them, the named movie
  // beside a regular with no hits, and the unknown-box-office list. Anything else in the file is never rendered.
  const pairs = new Set();
  const people = new Set(model.regulars.map((p) => p.id));
  for (const s of SETTINGS) {
    for (const [group, regular] of [[model.regulars, true], [model.guests, false]]) {
      for (const entry of app.ranked(group, million(s))) {
        const lines = entry.hits.length ? entry.hits.concat(entry.under) : (regular && entry.named ? [entry.named] : []);
        if (entry.hits.length) { people.add(entry.person.id); }
        for (const credit of lines) { pairs.add(credit.movie.id + ":" + entry.person.id); }
      }
    }
  }
  for (const movie of model.unknown) {
    for (const entry of movie.cast) { people.add(entry.person.id); pairs.add(movie.id + ":" + entry.person.id); }
  }
  const unseenPairs = [], unseenMovies = [];
  for (const movie of model.movies) {
    const seen = movie.cast.filter((entry) => pairs.has(movie.id + ":" + entry.person.id));
    if (!seen.length) { unseenMovies.push(movie.title); }
    if (seen.length !== movie.cast.length) { unseenPairs.push(movie.title); }
  }
  const unseenPeople = [...model.byId.values()].filter((p) => !people.has(p.id)).map((p) => p.name);
  assert.deepEqual([unseenMovies.length, unseenPairs.length, unseenPeople.length], [0, 0, 0],
    `never shown: ${unseenMovies.length} movies, ${unseenPairs.length} movies with an unshown cast pair, ${unseenPeople.length} cast members`);
});

test("search matches a character or an actor, any case", () => {
  const p = model.regulars[0];
  assert.equal(app.matches(p, ""), true);
  assert.equal(app.matches(p, app.fold(p.name.slice(0, 4).toUpperCase())), true);
  assert.equal(app.matches(p, app.fold(p.character.slice(0, 3))), true);
  assert.equal(app.matches(p, "zzzzqqq"), false);
});

test("the 2026-12-08 pull: the numbers the request expects", { skip: !FIRST_PULL }, () => {
  const hits = (name) => app.tally(person(name), million(100)).hits;
  assert.equal(model.regulars.length, 44);
  assert.deepEqual([model.byId.size, model.movies.length, model.unknown.length], [694, 3814, 2206]);
  assert.equal(person("Edward Herrmann").character, "Richard Gilmore");
  assert.equal(person("Edward Herrmann").episodes, 153);
  assert.equal(hits("Melissa McCarthy").length, 14);
  assert.equal(hits("Sean Gunn").length, 9);
  assert.equal(hits("Lauren Graham").length, 3);
  assert.equal(hits("Alexis Bledel").length, 1);
  assert.equal(hits("Alexis Bledel")[0].movie.title, "Sin City");

  const endgame = hits("Sean Gunn")[0];
  assert.equal(endgame.movie.title, "Avengers: Endgame");
  assert.equal(app.money(endgame.movie.revenue, SETTINGS), "$2.9 billion");

  const transformers = hits("Keiko Agena")[0];
  assert.equal(transformers.movie.title, "Transformers: Dark of the Moon");
  assert.equal(app.money(transformers.movie.revenue, SETTINGS), "$1.1 billion");
  assert.equal(app.billed(transformers.order), "Billed 34th");

  assert.equal(app.ranked(model.regulars, million(100))[0].person.name, "Melissa McCarthy");
  assert.equal(app.sharedMovies(model, million(100), true)[0].movie.title, "Evan Almighty");
  assert.equal(app.sharedMovies(model, million(100), true)[0].cast.length, 11);
});

test("the 2026-12-08 pull: the movie the request named shows under the setting, at every setting above it", { skip: !FIRST_PULL }, () => {
  const rory = person("Alexis Bledel");
  for (const s of SETTINGS) {
    const t = app.tally(rory, million(s));
    if (s === 25) {
      assert.equal(t.named, null);
      assert.ok(t.hits.some((c) => c.movie.title === "The Sisterhood of the Traveling Pants"));
    } else {
      assert.equal(t.named.movie.title, "The Sisterhood of the Traveling Pants");
      assert.ok(t.under.includes(t.named), "at $" + s + " million");
      assert.ok(t.under.length <= 2);
    }
  }
});

// ---- colors: contrast of the roles in style.css, both schemes

function luminance(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function roles(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
}

test("text is 4.5:1 and the bar, borders, focus ring and the drawing's marks are 3:1, light and dark", () => {
  const css = read("style.css");
  const light = roles(css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)")));
  const dark = roles(css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf("* { box-sizing")));
  for (const [name, c] of [["light", light], ["dark", dark]]) {
    assert.equal(Object.keys(c).length, 15, name);
    for (const [fg, bg, floor] of [
      ["ink", "surface", 4.5], ["muted", "surface", 4.5], ["accent", "surface", 4.5], ["on-accent", "accent", 4.5],
      ["ink", "flash", 4.5], ["muted", "flash", 4.5],
      ["series", "surface", 3], ["border", "surface", 3],
      // The drawing: both kinds of body, the ring on a small movie and the lines, each against the stage.
      ["draw-movie", "surface", 3], ["draw-cast", "surface", 3], ["draw-ring", "surface", 3], ["draw-line", "surface", 3],
    ]) {
      const ratio = contrast(c[fg], c[bg]);
      assert.ok(ratio >= floor, `${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}, needs ${floor}`);
    }
  }
});

// ------------------------------------------------------------------ the drawing

const PHONE_STAGE = { width: 356, height: 355 };     // the stage's drawing area at 390 x 844
const DESK_STAGE = { width: 878, height: 609 };      // and at 1280 x 900
// A stand-in for the browser's text measuring: 7.7 px a letter in bold 14 px, wrapped at the stage's limit.
const nameBoxFor = (stage) => (id) => {
  const person = model.byId.get(id);
  const name = person.regular && person.firstCharacter ? person.firstCharacter : person.name;
  return app.labelBox(name, (text) => text.length * 7.7, stage.width < 600 ? 132 : 220, 18);
};
const namedLayout = (stage, overrides) => app.layoutScene(drawing(overrides), stage, model.maxRevenue, nameBoxFor(stage));
const drawing = (overrides = {}) => app.drawingSet(model, Object.assign(
  { minRevenue: million(100), minEpisodes: 10, sharedOnly: false, query: "", batches: 1 }, overrides));
const EVERY_SETTING = SETTINGS.flatMap((bar) => app.EPISODE_STEPS.map((eps) => ({ minRevenue: million(bar), minEpisodes: eps })));

test("the episode filter has the five steps the picker shows, and 10 is where the lists split", () => {
  assert.deepEqual(app.EPISODE_STEPS, [1, 5, 10, 50, 100]);
  assert.deepEqual(options("eps"), app.EPISODE_STEPS);
  assert.match(read("index.html"), /<option value="10" selected>10 episodes<\/option>/);
  assert.equal(app.REGULAR_MIN_EPISODES, 10);
});

test("who is drawn: cast members at or over the episode setting with a hit; every hit of theirs; a line per credit", () => {
  for (const setting of EVERY_SETTING) {
    const set = drawing(Object.assign({ batches: 99 }, setting));
    const want = [...model.byId.values()].filter((p) => p.episodes >= setting.minEpisodes)
      .map((p) => app.tally(p, setting.minRevenue)).filter((e) => e.hits.length);
    assert.equal(set.people.length, want.length);
    assert.equal(set.total, want.length);
    assert.ok(set.people.every((item) => item.person.episodes >= setting.minEpisodes && item.hits.length > 0));
    const movieIds = new Set(want.flatMap((e) => e.hits.map((c) => c.movie.id)));
    assert.deepEqual(new Set(set.movies.map((m) => m.movie.id)), movieIds);
    assert.ok(set.movies.every((m) => m.movie.revenue >= setting.minRevenue), "only hits are drawn");
    assert.equal(set.lines, want.reduce((sum, e) => sum + e.hits.length, 0));
    assert.equal(set.shared, set.movies.filter((m) => m.cast.length >= 2).length);
    assert.equal(set.leftOut, [...model.byId.values()].filter((p) => p.episodes >= setting.minEpisodes).length - want.length);
  }
});

test("the cap: 40 cast members at a time, the ones with the most hits, ties by episodes", () => {
  assert.equal(app.BATCH, 40);
  const one = drawing({ minEpisodes: 1 });
  assert.equal(one.people.length, 40);
  assert.ok(one.total > 40);
  for (let i = 1; i < one.people.length; i++) {
    const a = one.people[i - 1], b = one.people[i];
    assert.ok(a.hits.length > b.hits.length || (a.hits.length === b.hits.length && a.person.episodes >= b.person.episodes));
  }
  const two = drawing({ minEpisodes: 1, batches: 2 });
  assert.equal(two.people.length, 80);
  assert.deepEqual(two.people.slice(0, 40).map((i) => i.person.id), one.people.map((i) => i.person.id));
  assert.deepEqual(two.groups.map((g) => g.length), [40, 40]);
  assert.equal(drawing().people.length, drawing().total, "no cap at the default");
});

test("the hard ceilings: 2,000 bodies, 10,000 lines, 150 labels", () => {
  assert.deepEqual([app.MAX_BODIES, app.MAX_LINES, app.MAX_LABELS], [2000, 10000, 150]);
  assert.equal(app.withinCaps(2000, 10000), true);
  assert.equal(app.withinCaps(2001, 0), false);
  assert.equal(app.withinCaps(0, 10001), false);
  // The real data never reaches them, even with every group shown at the widest setting.
  const widest = drawing({ minRevenue: million(25), minEpisodes: 1, batches: 99 });
  assert.equal(app.withinCaps(widest.people.length + widest.movies.length + widest.hollow.length, widest.lines), true);
});

test("the shared-only switch is judged on the cast members actually drawn: every movie has two or more of them, at every choice and every group count", () => {
  const set = drawing({ sharedOnly: true });
  assert.ok(set.movies.length > 0);
  assert.equal(set.movies.length, drawing().shared);
  // Where the cap of 40 applies: the case the switch got wrong when it counted cast members who were not drawn.
  for (const setting of EVERY_SETTING) {
    let before = null;
    for (const batches of [1, 2, 3, 99]) {
      const shared = drawing(Object.assign({ sharedOnly: true, batches }, setting));
      assert.ok(shared.movies.every((m) => m.cast.length >= 2), "a movie with one drawn cast member at " + JSON.stringify(setting) + " x" + batches);
      assert.ok(shared.people.every((item) => item.shown.length > 0), "a cast member with no movie");
      assert.equal(shared.shared, shared.movies.length);
      assert.ok(shared.people.length <= 40 * batches);
      const drawnIds = new Set(shared.people.map((item) => item.person.id));
      assert.ok(shared.movies.every((m) => m.cast.every((entry) => drawnIds.has(entry.person.id))));
      assert.deepEqual(shared.groups.flat().map((item) => item.person.id).sort(), [...drawnIds].sort());
      assert.ok(shared.groups.every((members) => members.length > 0));
      // Adding a group never takes away, regroups or re-homes what was already drawn.
      if (before) {
        const groupNow = new Map(shared.groups.flatMap((members, at) => members.map((item) => [item.person.id, at])));
        before.groups.forEach((members, at) => members.forEach((item) => assert.equal(groupNow.get(item.person.id), at)));
        const movieNow = new Map(shared.movies.map((m) => [m.movie.id, m.batch]));
        before.movies.forEach((m) => assert.equal(movieNow.get(m.movie.id), m.batch));
      }
      before = shared;
    }
  }
  const capped = drawing({ sharedOnly: true, minRevenue: million(25), minEpisodes: 1 });
  assert.ok(capped.total > 40 && capped.movies.length > 20, "the cap is in play here");
  // And the layout of the first group does not move when the second is added, with the switch on.
  const one = app.layoutScene(capped, DESK_STAGE, model.maxRevenue);
  const two = app.layoutScene(drawing({ sharedOnly: true, minRevenue: million(25), minEpisodes: 1, batches: 2 }), DESK_STAGE, model.maxRevenue);
  const later = new Map(two.bodies.map((b) => [b.key, b]));
  for (const body of one.bodies) { assert.deepEqual([later.get(body.key).x, later.get(body.key).y, later.get(body.key).z], [body.x, body.y, body.z], body.key); }
});

test("search in the drawing: a matching cast member stays with every movie; a matching movie stays with its cast", () => {
  const byName = drawing({ query: app.fold("Kirk Gleason") });
  assert.equal(byName.people.length, 1);
  assert.equal(byName.people[0].found, true);
  assert.equal(byName.movies.length, byName.people[0].hits.length);
  const byTitle = drawing({ query: app.fold("GUARDIANS of the") });
  assert.ok(byTitle.movies.length >= 1);
  assert.ok(byTitle.movies.every((m) => m.found && /guardians of the/i.test(m.movie.title)));
  assert.ok(byTitle.people.length >= 2 && byTitle.people.every((item) => !item.found));
  assert.equal(byTitle.beforeSearch, drawing().total);
  assert.equal(drawing({ query: "zzzzqq" }).people.length, 0);
  assert.equal(drawing({ query: ".*" }).people.length, 0, "never read as a pattern");
});

test("order around the middle: cast members who share a movie sit next to each other", () => {
  const order = drawing().groups[0];
  const at = (id) => order.findIndex((item) => item.person.id === id);
  let adjacent = 0, pairs = 0;
  for (const movie of drawing().movies.filter((m) => m.cast.length === 2)) {
    pairs += 1;
    if (Math.abs(at(movie.cast[0].person.id) - at(movie.cast[1].person.id)) === 1) { adjacent += 1; }
  }
  assert.ok(pairs >= 1);
  assert.equal(adjacent, pairs);
  assert.equal(new Set(order.map((item) => item.person.id)).size, order.length);
});

test("size: radius is R_max times the square root of box office over the largest; no floor; one scale", () => {
  assert.deepEqual([app.sizesFor(356).rMax, app.sizesFor(878).rMax], [24, 32]);
  assert.equal(app.movieRadius(model.maxRevenue, model.maxRevenue, 24), 24);
  assert.equal(app.movieRadius(0, model.maxRevenue, 24), 0);
  assert.ok(Math.abs(app.movieRadius(model.maxRevenue / 4, model.maxRevenue, 24) - 12) < 1e-9, "a quarter of the box office is half the radius");
  assert.ok(app.movieRadius(25e6, model.maxRevenue, 24) < 2.3, "a $25 million movie is not padded up");
  for (const stage of [PHONE_STAGE, DESK_STAGE]) {
    for (const bar of [25, 100]) {
      const set = drawing({ minRevenue: million(bar) });
      const layout = app.layoutScene(set, stage, model.maxRevenue);
      const movies = layout.bodies.filter((b) => b.kind === "m");
      const biggest = movies.reduce((a, b) => (a.r > b.r ? a : b));
      for (const body of movies) {
        const revenue = model.movieById.get(body.id).revenue;
        // Disc area on screen is in proportion to box office: r squared over revenue is one constant.
        assert.ok(Math.abs((body.r * body.r) / revenue - (biggest.r * biggest.r) / model.movieById.get(biggest.id).revenue) < 1e-12);
        assert.ok(Math.abs(body.r - layout.rMax * Math.sqrt(revenue / model.maxRevenue)) < 1e-9);
      }
      assert.ok(layout.bodies.filter((b) => b.kind === "p").every((b) => b.r === app.CUBE / 2), "every cube is one size");
    }
  }
});

test("positions: the same input gives the same numbers, all finite, with no randomness in the sources", () => {
  for (const setting of EVERY_SETTING) {
    for (const stage of [PHONE_STAGE, DESK_STAGE]) {
      const first = app.layoutScene(drawing(setting), stage, model.maxRevenue);
      const again = app.layoutScene(drawing(setting), stage, model.maxRevenue);
      assert.deepEqual(first, again);
      for (const body of first.bodies) {
        assert.ok([body.x, body.y, body.z, body.r].every(Number.isFinite), body.key);
      }
      assert.ok(first.fit > 0 && first.fit <= 1);
      assert.equal(first.bodies.length, new Set(first.bodies.map((b) => b.key)).size, "each body once");
    }
  }
  for (const name of ["logic.js", "app.js", "stage.js"]) {
    assert.doesNotMatch(read(name), /Math\.random|Date\.now\(\)\s*%|performance\.now/, name);
  }
});

test("the starting view fits everything in the stage with the 16 px margin; at the default nothing is drawn smaller than its size", () => {
  for (const setting of EVERY_SETTING) {
    for (const stage of [PHONE_STAGE, DESK_STAGE]) {
      const layout = app.layoutScene(drawing(setting), stage, model.maxRevenue);
      const view = app.resetView(layout, stage);
      for (const body of layout.bodies) {
        const at = app.project(view, body), edge = app.reach(body) * view.zoom;
        assert.ok(at.x - edge >= app.MARGIN - 0.5 && at.x + edge <= stage.width - app.MARGIN + 0.5, "x " + body.key);
        assert.ok(at.y - edge >= app.MARGIN - 0.5 && at.y + edge <= stage.height - app.MARGIN + 0.5, "y " + body.key);
      }
    }
  }
  // With every name given its place, the wide stage still shows the default at full size; a phone
  // cannot (26 names take most of it), so there the starting zoom is smaller and the key follows it.
  assert.equal(namedLayout(DESK_STAGE).fit, 1);
  const phone = namedLayout(PHONE_STAGE).fit;
  assert.ok(phone >= 0.25 && phone < 1, "phone starting zoom " + phone);
});

test("at the default, no body starts out hidden behind another, and no cast member's movies reach into another's", () => {
  for (const stage of [PHONE_STAGE, DESK_STAGE]) {
    for (const layout of [app.layoutScene(drawing(), stage, model.maxRevenue), namedLayout(stage)]) {
      const view = app.resetView(layout, stage);
      assert.equal(app.hiddenBodies(layout.bodies, view), 0);
      // Each cube and the movies around it stay inside their own disc on the stage: cubes are at least 2 x 15 px apart.
      const cubes = layout.bodies.filter((b) => b.kind === "p").map((b) => app.project(view, b));
      cubes.forEach((a, i) => cubes.forEach((b, j) => {
        if (i < j) { assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 2 * 15 * view.zoom, "cubes " + i + " and " + j); }
      }));
    }
  }
});

/* What the stage hands the label placer at a view: every body on screen, and the cube's outline there. */
function onScreen(layout, stage, view) {
  const cube = app.cubeOutline(app.CUBE / 2 * view.zoom, view.azimuth, view.tilt);
  const flat = layout.bodies.map((b) => {
    const at = app.project(view, b);
    const r = b.kind === "p" ? 0 : b.r * view.zoom;
    return { x: at.x, y: at.y, rx: b.kind === "p" ? cube.rx : r, ry: b.kind === "p" ? cube.ry : r, kind: b.kind,
      shown: at.x >= 0 && at.y >= 0 && at.x <= stage.width && at.y <= stage.height };
  });
  return { cube, flat };
}
/* Labels in the stage's order (names by hits, then titles by box office), placed; with the rules checked:
 * each within 4 px of its own body's outline and not on it, on no cube, on no other label, and a title on no other movie. */
function placeAndCheck(layout, stage, view, where) {
  const { cube, flat } = onScreen(layout, stage, view);
  const hits = new Map(drawing().people.map((item, at) => [item.person.id, at]));
  const names = layout.bodies.map((b, at) => ({ b, at })).filter((x) => x.b.kind === "p" && flat[x.at].shown)
    .sort((a, c) => hits.get(a.b.id) - hits.get(c.b.id))
    .map(({ b, at }) => Object.assign({ self: at, x: flat[at].x, y: flat[at].y, rx: cube.rx, ry: cube.ry, first: true, prefer: b.nameAt }, nameBoxFor(stage)(b.id)));
  const titles = layout.bodies.map((b, at) => ({ b, at })).filter((x) => x.b.kind === "m" && flat[x.at].shown)
    .map(({ b, at }) => ({ self: at, x: flat[at].x, y: flat[at].y, rx: flat[at].rx, ry: flat[at].ry, w: Math.ceil(model.movieById.get(b.id).title.length * 7) + 2, h: 18 }));
  const all = names.concat(titles);
  const places = app.placeLabels(all, flat, stage, app.MAX_LABELS, cube);
  const boxes = [];
  places.forEach((place, i) => {
    if (!place) { return; }
    const item = all[i], own = flat[item.self];
    const corners = app.boxCorners(place.left - own.x, place.top - own.y, item.w, item.h);
    const gap = own.kind === "p" ? app.convexGap(corners, cube.points)
      : Math.hypot(Math.max(place.left - own.x, 0, own.x - place.left - item.w), Math.max(place.top - own.y, 0, own.y - place.top - item.h)) - own.rx;
    assert.ok(gap > 0.5 && gap <= 4, where + ": label " + i + " is " + gap.toFixed(2) + " px from its body");
    flat.forEach((other, at) => {
      if (at === item.self || !other.shown) { return; }
      if (other.kind === "p") {
        assert.ok(app.convexGap(app.boxCorners(place.left - other.x, place.top - other.y, item.w, item.h), cube.points) > 0, where + ": label " + i + " lies over a cube");
      } else if (!item.first) {
        const d = Math.hypot(Math.max(place.left - other.x, 0, other.x - place.left - item.w), Math.max(place.top - other.y, 0, other.y - place.top - item.h));
        assert.ok(d >= other.rx - 1e-9, where + ": title " + i + " lies over another movie");
      }
    });
    boxes.forEach((box) => assert.ok(place.left + item.w <= box.l || box.r <= place.left || place.top + item.h <= box.t || box.b <= place.top, where + ": labels overlap"));
    boxes.push({ l: place.left, t: place.top, r: place.left + item.w, b: place.top + item.h });
  });
  return { names: places.slice(0, names.length).filter(Boolean).length, cubes: names.length, places, all };
}

test("every cast member's name has its place: touching its cube, on no other cube and no other name, at both stage sizes", () => {
  for (const stage of [PHONE_STAGE, DESK_STAGE]) {
    const layout = namedLayout(stage);
    const view = app.resetView(layout, stage);
    const placed = placeAndCheck(layout, stage, view, stage.width + " px at the starting view");
    assert.deepEqual([placed.names, placed.cubes], [26, 26], "26 of 26 named at " + stage.width + " px");
    const cube = app.cubeOutline(app.CUBE / 2 * view.zoom, view.azimuth, view.tilt);
    placed.places.slice(0, 26).forEach((place, i) => {
      const item = placed.all[i];
      const want = app.flushPlaces(item.x, item.y, cube, item.w, item.h)[item.prefer];
      assert.ok(Math.abs(place.left - want.left) <= 0.5 && Math.abs(place.top - want.top) <= 0.5, "the name sits where the layout kept room for it");
    });
  }
  assert.equal(app.LABEL_GAP, 2);
});

test("labels keep their rules when the view is turned, tilted and zoomed: a cube is its six-sided outline, not a box or an ellipse", () => {
  const degrees = Math.PI / 180;
  let views = 0;
  for (const stage of [PHONE_STAGE, DESK_STAGE]) {
    const layout = namedLayout(stage);
    for (const turn of [-90, -35, 0, 15, 35, 60, 180]) {
      for (const tilt of [-80, -40, 20, 70, 80]) {
        for (const zoom of [1, 3.375]) {
          const view = { azimuth: turn * degrees, tilt: tilt * degrees, zoom: layout.fit * zoom, center: layout.center, width: stage.width, height: stage.height };
          placeAndCheck(layout, stage, view, `${stage.width} px, turn ${turn}, tilt ${tilt}, zoom ${zoom}`);
          views += 1;
        }
      }
    }
  }
  assert.equal(views, 140);
});

test("a later group goes outside, and what was drawn does not move", () => {
  const setting = { minEpisodes: 1 };
  const one = app.layoutScene(drawing(Object.assign({ batches: 1 }, setting)), DESK_STAGE, model.maxRevenue);
  const two = app.layoutScene(drawing(Object.assign({ batches: 2 }, setting)), DESK_STAGE, model.maxRevenue);
  const later = new Map(two.bodies.map((b) => [b.key, b]));
  for (const body of one.bodies) {
    const now = later.get(body.key);
    assert.deepEqual([now.x, now.y, now.z, now.r], [body.x, body.y, body.z, body.r], body.key);
  }
  const far = (b) => Math.hypot(b.x, b.y, b.z);
  const firstCubes = one.bodies.filter((b) => b.kind === "p"), firstKeys = new Set(one.bodies.map((b) => b.key));
  const newCubes = two.bodies.filter((b) => b.kind === "p" && !firstKeys.has(b.key));
  assert.equal(newCubes.length, 40);
  assert.ok(Math.min(...newCubes.map(far)) > firstCubes.map(far).sort((a, b) => a - b)[Math.floor(firstCubes.length / 2)], "new cubes sit farther out");
  assert.ok(two.lines.length > one.lines.length);
});

test("every group at the widest setting still lays out: each body once, all finite, inside the ceilings", () => {
  for (const stage of [PHONE_STAGE, DESK_STAGE]) {
    const set = drawing({ minRevenue: million(25), minEpisodes: 1, batches: 99 });
    const layout = app.layoutScene(set, stage, model.maxRevenue, nameBoxFor(stage));
    assert.equal(layout.bodies.length, set.people.length + set.movies.length + set.hollow.length);
    assert.ok(layout.bodies.every((b) => [b.x, b.y, b.z, b.r].every(Number.isFinite)));
    assert.ok(layout.fit > 0 && layout.fit <= 1);
    assert.equal(app.withinCaps(layout.bodies.length, layout.lines.length), true);
  }
});

test("lines join each drawn movie to each drawn cast member in it; the hollow movie has none", () => {
  const set = drawing();
  const layout = app.layoutScene(set, PHONE_STAGE, model.maxRevenue);
  assert.equal(layout.lines.length, set.lines);
  const drawnPairs = new Set(layout.lines.map(([a, b]) => layout.bodies[a].key + ">" + layout.bodies[b].key));
  for (const movie of set.movies) {
    for (const entry of movie.cast) { assert.ok(drawnPairs.has("m" + movie.movie.id + ">p" + entry.person.id)); }
  }
  const hollow = layout.bodies.filter((b) => b.hollow);
  assert.equal(hollow.length, set.hollow.length);
  for (const body of hollow) {
    assert.ok(layout.lines.every(([a, b]) => layout.bodies[a] !== body && layout.bodies[b] !== body));
  }
});

test("the 2026-12-08 pull: the drawing at the default", { skip: !FIRST_PULL }, () => {
  const set = drawing();
  assert.deepEqual([set.people.length, set.movies.length, set.shared, set.lines, set.leftOut], [26, 75, 5, 80, 18]);
  assert.deepEqual(set.groups[0].slice(0, 5).map((item) => item.person.firstCharacter),
    ["Sookie St. James", "Kirk Gleason", "Mitchum Huntzberger", "Morey Dell", "Dean Forester"]);
  assert.deepEqual(set.hollow.map((h) => [h.movie.title, h.person.name]), [["The Sisterhood of the Traveling Pants", "Alexis Bledel"]]);
  assert.equal(drawing({ minRevenue: million(25) }).hollow.length, 0, "at $25 million it is a hit and is drawn like any other");
  assert.equal(model.movieById.get(set.movies[0].movie.id).title, "Avengers: Endgame");
});

test("labels: wrapped by words, never cut; each touches its own body, on no other label and no cube; a title on no other movie", () => {
  const measure = (text) => text.length * 7;
  assert.deepEqual(app.labelBox("Mitchum Huntzberger", measure, 140, 18), { lines: ["Mitchum Huntzberger"], w: 135, h: 18 });
  assert.deepEqual(app.labelBox("Mitchum Huntzberger", measure, 132, 18), { lines: ["Mitchum", "Huntzberger"], w: 79, h: 36 });
  assert.deepEqual(app.labelBox("Mission: Impossible - The Final Reckoning", measure, 132, 18).lines,
    ["Mission:", "Impossible - The", "Final Reckoning"]);
  assert.deepEqual(app.labelBox("Supercalifragilisticexpialidocious", measure, 50, 18).lines, ["Supercalifragilisticexpialidocious"]);

  const bounds = { width: 300, height: 200 };
  const outline = app.cubeOutline(10, 0, 20 * Math.PI / 180);
  const movie = (x, y, r) => ({ x, y, rx: r, ry: r, kind: "m", shown: true });
  const cube = (x, y) => ({ x, y, rx: outline.rx, ry: outline.ry, kind: "p", shown: true });
  const label = (bodies, self, extra) => Object.assign({ self, x: bodies[self].x, y: bodies[self].y, rx: bodies[self].rx, ry: bodies[self].ry, w: 70, h: 18 }, extra);
  const place = (candidates, bodies, limit = 150) => app.placeLabels(candidates, bodies, bounds, limit, outline);
  const rect = (at) => ({ l: at.left, t: at.top, r: at.left + 70, b: at.top + 18 });
  const apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
  const gap = (box, body) => Math.hypot(Math.max(box.l - body.x, 0, body.x - box.r), Math.max(box.t - body.y, 0, body.y - box.b)) - body.rx;

  // The eight places around a movie, in order, each 2 px from its outline.
  const eight = app.flushPlaces(100, 100, { rx: 10, ry: 10 }, 70, 18);
  assert.deepEqual(eight.map((p) => p.side), ["after", "before", "below", "above", "after", "before", "after", "before"]);
  for (const at of eight) { assert.ok(Math.abs(gap(rect(at), movie(100, 100, 10)) - 2) < 0.01, "flush: " + JSON.stringify(at)); }
  // And around a cube: each 2 px from the six-sided outline, at any view.
  for (const [turn, tilt] of [[0, 20], [0.6, 20], [0, 70], [1.57, -40]]) {
    const shape = app.cubeOutline(10, turn, tilt * Math.PI / 180);
    assert.ok(shape.points.length >= 4 && shape.points.length <= 6);
    for (const at of app.flushPlaces(0, 0, shape, 70, 18)) {
      const d = app.convexGap(app.boxCorners(at.left, at.top, 70, 18), shape.points);
      assert.ok(Math.abs(d - 2) < 0.01, `flush to a cube at turn ${turn}, tilt ${tilt}: ${d}`);
    }
  }

  // Alone: the first place, after the body.
  const alone = [movie(100, 100, 10)];
  assert.deepEqual(place([label(alone, 0)], alone), [{ left: 112, top: 91, side: "after", folded: false }]);
  // At the stage's right edge it goes before the body; it is never cut.
  const atEdge = [movie(280, 100, 10)];
  assert.equal(place([label(atEdge, 0)], atEdge)[0].side, "before");
  // A stage too small for it: not drawn, never squeezed.
  assert.deepEqual(app.placeLabels([{ self: 0, x: 20, y: 20, rx: 10, ry: 10, w: 70, h: 18 }], [movie(20, 20, 10)], { width: 60, height: 40 }, 150, outline), [null]);

  // Two bodies whose labels want the same place: the second takes its next one; they never touch.
  const pair = [movie(100, 60, 4), movie(130, 60, 4)];
  const both = place([label(pair, 0), label(pair, 1)], pair);
  assert.ok(both[0] && both[1] && apart(rect(both[0]), rect(both[1])));
  assert.ok(Math.abs(gap(rect(both[1]), pair[1]) - 2) < 0.6, "and it still touches its own body");
  assert.ok(gap(rect(both[1]), pair[0]) >= 0 && gap(rect(both[0]), pair[1]) >= 0, "neither title lies over the other's movie");

  // A cube in the way is never covered, by a title or a name.
  const byCube = [movie(100, 100, 6), cube(140, 100)];
  const offCube = place([label(byCube, 0)], byCube)[0];
  assert.equal(offCube.side, "before");
  assert.ok(app.convexGap(app.boxCorners(offCube.left - 140, offCube.top - 100, 70, 18), outline.points) > 0);
  // A movie in the way: a title never lies over it; a cast member's name may.
  const byMovie = [movie(100, 100, 6), movie(140, 100, 12)];
  assert.equal(place([label(byMovie, 0)], byMovie)[0].side, "before", "a title goes where no other movie is");
  assert.equal(place([label(byMovie, 0, { first: true })], byMovie)[0].side, "after", "a name takes the first good place, over a movie or not");
  const ringed = [movie(150, 100, 6)];
  for (let k = 0; k < 16; k++) { ringed.push(movie(150 + 60 * Math.cos(k * Math.PI / 8), 100 + 40 * Math.sin(k * Math.PI / 8), 14)); }
  assert.deepEqual(place([label(ringed, 0)], ringed), [null], "ringed by movies, a title is left out");
  assert.notEqual(place([label(ringed, 0, { first: true })], ringed)[0], null, "a name is not");
  // Ringed by cubes there is no good place for either.
  const boxedIn = [movie(150, 100, 6)];
  for (let k = 0; k < 16; k++) { boxedIn.push(cube(150 + 50 * Math.cos(k * Math.PI / 8), 100 + 34 * Math.sin(k * Math.PI / 8))); }
  assert.deepEqual(place([label(boxedIn, 0, { first: true })], boxedIn), [null]);
  // A label that clears a cube's corner where its box would not: the outline is what counts.
  const corner = [movie(100, 100, 4), cube(100 + 6 + 70 + outline.rx - 3, 100 - 9 - outline.ry + 3)];
  assert.equal(place([label(corner, 0)], corner)[0].side, "after", "its box overlaps the cube's box by 3 px at a corner the cube does not fill");

  // With no room on one line, the same label folded onto two lines is tried in the same places.
  const tight = [movie(150, 100, 6), cube(100, 100), cube(200, 100), cube(150, 60), cube(150, 140)];
  assert.deepEqual(place([label(tight, 0)], tight), [null]);
  const folded = place([label(tight, 0, { w: 70, folded: { w: 24, h: 36 } })], tight)[0];
  assert.equal(folded && folded.folded, true);

  // The place kept for a name, or the side a title faces, is tried first; the ceiling on labels holds.
  assert.equal(place([label(alone, 0, { prefer: 2 })], alone)[0].side, "below");
  assert.deepEqual([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([x, y]) => app.placeFacing(x, y)), [0, 4, 2, 5, 1, 7, 3, 6]);
  const many = [movie(40, 40, 5), movie(40, 100, 5), movie(40, 160, 5)];
  assert.equal(place(many.map((b, i) => label(many, i)), many, 2).filter(Boolean).length, 2);
});

test("a cube's outline on screen: six corners, wider than its side when a corner faces the reader, and it changes with the view", () => {
  const start = app.cubeOutline(10, 0, 20 * Math.PI / 180);
  assert.equal(start.points.length, 6);
  assert.ok(Math.abs(start.rx - 10 * (Math.cos(35 * Math.PI / 180) + Math.sin(35 * Math.PI / 180))) < 1e-9);
  assert.ok(start.ry > 10 && start.ry < 17.4);
  assert.ok(start.points.every((p) => Math.abs(p.x) <= start.rx + 1e-9 && Math.abs(p.y) <= start.ry + 1e-9));
  // The shape does not fill its box: the box's corners lie outside it.
  assert.ok(app.convexGap([{ x: start.rx - 0.5, y: start.ry - 0.5 }, { x: start.rx, y: start.ry - 0.5 }, { x: start.rx, y: start.ry }, { x: start.rx - 0.5, y: start.ry }], start.points) > 0);
  assert.equal(app.cubeOutline(10, 0, 0).points.length, 4, "seen level and square on, a cube shows four corners");
  assert.ok(Math.abs(app.cubeOutline(10, 0, 0).ry - 10) < 1e-9);
  assert.notDeepEqual(app.cubeOutline(10, 0.6, 20 * Math.PI / 180).points, start.points);
  // Two boxes: apart, touching and overlapping.
  assert.equal(app.convexGap(app.boxCorners(0, 0, 10, 10), app.boxCorners(13, 0, 10, 10)), 3);
  assert.equal(app.convexGap(app.boxCorners(0, 0, 10, 10), app.boxCorners(13, 14, 10, 10)), 5);
  assert.equal(app.convexGap(app.boxCorners(0, 0, 10, 10), app.boxCorners(5, 5, 10, 10)), 0);
});

test("a tap picks the nearest body within 22 px, or inside a big disc; ties go to the cast member, then the larger movie", () => {
  assert.equal(app.PICK_REACH, 22);
  const bodies = [{ x: 100, y: 100, r: 3, kind: "m" }, { x: 160, y: 100, r: 15, kind: "p" }, { x: 300, y: 100, r: 60, kind: "m" }];
  assert.equal(app.pickBody(bodies, 110, 100), 0);
  assert.equal(app.pickBody(bodies, 100, 121.9), 0, "a 3 px dot is reachable from 21.9 px away");
  assert.equal(app.pickBody(bodies, 100, 123), -1);
  assert.equal(app.pickBody(bodies, 130, 100), -1, "30 px from both: out of reach of either");
  assert.equal(app.pickBody([{ x: 100, y: 100, r: 3, kind: "m" }, { x: 140, y: 100, r: 15, kind: "p" }], 120, 100), 1, "tie: the cast member");
  assert.equal(app.pickBody([{ x: 100, y: 100, r: 3, kind: "m" }, { x: 140, y: 100, r: 9, kind: "m" }], 120, 100), 1, "tie: the larger movie");
  assert.equal(app.pickBody(bodies, 350, 100), 2, "inside a large disc, past 22 px from its center");
  assert.equal(app.pickBody(bodies, 10, 10), -1);
  // Every body a tap could mean, nearest first: a second tap on the same spot takes the next.
  const close = [{ x: 100, y: 100, r: 3, kind: "m" }, { x: 110, y: 100, r: 15, kind: "p" }, { x: 96, y: 108, r: 5, kind: "m" }, { x: 200, y: 100, r: 5, kind: "m" }];
  assert.deepEqual(app.pickBodies(close, 101, 100), [0, 1, 2]);
  assert.deepEqual(app.pickBodies(close, 300, 300), []);
});

test("a new group is laid out without redoing the earlier ones, and gives the same picture as laying it all out afresh", () => {
  const setting = { minRevenue: million(25), minEpisodes: 1 };
  let grown = null;
  for (let batches = 1; batches <= 13; batches++) {
    const set = drawing(Object.assign({ batches }, setting));
    grown = app.layoutScene(set, PHONE_STAGE, model.maxRevenue, nameBoxFor(PHONE_STAGE), grown);
    if (batches === 1 || batches === 4 || batches === 13) {
      assert.deepEqual(grown, app.layoutScene(set, PHONE_STAGE, model.maxRevenue, nameBoxFor(PHONE_STAGE)), batches + " groups");
    }
  }
  assert.equal(grown.bodies.length, 1619);
  // A different stage, or different choices, starts afresh instead of growing the wrong picture.
  const other = drawing({ minRevenue: million(50), minEpisodes: 1, batches: 2 });
  assert.deepEqual(app.layoutScene(other, PHONE_STAGE, model.maxRevenue, nameBoxFor(PHONE_STAGE), grown), app.layoutScene(other, PHONE_STAGE, model.maxRevenue, nameBoxFor(PHONE_STAGE)));
  const all = drawing(Object.assign({ batches: 13 }, setting));
  assert.deepEqual(app.layoutScene(all, DESK_STAGE, model.maxRevenue, nameBoxFor(DESK_STAGE), grown), app.layoutScene(all, DESK_STAGE, model.maxRevenue, nameBoxFor(DESK_STAGE)));
});

test("laying out every group at the widest choice stays fast: thirteen groups from scratch in under 300 ms, one added group in under 60 ms", { skip: !FIRST_PULL }, () => {
  const setting = { minRevenue: million(25), minEpisodes: 1 };
  const all = drawing(Object.assign({ batches: 13 }, setting));
  const nameBox = nameBoxFor(PHONE_STAGE);
  app.layoutScene(all, PHONE_STAGE, model.maxRevenue, nameBox);       // once to warm up
  const started = process.hrtime.bigint();
  const whole = app.layoutScene(all, PHONE_STAGE, model.maxRevenue, nameBox);
  const fromScratch = Number(process.hrtime.bigint() - started) / 1e6;
  assert.ok(fromScratch < 300, "thirteen groups took " + fromScratch.toFixed(0) + " ms");
  assert.equal(whole.bodies.length, 1619);
  const twelve = app.layoutScene(drawing(Object.assign({ batches: 12 }, setting)), PHONE_STAGE, model.maxRevenue, nameBox);
  const again = process.hrtime.bigint();
  app.layoutScene(all, PHONE_STAGE, model.maxRevenue, nameBox, twelve);
  const added = Number(process.hrtime.bigint() - again) / 1e6;
  assert.ok(added < 60, "the thirteenth group took " + added.toFixed(0) + " ms");
});

test("numbers are made safe before they reach a buffer", () => {
  assert.equal(app.clamp(NaN, -5, 5), 0);
  assert.equal(app.clamp(Infinity, -5, 5), 0);
  assert.equal(app.clamp("7", -5, 5), 5);
  assert.equal(app.clamp(undefined, 1, 9), 1);
  assert.equal(app.clamp(-3, -5, 5), -3);
  // A stage with nonsense for a size still gives finite positions.
  const layout = app.layoutScene(drawing(), { width: NaN, height: -40 }, model.maxRevenue);
  assert.ok(layout.bodies.every((b) => [b.x, b.y, b.z, b.r].every(Number.isFinite)) && Number.isFinite(layout.fit));
});

test("layout works on copies: the data file's records are untouched", () => {
  app.layoutScene(drawing({ minEpisodes: 1, batches: 3 }), DESK_STAGE, model.maxRevenue);
  for (const p of data.people) { assert.deepEqual(Object.keys(p), ["id", "name", "episodes", "characters"]); }
  for (const m of data.movies) { assert.deepEqual(Object.keys(m), ["id", "title", "year", "revenue", "cast"]); }
});

// ------------------------------------------------------------------ the vendored library and the sources

const VENDOR = path.join(ROOT, "vendor", "three");
const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

test("vendor/three holds exactly the four files, and each matches the hash in the README", () => {
  assert.deepEqual(fs.readdirSync(VENDOR).sort(), ["LICENSE", "OrbitControls.js", "three.core.js", "three.module.js"]);
  assert.deepEqual(fs.readdirSync(path.join(ROOT, "vendor")), ["three"]);
  const readme = read("README.md");
  for (const name of fs.readdirSync(VENDOR)) {
    assert.ok(readme.includes("`vendor/three/" + name + "` | `" + sha256(path.join(VENDOR, name)) + "`"), name + " is " + sha256(path.join(VENDOR, name)));
  }
  assert.match(fs.readFileSync(path.join(VENDOR, "LICENSE"), "utf8"), /The MIT License/);
  const bytes = fs.readdirSync(VENDOR).reduce((sum, name) => sum + fs.statSync(path.join(VENDOR, name)).size, 0);
  assert.ok(bytes < 2.5 * 1024 * 1024, "under 2.5 MB: " + bytes);
});

test("the entry script's integrity value in index.html is the sha384 of stage.js, and the README records it", () => {
  const sri = "sha384-" + crypto.createHash("sha384").update(fs.readFileSync(path.join(ROOT, "stage.js"))).digest("base64");
  const tags = [...read("index.html").matchAll(/<script[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(tags, ['<script src="data/cast.js">', '<script src="logic.js">',
    `<script type="module" src="stage.js" id="stage-script" integrity="${sri}">`, '<script src="app.js">'], "expected integrity " + sri);
  assert.ok(read("README.md").includes(sri), "README should record " + sri);
  assert.doesNotMatch(read("index.html"), /importmap|crossorigin|nomodule|modulepreload|\sasync/);
});

test("vendored code: relative imports only, and none of the sinks the review barred", () => {
  const files = ["three.module.js", "three.core.js", "OrbitControls.js"].map((name) => [name, fs.readFileSync(path.join(VENDOR, name), "utf8")]);
  const sinks = /eval\(|new Function|[^a-zA-Z.]Function\(|innerHTML|outerHTML|insertAdjacentHTML|document\.write|new Worker|WebSocket|sendBeacon|importScripts|WEBGL_debug_renderer_info|UNMASKED|localStorage|sessionStorage|document\.cookie|postMessage|cssText|setAttribute\( *['"]style|createElement\( *['"](style|script)/;
  for (const [name, text] of files) {
    assert.doesNotMatch(text, /from *['"]three['"]/, name);
    const hits = text.split("\n").filter((line) => sinks.test(line));
    assert.deepEqual(hits, [], name);
    for (const spec of [...text.matchAll(/^\s*(?:import|export)[^;]*?from\s*['"]([^'"]+)['"]/gm)].map((m) => m[1])) {
      assert.match(spec, /^\.\/three\.(module|core)\.js$/, name + " imports " + spec);
    }
  }
  // The one edit: OrbitControls reaches three by a relative path.
  assert.match(files[2][1], /\} from '\.\/three\.module\.js';/);
});

test("our own scripts: named imports from the vendored files only, no loaders, no sinks, no export of the picture", () => {
  const own = ["app.js", "logic.js", "stage.js"].map((name) => [name, read(name)]);
  const stage = read("stage.js");
  const imports = [...stage.matchAll(/^import\s+([\s\S]*?)\s+from\s+"([^"]+)";/gm)];
  assert.deepEqual(imports.map((m) => m[2]), ["./vendor/three/three.module.js", "./vendor/three/OrbitControls.js"]);
  const names = imports[0][1].replace(/[{}\s]/g, "").split(",").filter(Boolean);
  assert.deepEqual(names, ["AmbientLight", "BackSide", "BoxGeometry", "BufferGeometry", "Color", "DirectionalLight", "DoubleSide",
    "Float32BufferAttribute", "InstancedMesh", "Mesh", "MeshBasicMaterial", "MeshLambertMaterial", "Object3D", "OrthographicCamera",
    "Scene", "SphereGeometry", "Vector3", "WebGLRenderer"]);
  assert.equal(imports[1][1], "{ OrbitControls }");
  const barred = [
    ["a namespace or dynamic import", /import\s+\*\s+as|import\(/],
    ["a loader or a barred class", /Loader|LoadingManager|\bCache\b|ImageUtils|Audio|VideoTexture|CompressedTexture|WebGPU|XR|TextGeometry/],
    ["a markup sink", /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|createContextualFragment|DOMParser|setAttribute\(['"](href|src|on|style)|cssText/],
    ["a simulation or a standing timer", /\.restart\(|alphaTarget|setInterval|setAnimationLoop/],
    ["a device read", /debug_renderer|UNMASKED|hardwareConcurrency|deviceMemory|getExtension/],
    ["an export of the picture", /preserveDrawingBuffer|toDataURL|toBlob|captureStream|MediaRecorder|readPixels|navigator\.(share|clipboard)/],
    ["storage or a way out", /localStorage|sessionStorage|document\.cookie|postMessage|window\.open|location\s*=|listenToKeyEvents/],
    ["a relationship word", /related|friend|cluster|closest|circle of|flop/i],
  ];
  for (const [name, text] of own.concat([["index.html", read("index.html")]])) {
    for (const [what, pattern] of barred) { assert.doesNotMatch(text, pattern, name + ": " + what); }
    assert.deepEqual((text.match(/orbit/gi) || []).filter((word) => word !== "Orbit"), [], name);
  }
  assert.deepEqual(stage.match(/Orbit\w*/g).filter((word) => word !== "OrbitControls"), []);
  assert.equal((stage.match(/requestAnimationFrame/g) || []).length, 1, "one place asks for a frame");
  assert.equal((read("app.js") + read("logic.js")).includes("requestAnimationFrame"), false);
  assert.match(stage, /failIfMajorPerformanceCaveat: true/);
  assert.match(stage, /setPixelRatio\(Math\.min\(ratio, MAX_PIXEL_RATIO\)\)/);
  assert.match(stage, /const MAX_PIXEL_RATIO = 2;/);
  // Only the source's own site and nothing else, in the page and the scripts.
  for (const [name, text] of own.concat([["index.html", read("index.html")]])) {
    assert.deepEqual((text.match(/https?:\/\/[^\s"')]+/g) || []).filter((url) => url !== "https://www.themoviedb.org/"), [], name);
  }
});

test("the page never says film, 3D, WebGL or screen time, and uses no solar system words", () => {
  const html = read("index.html").replace(/<script[^>]*>|<meta[^>]*>|<link[^>]*>/g, "");
  const visible = html.replace(/<[^>]+>/g, " ") + " " + [...html.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(" ");
  const strings = [...(read("app.js")).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((s) => / /.test(s)).join(" ");
  for (const [where, text] of [["index.html", visible], ["app.js strings", strings]]) {
    assert.doesNotMatch(text, /\bfilms?\b|\b3D\b|WebGL|three\.js|screen time|time on screen|\bminutes\b|role size|\bnode\b|\bedge\b|\bgraph\b|network|\bcanvas\b|\bcamera\b|rotate|\bspin\b/i, where);
    assert.doesNotMatch(text, /\bsun\b|planet|\bmoon\b|galaxy|universe|constellation|solar/i, where);
  }
});
