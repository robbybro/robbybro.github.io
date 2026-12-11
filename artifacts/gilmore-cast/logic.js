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
  var MARGIN = 16;                 // kept clear inside the stage at the starting view
  var RESET_TILT = 20;             // degrees above level at the starting view
  var PICK_REACH = 22;             // a tap this close to a body's center selects it
  var GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  var GAP = 3;
  var CUBE_TURN = 35;              // degrees each cube is turned, so a corner faces the reader at the start
  var LABEL_GAP = 2;               // px between a label and the body it names: a label always touches its own body
  var ROOM = 2;                    // how far out a cube's movies stand: their ring's radius squared is this many times the room they take
  var TITLE_ROOM = 6;              // how much further out a cube's movies stand for each movie it has, so their titles have room
  var OPEN_STEPS = [2.4, 2.2, 2, 1.8, 1.6, 1.45, 1.3, 1.15];   // how much further out movies may stand when the stage has room to spare
  var SCAN_STEP = 4;               // px, at least, between the places tried when packing the stage
  var SMALLEST_FIT = 0.25;         // the smallest starting zoom the packing will choose on its own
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

  /* How far a cube reaches on screen from its center, across and up, for a view turned by azimuth and
   * tilted by tilt (radians), at zoom 1. half is half its side. Labels sit flush against this outline. */
  function cubeExtent(half, azimuth, tilt) {
    var turn = CUBE_TURN * Math.PI / 180;
    var sinA = Math.sin(azimuth), cosA = Math.cos(azimuth), sinT = Math.sin(tilt), cosT = Math.cos(tilt);
    var rx = 0, ry = 0;
    [-1, 1].forEach(function (i) {
      [-1, 1].forEach(function (j) {
        [-1, 1].forEach(function (k) {
          var dx = half * (i * Math.cos(turn) + k * Math.sin(turn)), dy = half * j, dz = half * (-i * Math.sin(turn) + k * Math.cos(turn));
          rx = Math.max(rx, Math.abs(dx * cosA - dz * sinA));
          ry = Math.max(ry, Math.abs(-dx * sinT * sinA + dy * cosT - dz * sinT * cosA));
        });
      });
    });
    return { rx: rx, ry: ry };
  }

  /* Which of the eight places faces the way (dx, dy) points on screen (dy grows downward): the place
   * a movie's title tries first is the one facing away from its cube. */
  function placeFacing(dx, dy) {
    var eighth = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));     // 0 after, 2 below, 4 or -4 before, -2 above
    return [0, 4, 2, 5, 1, 7, 3, 6][(eighth + 8) % 8];
  }

  /* The eight places a label of size w by h may take, each touching its body (center x, y; reaching
   * rx across and ry up): after it, before it, below, above, then the four corners. */
  function flushPlaces(x, y, rx, ry, w, h) {
    var across = rx + LABEL_GAP, up = ry + LABEL_GAP;
    var cornerX = across * Math.SQRT1_2, cornerY = up * Math.SQRT1_2;
    return [
      { side: "after", left: x + across, top: y - h / 2 },
      { side: "before", left: x - across - w, top: y - h / 2 },
      { side: "below", left: x - w / 2, top: y + up },
      { side: "above", left: x - w / 2, top: y - up - h },
      { side: "after", left: x + cornerX, top: y + cornerY },
      { side: "before", left: x - cornerX - w, top: y + cornerY },
      { side: "after", left: x + cornerX, top: y - cornerY - h },
      { side: "before", left: x - cornerX - w, top: y - cornerY - h }
    ];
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
   * Units are px at full size on a stage this size. Cast members are packed outward from the middle of
   * the stage as it looks at the starting view, in their group's order, each with room for their own
   * movies, on a dome (the middle nearest the reader); later groups go outside the first. A movie with
   * one cast member sits on a sphere around that cube, biggest first; a movie with two sits on the line
   * between them; with three or more, in the middle of them.
   *
   * nameBox(person id), optional, gives the size in px of that cast member's name: with it, the first
   * group is packed so every name has its place after its cube at the starting view.
   *
   * Returns {bodies, lines, fit, center, rMax}. fit is the zoom at which everything is inside the stage
   * with the margin, never over 1, so a movie is never drawn bigger than its size at the starting scale. */
  function layoutScene(set, stage, maxRevenue, nameBox) {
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
        home: -1,              // for a movie around one cube: that cube's place in the list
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

    // Packing: each cast member with the reach of their own movies is a disc on the stage at the
    // starting view, and (first group) their name is a box after the cube. Discs never overlap discs;
    // name boxes never overlap name boxes or cubes. A name may lie over another cast member's movies.
    var packed = [];           // what is placed so far, in px at the first group's scale: {x, y, r, tag, cube, n}
    var scale = 1;             // the first group's starting zoom: px per unit
    var spheres = [];          // every cube with the reach of its own movies, in units
    var wider = clamp(Math.sqrt(width / height), 0.7, 1.5);
    var scanStep = Math.max(SCAN_STEP, Math.min(width, height) / 90);    // px between the places tried
    /* The n-th place to try: outward from the middle of the stage, evenly spread, stretched to the stage's shape. */
    function spotAt(n) {
      var r = scanStep * Math.sqrt(n), angle = n * GOLDEN_ANGLE;
      return { x: width / 2 + r * Math.cos(angle) * wider, y: height / 2 + r * Math.sin(angle) / wider };
    }
    function overlap(a, b) {
      return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    }
    function discClashes(one, list) {
      for (var k = 0; k < list.length; k++) {
        if (Math.hypot(one.x - list[k].x, one.y - list[k].y) < one.r + list[k].r) { return true; }
      }
      return false;
    }
    function nameClashes(one, list) {
      for (var k = 0; k < list.length; k++) {
        var other = list[k];
        if (one.tag && ((other.tag && overlap(one.tag, other.tag)) || overlap(one.tag, other.cube))) { return true; }
        if (other.tag && overlap(one.cube, other.tag)) { return true; }
      }
      return false;
    }
    /* Places a group at zoom f, each at the first free place outward from `from`. inside: everything
     * must be within the stage (bodies within the margin). Returns the places in px, or null if one has no room. */
    function pack(systems, names, f, inside, from) {
      var edge = cubeExtent(cubeHalf * f, 0, tilt);
      if (inside) {
        // Cheap first: more disc, or more name, than the stage has room for cannot fit however it is arranged.
        var discs = 0, tags = 0;
        systems.forEach(function (system, at) {
          discs += Math.PI * Math.pow(system.reach * f + GAP, 2);
          if (names[at]) { tags += (names[at].w + 6) * (names[at].h + 6); }
        });
        if (discs > 0.9 * (width - 2 * MARGIN) * (height - 2 * MARGIN) || tags > 0.9 * width * height) { return null; }
      }
      var done = [];
      var last = Math.pow(0.8 * Math.max(width, height) / scanStep, 2) * (inside ? 1 : 200);   // inside: far enough to reach the stage's corners
      for (var i = 0; i < systems.length; i++) {
        var r = systems[i].reach * f + GAP, name = names[i], found = null;
        for (var n = from; n < last && !found; n++) {
          var at = spotAt(n);
          if (inside && (at.x - r + GAP < MARGIN || at.x + r - GAP > width - MARGIN || at.y - r + GAP < MARGIN || at.y + r - GAP > height - MARGIN)) { continue; }
          var one = { x: at.x, y: at.y, r: r, n: n, tag: null, side: 0,
            cube: { left: at.x - edge.rx - 1, right: at.x + edge.rx + 1, top: at.y - edge.ry - 1, bottom: at.y + edge.ry + 1 } };
          if (discClashes(one, packed) || discClashes(one, done)) { continue; }
          if (!name) {
            if (!nameClashes(one, packed) && !nameClashes(one, done)) { found = one; }
            continue;
          }
          // The name goes in the first of the eight places beside the cube that is free here, with room kept around it.
          var sides = flushPlaces(at.x, at.y, edge.rx, edge.ry, name.w, name.h);
          for (var side = 0; side < sides.length && !found; side++) {
            var place = sides[side];
            if (inside && (place.left < 3 || place.left + name.w > width - 3 || place.top < 3 || place.top + name.h > height - 3)) { continue; }
            one.tag = { left: place.left - 3, right: place.left + name.w + 3, top: place.top - 3, bottom: place.top + name.h + 3 };
            one.side = side;
            if (!nameClashes(one, packed) && !nameClashes(one, done)) { found = one; }
          }
        }
        if (!found) { return null; }
        done.push(found);
      }
      return done;
    }
    /* The largest zoom, 1 at most and in steps of a twentieth, at which a group fits inside the stage;
     * null if it does not fit even at the smallest. */
    function largestFit(systems, names) {
      for (var twentieths = 20; twentieths >= SMALLEST_FIT * 20; twentieths--) {
        var places = pack(systems, names, twentieths / 20, true, 0);
        if (places) { return { f: twentieths / 20, places: places }; }
      }
      return null;
    }

    var placedMovies = new Set();
    var flatView = { azimuth: 0, tilt: tilt, zoom: 1, center: { x: 0, y: 0, z: 0 }, width: 0, height: 0 };

    var nameRoom = [];         // where the first group's names go at the starting view, in units: {left, right, top, bottom}

    /* True when, at the starting view, less than a sliver of `body` shows past a nearer body, or
     * `body` leaves less than a sliver of a farther one; with underNames, also when it sits under a name. */
    function covers(body, underNames) {
      var at = project(flatView, body), r = reach(body);
      var sliver = 4.5 / scale;          // 4 px and a little at the starting zoom
      if (underNames && nameRoom.some(function (room) {
        var dx = Math.max(room.left - at.x, 0, at.x - room.right), dy = Math.max(room.top - at.y, 0, at.y - room.bottom);
        return dx * dx + dy * dy < r * r;
      })) { return true; }
      return bodies.some(function (other) {
        if (other === body) { return false; }
        var there = project(flatView, other);
        var apart = Math.hypot(at.x - there.x, at.y - there.y);
        return there.depth > at.depth ? apart + r - reach(other) < sliver : apart + reach(other) - r < sliver;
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

      // Movies shared with another cube sit on the line between the two: each cube keeps half the
      // room that line needs, so the two are never pushed closer than their shared movies are wide.
      var sharedRoom = group.map(function () { return cubeReach; });
      between.forEach(function (items) {
        var wide = GAP, biggest = 0;
        items.forEach(function (item) { wide += 2 * radiusOf(item.movie) + GAP; biggest = Math.max(biggest, radiusOf(item.movie)); });
        items[0].anchors.forEach(function (id) {
          var at = ids.get(id);
          sharedRoom[at] = Math.max(sharedRoom[at], cubeReach + (items[0].anchors.length === 2 ? wide / 2 : 2 * biggest + GAP));
        });
      });
      // Each cube's own sphere of movies. The more movies and the bigger they are, the further out they
      // stand, so that at the starting view they do not hide each other. open: how much further still.
      // titles: also far enough out that each movie's title has room beside it.
      function systemsFor(open, titles) {
        return group.map(function (item, at) {
          var own = around[at];
          if (!own.length) { return { ring: 0, reach: sharedRoom[at] * open }; }
          var area = 0, biggestR = 0;
          own.forEach(function (film) { area += Math.pow(film.r + GAP, 2); biggestR = Math.max(biggestR, film.r); });
          var ring = Math.max(cubeReach + biggestR + GAP, Math.sqrt(ROOM * area), titles ? cubeReach + TITLE_ROOM * own.length : 0) * open;
          return { ring: ring, reach: Math.max(ring + biggestR, sharedRoom[at] * open) };
        });
      }
      var systems = systemsFor(1, false);

      // Where each goes at the starting view: packed outward from the middle of the stage in the
      // group's order (sharers first and next to each other), no cast member's movies over another's.
      // The first group is drawn as large as fits with every name beside its cube; if the names cannot
      // all have room, as large as the bodies fit. Later groups go outside what is already there.
      var noNames = group.map(function () { return null; });
      var places;
      if (groupAt === 0) {
        var names = typeof nameBox === "function" ? group.map(function (item) { return nameBox(item.person.id); }) : noNames;
        var fitted = largestFit(systems, names);
        if (fitted) { fitted.named = true; } else { fitted = largestFit(systems, noNames); }
        if (fitted && fitted.f === 1) {
          // Room to spare at full size: the movies stand as far out from their cubes as still fits,
          // with room for their titles if that fits too. This fills the stage instead of leaving its edges empty.
          [true, false].some(function (titles) {
            return OPEN_STEPS.concat(titles ? [1] : []).some(function (open) {
              var wider = systemsFor(open, titles);
              var roomy = pack(wider, fitted.named ? names : noNames, 1, true, 0);
              if (!roomy) { return false; }
              systems = wider;
              fitted.places = roomy;
              return true;
            });
          });
        }
        if (fitted) {
          scale = fitted.f;
          places = fitted.places;
        } else {
          scale = SMALLEST_FIT;
          places = pack(systems, noNames, scale, false, 0);
        }
      } else {
        var reached = packed.reduce(function (most, one) { return Math.max(most, one.n); }, 0);
        places = pack(systems, noNames, scale, false, Math.floor(reached * 0.85));     // outside what is there, not searching through it again
      }
      var depth = 0.4 * Math.min(width, height) / scale;      // how far the middle of the drawing stands toward the reader
      var spots = places.map(function (one, at) {
        packed.push(one);
        if (one.tag) {
          nameRoom.push({ left: (one.tag.left - width / 2) / scale, right: (one.tag.right - width / 2) / scale,
            top: (one.tag.top - height / 2) / scale, bottom: (one.tag.bottom - height / 2) / scale });
        }
        var across = (one.x - width / 2) / scale, up = (height / 2 - one.y) / scale;
        var out = Math.min(3, Math.pow((one.x - width / 2) / (width / 2), 2) + Math.pow((one.y - height / 2) / (height / 2), 2));
        var z = depth * (0.5 - out);                           // a dome: the middle nearest, the rim furthest
        // The height that puts it at `up` on the tilted starting view.
        var spot = { x: across, y: (up + z * Math.sin(tilt)) / Math.cos(tilt), z: z };
        spheres.push({ across: across, up: up, reach: systems[at].reach });
        return spot;
      });
      var movable = [];          // this group's movies around one cube: {body, spot, offset}
      group.forEach(function (item, at) {
        var cube = add("p", item.person.id, spots[at], cubeHalf, false);
        cube.nameAt = places[at].side;
        var own = around[at].slice().sort(function (a, b) { return (b.r - a.r) || (a.movie.id - b.movie.id); });
        own.forEach(function (film, k) {
          var offset = onSphere(k, own.length, systems[at].ring, at * 2.4);
          var body = add("m", film.movie.id, { x: spots[at].x + offset.x, y: spots[at].y + offset.y, z: spots[at].z + offset.z },
            film.r, film.hollow);
          body.home = cube.index;
          movable.push({ body: body, spot: spots[at], offset: offset });
        });
      });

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

      // Nothing may start out hidden, and a name should not have a movie under it: a movie that sits
      // behind or in front of another body, or under a name, at the starting view is walked around its
      // cube, a twelfth of a turn at a time, until it is clear; if no place is clear of both, to one
      // where it is at least not hidden.
      for (var pass = 0; pass < 3; pass++) {
        var moved = false;
        movable.forEach(function (film) {
          if (!covers(film.body, true)) { return; }
          var home = { x: film.body.x, z: film.body.z };
          for (var strict = 1; strict >= 0; strict--) {
            if (strict === 0 && !covers(film.body, false)) { return; }
            for (var twelfth = 1; twelfth < 12; twelfth++) {
              var spin = twelfth * Math.PI / 6;
              film.body.x = clamp(film.spot.x + film.offset.x * Math.cos(spin) + film.offset.z * Math.sin(spin), -LIMIT, LIMIT);
              film.body.z = clamp(film.spot.z - film.offset.x * Math.sin(spin) + film.offset.z * Math.cos(spin), -LIMIT, LIMIT);
              if (!covers(film.body, strict === 1)) { moved = true; return; }
            }
            film.body.x = home.x;
            film.body.z = home.z;
          }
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

    // The starting zoom: the first group's own, or smaller when later groups reach past the stage.
    var fit = scale;
    spheres.forEach(function (one) {
      fit = Math.min(fit, (width / 2 - MARGIN) / (Math.abs(one.across) + one.reach), (height / 2 - MARGIN) / (Math.abs(one.up) + one.reach));
    });
    return { bodies: bodies, lines: lines, fit: clamp(fit, 0.01, 1), center: { x: 0, y: 0, z: 0 }, rMax: size.rMax };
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

  /* Chooses where labels go. candidates come in priority order, each {self, x, y, rx, ry, w, h, first, prefer,
   * folded}: the body's center and how far it reaches on screen across and up, the label's size, and
   * optionally its size folded onto two lines ({w, h}), used when it has no good place on one. bodies is
   * everything on screen, [{x, y, rx, ry, kind, shown}]; a candidate's `self` is its own index there.
   *
   * A label always touches its own body: it is tried after it, before it, below, above, then at the
   * four corners (flushPlaces; `prefer` moves one of the eight to the front), LABEL_GAP px from the
   * body's outline. A place is good when the label is whole inside
   * the stage and touches no label already placed and no cube. It may lie over a movie that is not its
   * own; of the good places, the first that lies over none is taken, else the first (a candidate marked
   * `first` simply takes the first). A label with no good place is not drawn. Nothing is ever moved away from its body, shrunk or cut.
   * Returns, per candidate, {left, top, side, folded} or null. */
  function placeLabels(candidates, bodies, bounds, limit) {
    var CELL = 4;
    var columns = Math.ceil(bounds.width / CELL), rows = Math.ceil(bounds.height / CELL);
    var movieCells = new Uint8Array(columns * rows);
    var labelCells = new Uint8Array(columns * rows);
    var cubes = [];
    bodies.forEach(function (body, at) {
      if (!body.shown) { return; }
      if (body.kind === "p") { cubes.push({ at: at, x: body.x, y: body.y, rx: body.rx, ry: body.ry }); return; }
      // A movie's own cells stop a pixel short of its edge, so a label flush against it is never refused by it.
      var r = body.rx - 1;
      if (!(r > 0)) { return; }
      var c0 = Math.max(0, Math.floor((body.x - r) / CELL)), c1 = Math.min(columns - 1, Math.floor((body.x + r) / CELL));
      var r0 = Math.max(0, Math.floor((body.y - r) / CELL)), r1 = Math.min(rows - 1, Math.floor((body.y + r) / CELL));
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) {
          var cx = (column + 0.5) * CELL - body.x, cy = (row + 0.5) * CELL - body.y;
          if (cx * cx + cy * cy <= r * r) { movieCells[row * columns + column] = 1; }
        }
      }
    });
    function free(cells, place, item) {
      var c0 = Math.floor(place.left / CELL), c1 = Math.floor((place.left + item.w - 0.01) / CELL);
      var r0 = Math.floor(place.top / CELL), r1 = Math.floor((place.top + item.h - 0.01) / CELL);
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) {
          if (cells[row * columns + column]) { return false; }
        }
      }
      return true;
    }
    function fill(place, item) {
      var c0 = Math.max(0, Math.floor((place.left - 2) / CELL)), c1 = Math.min(columns - 1, Math.floor((place.left + item.w + 2) / CELL));
      var r0 = Math.max(0, Math.floor((place.top - 2) / CELL)), r1 = Math.min(rows - 1, Math.floor((place.top + item.h + 2) / CELL));
      for (var row = r0; row <= r1; row++) {
        for (var column = c0; column <= c1; column++) { labelCells[row * columns + column] = 1; }
      }
    }
    function onACube(place, item) {
      return cubes.some(function (cube) {
        if (cube.at === item.self) { return false; }
        var dx = Math.max(place.left - cube.x, 0, cube.x - (place.left + item.w)) / cube.rx;
        var dy = Math.max(place.top - cube.y, 0, cube.y - (place.top + item.h)) / cube.ry;
        return dx * dx + dy * dy < 1;
      });
    }
    function goodPlaces(item) {
      var places = flushPlaces(item.x, item.y, item.rx, item.ry, item.w, item.h);
      // The place the layout kept clear for a name is tried first.
      if (item.prefer > 0 && item.prefer < places.length) { places.unshift(places.splice(item.prefer, 1)[0]); }
      return places.filter(function (place) {
        return place.left >= 2 && place.top >= 2 && place.left + item.w <= bounds.width - 2 && place.top + item.h <= bounds.height - 2 &&
          free(labelCells, place, item) && !onACube(place, item);
      });
    }
    var placed = 0;
    return candidates.map(function (item) {
      if (placed >= limit || !(item.w > 0) || !(item.h > 0)) { return null; }
      var shape = item, good = goodPlaces(item);
      if (!good.length && item.folded) {
        // No room for it on one line: the same words on two lines, tried in the same eight places.
        shape = { self: item.self, x: item.x, y: item.y, rx: item.rx, ry: item.ry, w: item.folded.w, h: item.folded.h };
        good = goodPlaces(shape);
      }
      if (!good.length) { return null; }
      // A name takes the first good place (the layout kept one clear for it); a title prefers one over no movie.
      var place = item.first ? good[0] : (good.filter(function (candidate) { return free(movieCells, candidate, shape); })[0] || good[0]);
      fill(place, shape);
      placed += 1;
      return { left: Math.round(place.left * 2) / 2, top: Math.round(place.top * 2) / 2, side: place.side, folded: shape !== item };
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
    reach: reach, project: project, cubeExtent: cubeExtent, resetView: resetView, hiddenBodies: hiddenBodies, layoutScene: layoutScene,
    labelBox: labelBox, flushPlaces: flushPlaces, placeFacing: placeFacing, placeLabels: placeLabels, pickBody: pickBody, clamp: clamp,
    REGULAR_MIN_EPISODES: REGULAR_MIN_EPISODES, GUEST_ROWS: GUEST_ROWS, MOVIE_ROWS: MOVIE_ROWS,
    EPISODE_STEPS: EPISODE_STEPS, BATCH: BATCH, MAX_BODIES: MAX_BODIES, MAX_LINES: MAX_LINES, MAX_LABELS: MAX_LABELS,
    CUBE: CUBE, CUBE_TURN: CUBE_TURN, LABEL_GAP: LABEL_GAP, SMALL: SMALL, MARGIN: MARGIN, RESET_TILT: RESET_TILT, PICK_REACH: PICK_REACH
  };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.GilmoreLogic = api;
  }
})(this);
