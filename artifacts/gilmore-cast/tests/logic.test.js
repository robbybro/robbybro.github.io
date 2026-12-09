/* Tests for the page's pure functions, run against the real data/cast.js.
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
const app = require(path.join(ROOT, "app.js"));

const sandbox = { window: {} };
vm.runInNewContext(read("data/cast.js"), sandbox);
const data = sandbox.window.GILMORE_CAST;
const model = app.buildModel(data);

// The control's values come from index.html, the one place they are written.
const SETTINGS = [...read("index.html").matchAll(/name="bar" id="bar-\d+" value="(\d+)"/g)].map((m) => Number(m[1]));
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

test("search text ignores case and accents", () => {
  assert.equal(app.fold("Zo\u00eb KIRK"), "zoe kirk");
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

test("text is 4.5:1 and the bar, borders and focus ring are 3:1, light and dark", () => {
  const css = read("style.css");
  const light = roles(css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)")));
  const dark = roles(css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf("* { box-sizing")));
  for (const [name, c] of [["light", light], ["dark", dark]]) {
    assert.equal(Object.keys(c).length, 10, name);
    for (const [fg, bg, floor] of [
      ["ink", "surface", 4.5], ["muted", "surface", 4.5], ["accent", "surface", 4.5], ["on-accent", "accent", 4.5],
      ["ink", "flash", 4.5], ["muted", "flash", 4.5],
      ["series", "surface", 3], ["border", "surface", 3],
    ]) {
      const ratio = contrast(c[fg], c[bg]);
      assert.ok(ratio >= floor, `${name}: ${fg} on ${bg} is ${ratio.toFixed(2)}, needs ${floor}`);
    }
  }
});
