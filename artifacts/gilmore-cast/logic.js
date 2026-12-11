/* Where the Gilmore Girls cast went: every calculation, and nothing that touches the page.
 *
 * app.js (the page) and stage.js (the drawing) call these; the node tests load this file directly.
 * Strings in data/cast.js are community-edited and untrusted. Here they are only compared and
 * measured; the page puts them on screen through textContent.
 */
(function (root) {
  "use strict";

  var REGULAR_MIN_EPISODES = 10;   // model/fetch.py holds the same number; the page says "10 or more episodes"
  var GUEST_ROWS = 25;
  var MOVIE_ROWS = 10;
  var UNDER_LINES = 2;
  var EXPIRES_AFTER_DAYS = 180;    // the source's terms cap caching at six months
  var NAMED_MOVIE_ID = 9779;       // The Sisterhood of the Traveling Pants: the one movie the request named
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
    "September", "October", "November", "December"];

  // The drawing.
  var EPISODE_STEPS = [1, 5, 10, 50, 100];   // the episode filter's values; the address accepts only these
  var BATCH = 40;                  // cast members drawn at once; "Show more" adds this many
  var MAX_BODIES = 2000;           // ceilings checked before anything is drawn (a reader's phone must not stall)
  var MAX_LINES = 10000;
  var MAX_LABELS = 150;
  var CUBE = 20;                   // a cast member's cube, in px at the starting view; its size means nothing
  var SMALL = 4;                   // a movie under this radius (px at the starting view) keeps a ring so it can be seen
  var SPREAD_MOST = 2;             // a few cast members are not flung across the whole stage: at most twice their own room
  var MARGIN = 16;                 // kept clear inside the stage at the starting view
  var RESET_TILT = 20;             // degrees above level at the starting view
  var PICK_REACH = 22;             // a tap this close to a body's center selects it
  var GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  var GAP = 3;
  var FAR_MOST = 48;               // px: the farthest a cast member's name may sit from the cube's edge
  var LIMIT = 100000;              // no coordinate leaves this range

  // ------------------------------------------------------------------ words

  function number(n) {
    return n.toLocaleString("en-US");
  }

  function plural(n, one, other) {
    return number(n) + " " + (n === 1 ? one : other);
  }

  function ordinal(n) {
    var lastTwo = n % 100;
    var last = n % 10;
    var suffix = "th";
    if (lastTwo < 11 || lastTwo > 13) {
      if (last === 1) { suffix = "st"; } else if (last === 2) { suffix = "nd"; } else if (last === 3) { suffix = "rd"; }
    }
    return number(n) + suffix;
  }

  /* Whole millions under $1 billion, one decimal from there. settings = the control's values in
   * millions: a rounded amount never reaches a setting the movie did not reach, so a movie shown
   * as "$200 million" is always a hit at $200 million. */
  function money(revenue, settings) {
    if (revenue >= 1e9) {
      return "$" + (Math.round(revenue / 1e8) / 10).toFixed(1) + " billion";
    }
    var millions = Math.round(revenue / 1e6);
    if (millions * 1e6 > revenue && (millions === 1000 || settings.indexOf(millions) !== -1)) {
      millions -= 1;
    }
    return millions < 1 ? "under $1 million" : "$" + number(millions) + " million";
  }

  function billed(order) {
    return order === null ? "Billing unknown" : "Billed " + ordinal(order + 1);
  }

  function parseDate(iso) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof iso === "string" ? iso : "");
    if (!parts) { return null; }
    var year = Number(parts[1]), month = Number(parts[2]), day = Number(parts[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) { return null; }
    return { year: year, month: month, day: day };
  }

  function longDate(iso) {
    var date = parseDate(iso);
    return date ? MONTHS[date.month - 1] + " " + date.day + ", " + date.year : "";
  }

  function isExpired(iso, now) {
    var date = parseDate(iso);
    if (!date) { return true; }
    return now - Date.UTC(date.year, date.month - 1, date.day) > EXPIRES_AFTER_DAYS * 86400000;
  }

  /* Lowercase and without accents, so a search typed without the accent still finds the name. */
  function fold(text) {
    return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  // ------------------------------------------------------------------ model

  function isCount(value) {
    return Number.isSafeInteger(value) && value >= 0;
  }

  /* Returns null when the file is not the shape fetch.py writes, or holds no cast member or no movie. */
  function buildModel(data) {
    if (!data || !Array.isArray(data.people) || !Array.isArray(data.movies) || !parseDate(data.fetched)) {
      return null;
    }
    var byId = new Map();
    data.people.forEach(function (raw) {
      if (!raw || !isCount(raw.id) || typeof raw.name !== "string" || !isCount(raw.episodes) ||
          !Array.isArray(raw.characters)) { return; }
      var characters = raw.characters.filter(function (c) { return typeof c === "string" && c !== ""; });
      byId.set(raw.id, {
        id: raw.id,
        name: raw.name,
        episodes: raw.episodes,
        // Several characters: comma-separated, most episodes first (the order in the file).
        character: characters.join(", "),
        firstCharacter: characters.length ? characters[0] : "",
        regular: raw.episodes >= REGULAR_MIN_EPISODES,
        haystack: fold(characters.join(" ") + " " + raw.name),
        credits: []            // {movie, order}, known box office only, biggest first
      });
    });
    var movies = [];
    var movieById = new Map();
    var maxRevenue = 0;
    data.movies.forEach(function (raw) {
      if (!raw || !isCount(raw.id) || typeof raw.title !== "string" || !isCount(raw.year) ||
          !(raw.revenue === null || (isCount(raw.revenue) && raw.revenue > 0)) || !Array.isArray(raw.cast)) { return; }
      var movie = { id: raw.id, title: raw.title, year: raw.year, revenue: raw.revenue, haystack: fold(raw.title), cast: [] };
      raw.cast.forEach(function (pair) {
        if (!Array.isArray(pair) || !byId.has(pair[0]) || !(pair[1] === null || isCount(pair[1]))) { return; }
        movie.cast.push({ person: byId.get(pair[0]), order: pair[1] });
      });
      if (!movie.cast.length) { return; }
      // Regulars first, then guests; each group by billing, unknown billing last.
      movie.cast.sort(function (a, b) {
        return (b.person.regular - a.person.regular) ||
          ((a.order === null) - (b.order === null)) || (a.order - b.order) || (a.person.id - b.person.id);
      });
      movies.push(movie);
      movieById.set(movie.id, movie);
      if (movie.revenue !== null) {
        maxRevenue = Math.max(maxRevenue, movie.revenue);
        movie.cast.forEach(function (entry) { entry.person.credits.push({ movie: movie, order: entry.order }); });
      }
    });
    if (!byId.size || !movies.length) {
      return null;             // an empty list is a broken pull, not a cast with no movies
    }
    var people = Array.from(byId.values());
    people.forEach(function (person) {
      person.credits.sort(function (a, b) { return (b.movie.revenue - a.movie.revenue) || (a.movie.id - b.movie.id); });
    });
    return {
      fetched: data.fetched,
      byId: byId,
      movieById: movieById,
      people: people,
      maxRevenue: maxRevenue,  // the biggest box office in the file: the one scale every movie's size uses
      regulars: people.filter(function (p) { return p.regular; }),
      guests: people.filter(function (p) { return !p.regular; }),
      movies: movies,
      unknown: movies.filter(function (m) { return m.revenue === null; }).sort(function (a, b) {
        return a.title.localeCompare(b.title, "en") || (a.year - b.year) || (a.id - b.id);
      })
    };
  }

  /* One person at one setting: their hits (biggest first) and the movies nearest under it. */
  function tally(person, minRevenue) {
    var hits = [], under = [];
    person.credits.forEach(function (credit) {
      (credit.movie.revenue >= minRevenue ? hits : under).push(credit);
    });
    var near = under.slice(0, UNDER_LINES);
    var named = under.filter(function (credit) { return credit.movie.id === NAMED_MOVIE_ID; })[0];
    if (named && near.indexOf(named) === -1) {
      near[near.length - 1] = named;
    }
    return { person: person, hits: hits, under: near, named: named || null };
  }

  /* Most hits first; ties by the bigger single movie, which for anyone with a hit is their biggest hit.
   * Never by episodes. The name only settles an exact tie, so the order is the same on every load. */
  function biggest(person) {
    return person.credits.length ? person.credits[0].movie.revenue : 0;
  }

  function byHits(a, b) {
    return (b.hits.length - a.hits.length) || (biggest(b.person) - biggest(a.person)) ||
      a.person.name.localeCompare(b.person.name, "en") || (a.person.id - b.person.id);
  }

  function ranked(people, minRevenue) {
    return people.map(function (person) { return tally(person, minRevenue); }).sort(byHits);
  }

  /* Hits with two or more cast members in scope; most cast members first, then box office. */
  function sharedMovies(model, minRevenue, includeGuests) {
    var out = [];
    model.movies.forEach(function (movie) {
      if (movie.revenue === null || movie.revenue < minRevenue) { return; }
      var cast = includeGuests ? movie.cast : movie.cast.filter(function (entry) { return entry.person.regular; });
      if (cast.length >= 2) { out.push({ movie: movie, cast: cast }); }
    });
    return out.sort(function (a, b) {
      return (b.cast.length - a.cast.length) || (b.movie.revenue - a.movie.revenue) ||
        a.movie.title.localeCompare(b.movie.title, "en") || (a.movie.id - b.movie.id);
    });
  }

  function matches(person, query) {
    return query === "" || person.haystack.includes(query);
  }

  function titleMatches(movie, query) {
    return query === "" || movie.haystack.includes(query);
  }

  // ------------------------------------------------------------------ the drawing: who is in it

  /* The cast members and movies the drawing shows at these settings.
   *   minRevenue    dollars: a movie at or over it is a hit, and only hits are drawn
   *   minEpisodes   one of EPISODE_STEPS
   *   sharedOnly    keep only movies with two or more of these cast members
   *   query         folded search text, "" for none
   *   batches       how many groups of BATCH cast members to draw (the cap)
   * A cast member with no hit is not drawn (there is nothing to join them to) and is counted in leftOut. */
  function drawingSet(model, options) {
    var query = options.query || "";
    var inScope = 0;
    var entries = [];
    model.people.forEach(function (person) {
      if (person.episodes < options.minEpisodes) { return; }
      inScope += 1;
      var entry = tally(person, options.minRevenue);
      if (entry.hits.length) { entries.push(entry); }
    });
    var withHits = entries.length;

    // Each hit, with the cast members in scope who are in it.
    var castOf = new Map();
    entries.forEach(function (entry) {
      entry.hits.forEach(function (credit) {
        if (!castOf.has(credit.movie.id)) { castOf.set(credit.movie.id, []); }
        castOf.get(credit.movie.id).push(entry.person.id);
      });
    });
    function kept(movie) {
      return !options.sharedOnly || castOf.get(movie.id).length >= 2;
    }

    var candidates = [];
    entries.forEach(function (entry) {
      var shown = entry.hits.filter(function (credit) { return kept(credit.movie); });
      if (!shown.length) { return; }
      candidates.push({ person: entry.person, hits: entry.hits, under: entry.under, named: entry.named, shown: shown, found: false });
    });
    var beforeSearch = candidates.length;
    if (query !== "") {
      candidates = candidates.filter(function (item) {
        item.found = matches(item.person, query);
        if (!item.found) {     // kept only for the movies that match by title
          item.shown = item.shown.filter(function (credit) { return titleMatches(credit.movie, query); });
        }
        return item.shown.length > 0;
      });
    }
    // The cap takes the cast members with the most hits; ties by episodes, then by name so the order never varies.
    candidates.sort(function (a, b) {
      return (b.hits.length - a.hits.length) || (b.person.episodes - a.person.episodes) ||
        a.person.name.localeCompare(b.person.name, "en") || (a.person.id - b.person.id);
    });
    var batches = Math.max(1, options.batches || 1);
    var drawn = candidates.slice(0, BATCH * batches);

    var movies = new Map();     // movie id -> {movie, cast: [{person, order}], batch, found}
    var groups = [];
    drawn.forEach(function (item, at) {
      var batch = Math.floor(at / BATCH);
      item.batch = batch;
      if (!groups[batch]) { groups[batch] = []; }
      groups[batch].push(item);
      item.shown.forEach(function (credit) {
        if (!movies.has(credit.movie.id)) {
          movies.set(credit.movie.id, { movie: credit.movie, cast: [], batch: batch,
            found: query !== "" && titleMatches(credit.movie, query) });
        }
        movies.get(credit.movie.id).cast.push({ person: item.person, order: credit.order });
      });
    });
    var movieList = Array.from(movies.values());
    movieList.forEach(function (item) {
      item.cast.sort(function (a, b) {
        return (b.person.regular - a.person.regular) ||
          ((a.order === null) - (b.order === null)) || (a.order - b.order) || (a.person.id - b.person.id);
      });
    });
    movieList.sort(function (a, b) { return (b.movie.revenue - a.movie.revenue) || (a.movie.id - b.movie.id); });
    var lines = 0, shared = 0;
    movieList.forEach(function (item) {
      lines += item.cast.length;
      if (item.cast.length >= 2) { shared += 1; }
    });

    // The one movie the request named, when it is under the setting: drawn hollow beside its first cast member, no line.
    var hollow = [];
    drawn.forEach(function (item) {
      if (item.named && !hollow.length) { hollow.push({ movie: item.named.movie, person: item.person, order: item.named.order }); }
    });

    return {
      people: drawn,
      groups: groups.map(function (group) { return ringOrder(group, movieList); }),
      movies: movieList,
      movieById: movies,
      hollow: hollow,
      total: candidates.length,        // cast members who could be drawn at these settings and this search
      beforeSearch: beforeSearch,      // the same without the search
      leftOut: inScope - withHits,     // cast members in the episode range with no hit at this setting
      lines: lines,
      shared: shared
    };
  }

  /* The order of one group around its ring: cast members who share a movie sit next to each other.
   * Sets of cast members joined through movies come first (most shared movies first), each walked as
   * a chain; then everyone else, most hits first. */
  function ringOrder(group, movieList) {
    var inGroup = new Map();
    group.forEach(function (item, at) { inGroup.set(item.person.id, at); });
    var weight = group.map(function () { return new Map(); });     // index -> (index -> shared movies)
    var sharedIn = group.map(function () { return 0; });
    movieList.forEach(function (item) {
      var here = item.cast.map(function (entry) { return inGroup.get(entry.person.id); })
        .filter(function (at) { return at !== undefined; });
      if (here.length < 2) { return; }
      here.forEach(function (a) {
        sharedIn[a] += 1;
        here.forEach(function (b) {
          if (a !== b) { weight[a].set(b, (weight[a].get(b) || 0) + 1); }
        });
      });
    });
    var seen = group.map(function () { return false; });
    var sets = [];
    group.forEach(function (item, start) {
      if (seen[start] || !weight[start].size) { return; }
      var members = [], queue = [start], movieCount = 0;
      seen[start] = true;
      while (queue.length) {
        var at = queue.shift();
        members.push(at);
        movieCount += sharedIn[at];
        weight[at].forEach(function (count, next) {
          if (!seen[next]) { seen[next] = true; queue.push(next); }
        });
      }
      sets.push({ members: members, movieCount: movieCount, first: Math.min.apply(null, members) });
    });
    sets.sort(function (a, b) { return (b.movieCount - a.movieCount) || (a.first - b.first); });

    var order = [];
    sets.forEach(function (set) {
      var left = set.members.slice().sort(function (a, b) { return a - b; });
      // Start at an end of the chain: the member joined to the fewest others.
      var current = left.slice().sort(function (a, b) { return (weight[a].size - weight[b].size) || (a - b); })[0];
      var walked = [];
      while (current !== undefined) {
        walked.push(current);
        left.splice(left.indexOf(current), 1);
        var next;
        var best = -1;
        next = undefined;      // var does not reset on the next pass
        left.forEach(function (candidate) {
          var direct = weight[current].get(candidate) || 0;
          var toWalked = 0;
          walked.forEach(function (w) { toWalked += weight[w].get(candidate) || 0; });
          var score = direct * 1000 + toWalked;
          if (score > best) { best = score; next = candidate; }
        });
        current = next;
      }
      walked.forEach(function (at) { order.push(group[at]); });
    });
    var singles = group.filter(function (item, at) { return !weight[at].size; }).sort(byHits);
    return order.concat(singles);
  }

  /* True when the drawing would be within every ceiling. Checked before anything is built. */
  function withinCaps(bodies, lines) {
    return bodies <= MAX_BODIES && lines <= MAX_LINES;
  }

  // ------------------------------------------------------------------ the drawing: sizes and positions

  function clamp(value, low, high) {
    var n = Number(value);
    if (!Number.isFinite(n)) { return low > 0 ? low : 0; }
    return Math.min(high, Math.max(low, n));
  }

  /* The biggest movie's radius, in px at the starting view: 24 on a phone, 32 on a wide stage. */
  function sizesFor(stageWidth) {
    return { rMax: stageWidth >= 600 ? 32 : 24, cube: CUBE };
  }

  /* Radius grows with the square root of box office, so the disc a reader sees has an area in
   * proportion to it. One scale for every movie at every setting; zero box office is zero radius; no floor. */
  function movieRadius(revenue, maxRevenue, rMax) {
    if (!(revenue > 0) || !(maxRevenue > 0)) { return 0; }
    return rMax * Math.sqrt(Math.min(revenue, maxRevenue) / maxRevenue);
  }

  /* How far a body reaches on screen from its center, in its own units: a cube seen corner-on is wider than its side. */
  function reach(body) {
    return body.kind === "p" ? body.r * 1.5 : body.r;
  }

  /* Screen position of a point for a view {azimuth, tilt (radians), zoom, center, width, height}.
   * depth grows toward the reader. The stage's camera is set from the same numbers. */
  function project(view, point) {
    var dx = point.x - view.center.x, dy = point.y - view.center.y, dz = point.z - view.center.z;
    var sinA = Math.sin(view.azimuth), cosA = Math.cos(view.azimuth);
    var sinT = Math.sin(view.tilt), cosT = Math.cos(view.tilt);
    var right = dx * cosA - dz * sinA;
    var up = -dx * sinT * sinA + dy * cosT - dz * sinT * cosA;
    var toward = dx * cosT * sinA + dy * sinT + dz * cosT * cosA;
    return { x: view.width / 2 + right * view.zoom, y: view.height / 2 - up * view.zoom, depth: toward };
  }

  function resetView(layout, stage) {
    return { azimuth: 0, tilt: RESET_TILT * Math.PI / 180, zoom: layout.fit, center: layout.center,
      width: stage.width, height: stage.height };
  }

  /* Bodies with less than a 4 px sliver showing past a nearer body, for a view. */
  function hiddenBodies(bodies, view) {
    var flat = bodies.map(function (body) {
      var at = project(view, body);
      return { x: at.x, y: at.y, depth: at.depth, r: reach(body) * view.zoom };
    });
    var hidden = 0;
    for (var i = 0; i < flat.length; i++) {
      for (var j = 0; j < flat.length; j++) {
        if (i === j || flat[j].depth <= flat[i].depth) { continue; }
        var apart = Math.hypot(flat[i].x - flat[j].x, flat[i].y - flat[j].y);
        if (apart + flat[i].r - flat[j].r < 4) { hidden += 1; break; }
      }
    }
    return hidden;
  }

  /* Points spread evenly over a sphere (a Fibonacci spiral), the first at the top. */
  function onSphere(k, count, radius, turn) {
    var y = 1 - 2 * (k + 0.5) / count;
    var ring = Math.sqrt(Math.max(0, 1 - y * y));
    var angle = k * GOLDEN_ANGLE + turn;
    return { x: Math.cos(angle) * ring * radius, y: y * radius, z: Math.sin(angle) * ring * radius };
  }

  /* Positions for everything drawingSet() chose. No randomness and no simulation: the same set and
   * stage size give the same numbers, and a group already placed does not move when a later group is added.
   *
   * Units are px at the starting view on a stage this size. Each group of cast members sits along a
   * spiral over an egg-shaped shell around the middle (the first group inside, later groups outside it);
   * a movie with one cast member sits on a sphere around that cube, biggest first; a movie with two sits
   * on the line between them; with three or more, in the middle of them.
   *
   * Returns {bodies, lines, fit, center, rMax}. fit is the zoom at which everything is inside the stage
   * with the margin, never over 1, so a movie is never drawn bigger than its size at the starting scale. */
  function layoutScene(set, stage, maxRevenue) {
    var width = clamp(stage.width, 200, 4000), height = clamp(stage.height, 200, 4000);
    var size = sizesFor(width);
    var cubeHalf = size.cube / 2;
    var cubeReach = cubeHalf * 1.5;
    var tilt = RESET_TILT * Math.PI / 180;
    var bodies = [];
    var byKey = new Map();
    var lines = [];

    function add(kind, id, at, r, hollow) {
      var body = {
        key: kind + id, kind: kind, id: id,
        around: 0,             // for a cube: how far its own movies reach from it
        x: clamp(at.x, -LIMIT, LIMIT), y: clamp(at.y, -LIMIT, LIMIT), z: clamp(at.z, -LIMIT, LIMIT),
        r: clamp(r, 0, 1000), hollow: hollow === true,
        small: kind === "m" && (hollow === true || r < SMALL),
        index: bodies.length
      };
      bodies.push(body);
      byKey.set(body.key, body);
      return body;
    }
    function radiusOf(movie) { return movieRadius(movie.revenue, maxRevenue, size.rMax); }

    var reachedOut = 0;        // the widest reach of a cube's own movies in the group placed last
    var firstShell = null, firstNatural = 1, grown = 1;
    var placedMovies = new Set();
    var flatView = { azimuth: 0, tilt: tilt, zoom: 1, center: { x: 0, y: 0, z: 0 }, width: 0, height: 0 };

    /* True when, at the starting view, less than a sliver of `body` shows past a nearer body,
     * or `body` leaves less than a sliver of a farther one. */
    function covers(body) {
      var at = project(flatView, body), r = reach(body);
      return bodies.some(function (other) {
        if (other === body) { return false; }
        var there = project(flatView, other);
        var apart = Math.hypot(at.x - there.x, at.y - there.y);
        return there.depth > at.depth ? apart + r - reach(other) < 5 : apart + reach(other) - r < 5;
      });
    }

    set.groups.forEach(function (group, groupAt) {
      var ids = new Map();
      group.forEach(function (item, at) { ids.set(item.person.id, at); });

      // Sort this group's new movies: around one cube, or between several.
      var around = group.map(function () { return []; });
      var between = new Map();   // "id,id" of the cast members of this group in a movie -> those movies
      set.movies.forEach(function (item) {
        if (item.batch !== groupAt || placedMovies.has(item.movie.id)) { return; }
        placedMovies.add(item.movie.id);
        // Only the cast members of this group count here: a movie never moves when a later group adds another.
        var here = item.cast.map(function (entry) { return entry.person.id; }).filter(function (id) { return ids.has(id); });
        if (here.length === 1) {
          around[ids.get(here[0])].push({ movie: item.movie, r: radiusOf(item.movie), hollow: false });
          return;
        }
        var key = here.sort(function (a, b) { return a - b; }).join(",");
        if (!between.has(key)) { between.set(key, []); }
        between.get(key).push({ movie: item.movie, anchors: here });
      });
      set.hollow.forEach(function (item) {
        if (ids.has(item.person.id)) {
          around[ids.get(item.person.id)].push({ movie: item.movie, r: radiusOf(item.movie), hollow: true });
        }
      });

      // Each cube's own sphere of movies (big enough that they do not pile up), the room each cube then
      // needs from its neighbours, and the sphere on which the whole group would sit shoulder to shoulder.
      function sized() {
        var systems = group.map(function (item, at) {
          var own = around[at];
          if (!own.length) { return { ring: 0, reach: cubeReach }; }
          var area = 0, biggestR = 0;
          own.forEach(function (film) { area += Math.pow(film.r + GAP, 2); biggestR = Math.max(biggestR, film.r); });
          var ring = Math.max(cubeReach + biggestR + GAP, Math.sqrt(0.6 * area));
          return { ring: ring, reach: ring + biggestR };
        });
        var maxReach = 0, sumReach = 0;
        systems.forEach(function (system) { maxReach = Math.max(maxReach, system.reach); sumReach += system.reach; });
        // Room between neighbours: their two spheres, or the movies that sit between them.
        var steps = [];
        for (var i = 0; i + 1 < group.length; i++) {
          var room = systems[i].reach + systems[i + 1].reach + GAP * 2;
          var pair = [group[i].person.id, group[i + 1].person.id].sort(function (a, b) { return a - b; }).join(",");
          if (between.has(pair)) {
            var need = 2 * cubeReach + GAP;
            between.get(pair).forEach(function (item) { need += 2 * radiusOf(item.movie) + GAP; });
            room = Math.max(room, need);
          }
          steps.push(room);
        }
        var shares = group.map(function (item, at) {    // the shell area each cube needs: its step to its neighbours, squared
          var before = at > 0 ? steps[at - 1] : null, after = at < steps.length ? steps[at] : null;
          var step = before === null ? (after === null ? 2 * systems[at].reach : after) : (after === null ? before : (before + after) / 2);
          return step * step;
        });
        var shareTotal = shares.reduce(function (sum, area) { return sum + area; }, 0);
        return { systems: systems, maxReach: maxReach, meanReach: sumReach / Math.max(1, systems.length), steps: steps,
          shares: shares, shareTotal: shareTotal, natural: Math.sqrt(shareTotal / (4 * Math.PI)) * 1.1 };
      }
      /* The egg-shaped shell that fills this stage at the starting view, and the radius of a sphere with its area. */
      function stageShell(meanReach) {
        var halfWide = Math.max(20, (width - 2 * MARGIN) / 2 - meanReach);
        var halfHigh = Math.max(20, (height - 2 * MARGIN) / 2 - meanReach);
        var deep = Math.min(halfWide, 0.75 * halfHigh / Math.sin(tilt));
        var egg = { x: halfWide, z: deep,
          y: Math.sqrt(Math.max(halfHigh * halfHigh - Math.pow(deep * Math.sin(tilt), 2), 1)) / Math.cos(tilt) };
        egg.across = Math.pow((Math.pow(egg.x * egg.y, 1.6) + Math.pow(egg.x * egg.z, 1.6) + Math.pow(egg.y * egg.z, 1.6)) / 3, 1 / 3.2);
        return egg;
      }
      var plan = sized();
      var systems = plan.systems, maxReach = plan.maxReach, meanReach = plan.meanReach, steps = plan.steps;
      var shares = plan.shares, shareTotal = plan.shareTotal, natural = plan.natural;

      // The cubes of a group go along a spiral over that shell around the middle (the first group inside,
      // later groups on wider shells), so neighbours in the order sit next to each other and the stage is
      // filled at the starting view.
      var shell;
      if (groupAt === 0) {
        var egg = stageShell(meanReach);
        var across = egg.across;
        // Crowded (the shell is smaller than they need): it grows, and the starting zoom shrinks to fit it.
        // Roomy: a few cast members keep to the middle instead of the stage's far corners.
        var spare = across / natural;
        var resize = spare < 1 ? 1 / spare : (spare > SPREAD_MOST ? SPREAD_MOST / spare : 1);
        shell = { x: egg.x * resize, y: egg.y * resize, z: egg.z * resize };
        firstShell = shell;
        firstNatural = across * resize;
        grown = 1;
      } else {
        var smallest = Math.min(firstShell.x, firstShell.y, firstShell.z);
        grown = Math.max(grown + (reachedOut + maxReach + GAP * 2) / smallest, natural / firstNatural);
        shell = { x: firstShell.x * grown, y: firstShell.y * grown, z: firstShell.z * grown };
      }

      function positions(onShell, phase) {
        if (group.length === 1 && groupAt === 0) { return [{ x: 0, y: 0, z: 0 }]; }
        if (group.length === 2 && groupAt === 0) {
          return [{ x: -steps[0] / 2, y: 0, z: 0 }, { x: steps[0] / 2, y: 0, z: 0 }];
        }
        var passed = 0, angle = phase, lastHeight = 0;
        return group.map(function (item, at) {
          var h = 1 - 2 * (passed + shares[at] / 2) / shareTotal;   // top to bottom, by the area each needs
          passed += shares[at];
          if (at > 0) {
            var midway = (h + lastHeight) / 2;
            angle += Math.min(2.4, (steps[at - 1] / natural) / Math.sqrt(Math.max(0.05, 1 - midway * midway)));
          }
          lastHeight = h;
          var ring = Math.sqrt(Math.max(0, 1 - h * h));
          return { x: onShell.x * ring * Math.sin(angle), y: onShell.y * h, z: onShell.z * ring * Math.cos(angle) };
        });
      }
      function flatten(spot) {
        return { x: spot.x, y: spot.y * Math.cos(tilt) - spot.z * Math.sin(tilt) };
      }

      // Turn the spiral to the angle where the cubes sit furthest apart at the starting view.
      var earlier = bodies.filter(function (body) { return body.kind === "p"; });
      var phase = 0;
      if (group.length > 2 || groupAt > 0) {
        var bestScore = Infinity;
        for (var turn = 0; turn < 24; turn++) {
          var tryPhase = turn * Math.PI / 12;
          var flat = positions(shell, tryPhase).concat(earlier).map(flatten);
          var score = 0;
          for (var a = 0; a < group.length; a++) {
            for (var b = a + 1; b < flat.length; b++) {
              var apart = Math.hypot(flat[a].x - flat[b].x, flat[a].y - flat[b].y);
              if (apart < 90) { score += (90 - apart) * (90 - apart); }
            }
          }
          if (score < bestScore - 1e-9) { bestScore = score; phase = tryPhase; }
        }
      }
      // The first group is pulled in until every cube's own movies are inside the stage at full size,
      // unless that would crowd them; then the starting zoom shrinks instead (see fit below).
      if (groupAt === 0 && group.length > 2) {
        for (var pass0 = 0; pass0 < 4; pass0++) {
          var overWide = 1, overHigh = 1;
          positions(shell, phase).forEach(function (spot, at) {
            var seen = flatten(spot);
            overWide = Math.max(overWide, (Math.abs(seen.x) + systems[at].reach) / (width / 2 - MARGIN));
            overHigh = Math.max(overHigh, (Math.abs(seen.y) + systems[at].reach) / (height / 2 - MARGIN));
          });
          if (overWide <= 1.001 && overHigh <= 1.001) { break; }
          var roomLeft = Math.max(1, Math.min(shell.x, shell.y, shell.z) / natural);   // how far it can shrink before the cubes touch
          var pullWide = Math.max(1 / overWide, 1 / roomLeft), pullHigh = Math.max(1 / overHigh, 1 / roomLeft);
          shell = { x: shell.x * pullWide, z: shell.z * pullWide, y: shell.y * pullHigh };
        }
        firstShell = shell;
      }

      var spots = positions(shell, phase);
      var movable = [];          // this group's movies around one cube: {body, spot, offset}
      group.forEach(function (item, at) {
        var cube = add("p", item.person.id, spots[at], cubeHalf, false);
        cube.around = clamp(systems[at].reach, 0, 1000);
        var own = around[at].slice().sort(function (a, b) { return (b.r - a.r) || (a.movie.id - b.movie.id); });
        own.forEach(function (film, k) {
          var offset = onSphere(k, own.length, systems[at].ring, at * 2.4);
          var body = add("m", film.movie.id, { x: spots[at].x + offset.x, y: spots[at].y + offset.y, z: spots[at].z + offset.z },
            film.r, film.hollow);
          movable.push({ body: body, spot: spots[at], offset: offset });
        });
      });
      reachedOut = maxReach;

      // Movies with two or more cast members: on the line between two, in the middle of more.
      between.forEach(function (items) {
        items.sort(function (a, b) { return (b.movie.revenue - a.movie.revenue) || (a.movie.id - b.movie.id); });
        var cubes = items[0].anchors.map(function (id) { return byKey.get("p" + id); });
        items.forEach(function (item, k) {
          var at;
          if (cubes.length === 2) {
            var t = (k + 1) / (items.length + 1);
            at = { x: cubes[0].x + (cubes[1].x - cubes[0].x) * t, y: cubes[0].y + (cubes[1].y - cubes[0].y) * t,
              z: cubes[0].z + (cubes[1].z - cubes[0].z) * t };
          } else {
            at = { x: 0, y: 0, z: 0 };
            cubes.forEach(function (cube) { at.x += cube.x / cubes.length; at.y += cube.y / cubes.length; at.z += cube.z / cubes.length; });
            at.y += (k - (items.length - 1) / 2) * (2 * radiusOf(item.movie) + GAP);
          }
          add("m", item.movie.id, at, radiusOf(item.movie), false);
        });
      });

      // Nothing may start out hidden: a movie that sits behind or in front of another body at the
      // starting view is walked around its cube, a twelfth of a turn at a time, until both show.
      for (var pass = 0; pass < 3; pass++) {
        var moved = false;
        movable.forEach(function (film) {
          if (!covers(film.body)) { return; }
          var home = { x: film.body.x, z: film.body.z };
          for (var twelfth = 1; twelfth < 12; twelfth++) {
            var spin = twelfth * Math.PI / 6;
            film.body.x = clamp(film.spot.x + film.offset.x * Math.cos(spin) + film.offset.z * Math.sin(spin), -LIMIT, LIMIT);
            film.body.z = clamp(film.spot.z - film.offset.x * Math.sin(spin) + film.offset.z * Math.cos(spin), -LIMIT, LIMIT);
            if (!covers(film.body)) { moved = true; return; }
          }
          film.body.x = home.x;
          film.body.z = home.z;
        });
        if (!moved) { break; }
      }
    });

    // Lines: each drawn movie to each drawn cast member in it. A hollow movie has none.
    set.movies.forEach(function (item) {
      var movie = byKey.get("m" + item.movie.id);
      item.cast.forEach(function (entry) {
        var cube = byKey.get("p" + entry.person.id);
        if (movie && cube) { lines.push([movie.index, cube.index]); }
      });
    });

    // The middle of everything, and the zoom at which all of it is inside the stage at the starting view.
    var low = { x: Infinity, y: Infinity, z: Infinity }, high = { x: -Infinity, y: -Infinity, z: -Infinity };
    bodies.forEach(function (body) {
      ["x", "y", "z"].forEach(function (axis) {
        low[axis] = Math.min(low[axis], body[axis] - reach(body));
        high[axis] = Math.max(high[axis], body[axis] + reach(body));
      });
    });
    var center = bodies.length ? { x: (low.x + high.x) / 2, y: (low.y + high.y) / 2, z: (low.z + high.z) / 2 } : { x: 0, y: 0, z: 0 };
    var view = { azimuth: 0, tilt: tilt, zoom: 1, center: center, width: 0, height: 0 };
    var halfWide = 1, halfHigh = 1;
    bodies.forEach(function (body) {
      var at = project(view, body);
      var edge = reach(body) + 2;
      halfWide = Math.max(halfWide, Math.abs(at.x) + edge);
      halfHigh = Math.max(halfHigh, Math.abs(at.y) + edge);
    });
    var fit = clamp(Math.min(1, (width / 2 - MARGIN) / halfWide, (height / 2 - MARGIN) / halfHigh), 0.01, 1);

    return { bodies: bodies, lines: lines, fit: fit, center: center, rMax: size.rMax };
  }

  // ------------------------------------------------------------------ the drawing: labels and taps

  /* Breaks a label into lines no wider than maxWidth. measure(text) gives a width in px.
   * A single word wider than the limit keeps its own line; nothing is ever cut. */
  function labelBox(text, measure, maxWidth, lineHeight) {
    var words = text.split(" ").filter(function (word) { return word !== ""; });
    var lines = [];
    var current = "";
    words.forEach(function (word) {
      var longer = current === "" ? word : current + " " + word;
      if (current !== "" && measure(longer) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = longer;
      }
    });
    if (current !== "") { lines.push(current); }
    var widest = 0;
    lines.forEach(function (line) { widest = Math.max(widest, measure(line)); });
    return { lines: lines, w: Math.ceil(widest) + 2, h: lines.length * lineHeight };
  }

  /* Chooses where labels go. candidates come in priority order, each {x, y, r, w, h, always, far}:
   * the body's center and reach on screen and the label's size. Each label is tried below, above,
   * after and before its body, then at the four corners; a cast member's label is tried again just
   * outside that cube's own movies (far, capped so the name stays near). The first place that is inside
   * the stage, touches no label already placed and no body, and has its own body nearer to it than any
   * other of its kind, is taken (a name must never read as the cube next door). One that fits nowhere is
   * not drawn; none is moved onto another or shrunk.
   * `always` labels (the selection, search matches) may sit over other bodies, never over a label.
   * bodies: everything on screen, [{x, y, r, shown, kind}]. A candidate's `self` is its own index in that list.
   * Returns, per candidate, {left, top, side} or null. */
  function placeLabels(candidates, bodies, bounds, limit) {
    var CELL = 4;
    var columns = Math.ceil(bounds.width / CELL), rows = Math.ceil(bounds.height / CELL);
    var bodyCells = new Uint8Array(columns * rows);
    var labelCells = new Uint8Array(columns * rows);
    function gapTo(place, item, body) {      // from the label's box to a body's edge
      var dx = Math.max(place.left - body.x, 0, body.x - (place.left + item.w));
      var dy = Math.max(place.top - body.y, 0, body.y - (place.top + item.h));
      return Math.hypot(dx, dy) - body.r;
    }
    function isNearestToOwn(place, item) {
      var self = bodies[item.self];
      if (!self) { return true; }
      var own = gapTo(place, item, self);
      for (var at = 0; at < bodies.length; at++) {
        var other = bodies[at];
        // Names are bold and titles are not, so a name can only be mistaken for another cube's and a
        // title for another movie's: only bodies of the label's own kind are weighed.
        if (at === item.self || !other.shown || other.kind !== self.kind) { continue; }
        // A name set apart from its cube needs a clear margin over every other cube, or it reads as theirs.
        if (gapTo(place, item, other) < (place.far ? own * 1.6 + 6 : own + 2)) { return false; }
      }
      return true;
    }
    bodies.forEach(function (body) {
      if (!body.shown) { return; }
      var r = body.r + 1.5;
      var c0 = Math.max(0, Math.floor((body.x - r) / CELL)), c1 = Math.min(columns - 1, Math.floor((body.x + r) / CELL));
      var r0 = Math.max(0, Math.floor((body.y - r) / CELL)), r1 = Math.min(rows - 1, Math.floor((body.y + r) / CELL));
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) {
          var cx = (column + 0.5) * CELL - body.x, cy = (row + 0.5) * CELL - body.y;
          if (cx * cx + cy * cy <= r * r) { bodyCells[row * columns + column] = 1; }
        }
      }
    });
    function free(cells, left, top, w, h) {
      var c0 = Math.floor(left / CELL), c1 = Math.floor((left + w - 0.01) / CELL);
      var r0 = Math.floor(top / CELL), r1 = Math.floor((top + h - 0.01) / CELL);
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) {
          if (cells[row * columns + column]) { return false; }
        }
      }
      return true;
    }
    function fill(left, top, w, h) {
      var c0 = Math.max(0, Math.floor((left - 2) / CELL)), c1 = Math.min(columns - 1, Math.floor((left + w + 2) / CELL));
      var r0 = Math.max(0, Math.floor((top - 2) / CELL)), r1 = Math.min(rows - 1, Math.floor((top + h + 2) / CELL));
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) { labelCells[row * columns + column] = 1; }
      }
    }
    var placed = 0;
    return candidates.map(function (item) {
      if (placed >= limit || !(item.w > 0) || !(item.h > 0)) { return null; }
      var distances = [item.r + 5];
      if (item.far > item.r + 12) { distances.push(Math.min(item.far, item.r + FAR_MOST) + 5); }
      var places = [];
      distances.forEach(function (away, ring) {
        var corner = away * 0.71, far = ring > 0;
        places.push(
          { side: "below", far: far, left: item.x - item.w / 2, top: item.y + away },
          { side: "above", far: far, left: item.x - item.w / 2, top: item.y - away - item.h },
          { side: "after", far: far, left: item.x + away, top: item.y - item.h / 2 },
          { side: "before", far: far, left: item.x - away - item.w, top: item.y - item.h / 2 },
          { side: "after", far: far, left: item.x + corner, top: item.y + corner },
          { side: "before", far: far, left: item.x - corner - item.w, top: item.y + corner },
          { side: "after", far: far, left: item.x + corner, top: item.y - corner - item.h },
          { side: "before", far: far, left: item.x - corner - item.w, top: item.y - corner - item.h });
      });
      for (var k = 0; k < places.length; k++) {
        var place = places[k];
        if (place.left < 2 || place.top < 2 || place.left + item.w > bounds.width - 2 || place.top + item.h > bounds.height - 2) { continue; }
        if (!free(labelCells, place.left, place.top, item.w, item.h)) { continue; }
        if (!item.always && !free(bodyCells, place.left, place.top, item.w, item.h)) { continue; }
        if (!item.always && !isNearestToOwn(place, item)) { continue; }
        fill(place.left, place.top, item.w, item.h);
        placed += 1;
        return { left: Math.round(place.left), top: Math.round(place.top), side: place.side };
      }
      return null;
    });
  }

  /* The body a tap at (x, y) selects: the nearest center within reach of the tap, or inside the body's
   * own disc. Ties go to the cast member, then to the larger movie. bodies: [{x, y, r, kind}] on screen.
   * Returns the index, or -1. */
  function pickBody(bodies, x, y) {
    var best = -1, bestApart = Infinity;
    bodies.forEach(function (body, at) {
      var apart = Math.hypot(body.x - x, body.y - y);
      if (apart > Math.max(PICK_REACH, body.r)) { return; }
      var tie = Math.abs(apart - bestApart) < 0.5;
      var wins = best === -1 || (!tie && apart < bestApart) ||
        (tie && ((body.kind === "p" && bodies[best].kind !== "p") ||
          (body.kind === bodies[best].kind && body.r > bodies[best].r)));
      if (wins) { best = at; bestApart = apart; }
    });
    return best;
  }

  var api = {
    plural: plural, ordinal: ordinal, money: money, billed: billed, longDate: longDate, isExpired: isExpired,
    fold: fold, number: number, buildModel: buildModel, tally: tally, ranked: ranked, sharedMovies: sharedMovies,
    matches: matches, titleMatches: titleMatches,
    drawingSet: drawingSet, ringOrder: ringOrder, withinCaps: withinCaps, sizesFor: sizesFor, movieRadius: movieRadius,
    reach: reach, project: project, resetView: resetView, hiddenBodies: hiddenBodies, layoutScene: layoutScene,
    labelBox: labelBox, placeLabels: placeLabels, pickBody: pickBody, clamp: clamp,
    REGULAR_MIN_EPISODES: REGULAR_MIN_EPISODES, GUEST_ROWS: GUEST_ROWS, MOVIE_ROWS: MOVIE_ROWS,
    EPISODE_STEPS: EPISODE_STEPS, BATCH: BATCH, MAX_BODIES: MAX_BODIES, MAX_LINES: MAX_LINES, MAX_LABELS: MAX_LABELS,
    CUBE: CUBE, SMALL: SMALL, MARGIN: MARGIN, RESET_TILT: RESET_TILT, PICK_REACH: PICK_REACH
  };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilmoreLogic = api;
  }
})(this);
