/* Where the Gilmore Girls cast went.
 *
 * Reads window.GILMORE_CAST (data/cast.js, written by model/fetch.py) and renders three lists.
 * Every number on the page is computed here from that file. Strings in it are community-edited
 * and untrusted: they reach the page through textContent only, and are never used as markup,
 * a selector, an id, a class name or a URL.
 */
(function () {
  "use strict";

  var REGULAR_MIN_EPISODES = 10;   // model/fetch.py holds the same number; the page says "10 or more episodes"
  var GUEST_ROWS = 25;
  var MOVIE_ROWS = 10;
  var UNDER_LINES = 2;
  var EXPIRES_AFTER_DAYS = 180;    // the source's terms cap caching at six months
  var NAMED_MOVIE_ID = 9779;       // The Sisterhood of the Traveling Pants: the one movie the request named
  var FLASH_MS = 1600;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
    "September", "October", "November", "December"];
  var SECTION_IDS = ["most-hits", "connected", "guests"];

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
        regular: raw.episodes >= REGULAR_MIN_EPISODES,
        haystack: fold(characters.join(" ") + " " + raw.name),
        credits: []            // {movie, order}, known box office only, biggest first
      });
    });
    var movies = [];
    data.movies.forEach(function (raw) {
      if (!raw || !isCount(raw.id) || typeof raw.title !== "string" || !isCount(raw.year) ||
          !(raw.revenue === null || (isCount(raw.revenue) && raw.revenue > 0)) || !Array.isArray(raw.cast)) { return; }
      var movie = { id: raw.id, title: raw.title, year: raw.year, revenue: raw.revenue, cast: [] };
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
      if (movie.revenue !== null) {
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

  var api = {
    plural: plural, ordinal: ordinal, money: money, billed: billed, longDate: longDate, isExpired: isExpired,
    fold: fold, buildModel: buildModel, tally: tally, ranked: ranked, sharedMovies: sharedMovies, matches: matches,
    REGULAR_MIN_EPISODES: REGULAR_MIN_EPISODES, GUEST_ROWS: GUEST_ROWS, MOVIE_ROWS: MOVIE_ROWS
  };
  if (typeof module === "object" && module.exports) {   // node tests load the functions above and stop here
    module.exports = api;
    return;
  }

  // ------------------------------------------------------------------ page

  function $(id) { return document.getElementById(id); }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined) { node.textContent = text; }
    return node;
  }

  function show(node, visible) { node.hidden = !visible; }

  function fill(node, children) {
    node.textContent = "";
    children.forEach(function (child) { node.appendChild(child); });
  }

  var model = buildModel(window.GILMORE_CAST);
  if (!model) {
    show($("load-error"), true);
    return;
  }
  if (isExpired(model.fetched, Date.now())) {
    show($("expired"), true);
    return;
  }

  var radios = Array.prototype.slice.call(document.querySelectorAll('input[name="bar"]'));
  var settings = radios.map(function (radio) { return Number(radio.value); });    // millions of dollars
  var defaultSetting = Number(radios.filter(function (radio) { return radio.defaultChecked; })[0].value);
  var state = { setting: defaultSetting, guests: false, allGuests: false, allMovies: false, query: "", open: new Set() };
  var rowsById = new Map();      // person id -> the element that stands for that person in the current render
  var unknownBuilt = false;

  function settingWords(value) {
    var radio = radios[settings.indexOf(value)];
    return radio.labels[0].textContent;
  }

  function lowerSetting() {
    var at = settings.indexOf(state.setting);
    return at > 0 ? settings[at - 1] : null;
  }

  function amount(revenue) { return money(revenue, settings); }

  /* A regular is known by the character, a guest by the actor: that name leads, the other follows. */
  function leadName(person) { return person.regular && person.character ? person.character : person.name; }

  function otherName(person) { return leadName(person) === person.name ? person.character : person.name; }

  /* The muted line under a name in a movie's cast: the other name, the episodes, the billing. */
  function castDetail(entry) {
    var person = entry.person;
    return [otherName(person), plural(person.episodes, "episode", "episodes"), billed(entry.order)]
      .filter(function (part) { return part !== ""; }).join(" \u00b7 ");
  }

  function underLine(credit) {
    return credit.movie.title + ", " + credit.movie.year + ", earned " + amount(credit.movie.revenue) +
      ", under " + settingWords(state.setting) + ".";
  }

  // ---- rows

  function personRow(entry, scaleMax, isGuest) {
    var person = entry.person;
    var row = el("details", "row");
    var grid = el("span", "summary-grid");   // inside the summary, because older Safari lays out no grid on a summary itself
    grid.appendChild(el("span", "lead-name", leadName(person)));
    var second = otherName(person);
    if (isGuest) { second += (second ? ", " : "") + plural(person.episodes, "episode", "episodes"); }
    if (second) { grid.appendChild(el("span", "other-name", second)); }
    var tallyBox = el("span", "tally");
    var track = el("span", "track");
    track.setAttribute("aria-hidden", "true");
    var bar = el("span", "bar");
    bar.style.width = (entry.hits.length / scaleMax * 100) + "%";   // length is the count: one scale, zero baseline
    track.appendChild(bar);
    tallyBox.appendChild(track);
    tallyBox.appendChild(el("span", "count", plural(entry.hits.length, "hit", "hits")));
    grid.appendChild(tallyBox);
    var topHit = entry.hits[0].movie;
    grid.appendChild(el("span", "biggest", "Biggest hit: " + topHit.title + ", " + amount(topHit.revenue)));
    if (entry.named) {
      grid.appendChild(el("span", "under", underLine(entry.named)));
    }
    row.appendChild(el("summary")).appendChild(grid);

    var panel = el("div", "panel");
    if (!isGuest) {
      panel.appendChild(el("p", "episodes", plural(person.episodes, "episode", "episodes")));
    }
    var list = el("ol", "hits");
    entry.hits.forEach(function (credit) {
      var item = el("li");
      item.appendChild(el("span", "title", credit.movie.title + ", " + credit.movie.year));
      item.appendChild(el("span", "amount", amount(credit.movie.revenue)));
      item.appendChild(el("span", "billing", billed(credit.order)));
      list.appendChild(item);
    });
    panel.appendChild(list);
    entry.under.forEach(function (credit) {
      if (credit !== entry.named) { panel.appendChild(el("p", "under", underLine(credit))); }
    });
    row.appendChild(panel);

    row.open = state.open.has(person.id);
    row.addEventListener("toggle", function () {
      if (row.open) { state.open.add(person.id); } else { state.open.delete(person.id); }
    });
    rowsById.set(person.id, row);
    return row;
  }

  function zeroItem(entry) {
    var person = entry.person;
    var item = el("li");
    item.tabIndex = -1;
    item.appendChild(el("span", "lead-name", leadName(person)));
    if (otherName(person)) {
      item.appendChild(document.createTextNode(", "));      // real text, so the line reads and copies as "Gil, Sebastian Bach"
      item.appendChild(el("span", "other-name", otherName(person)));
    }
    if (entry.named) { item.appendChild(el("span", "under", underLine(entry.named))); }
    rowsById.set(person.id, item);
    return item;
  }

  function movieBlock(movie, cast, linked) {
    var block = el("div", "movie");
    var head = el("div", "movie-head");
    head.appendChild(el("h3", "title", movie.title + ", " + movie.year));
    head.appendChild(el("span", "amount", movie.revenue === null ? "Unknown" : amount(movie.revenue)));
    block.appendChild(head);
    if (linked) {
      block.appendChild(el("p", "cast-count", plural(cast.length, "cast member", "cast members")));
    }
    var list = el("ul", "cast");
    cast.forEach(function (entry) {
      var item = el("li");
      if (linked) {
        var link = el("button", "person-link", leadName(entry.person));
        link.type = "button";
        link.setAttribute("aria-label", leadName(entry.person) + ", go to their hits");
        link.addEventListener("click", function () { goToPerson(entry.person.id); });
        item.appendChild(link);
        item.appendChild(el("span", "cast-detail", castDetail(entry)));
      } else {
        item.textContent = leadName(entry.person) + " \u00b7 " + castDetail(entry);
      }
      list.appendChild(item);
    });
    block.appendChild(list);
    return block;
  }

  // ---- render

  function render() {
    var words = settingWords(state.setting);
    var minRevenue = state.setting * 1e6;
    var lower = lowerSetting();
    var lowerText = lower === null ? "" : "Show " + settingWords(lower) + " or more";
    var query = fold(state.query.trim());
    rowsById.clear();

    $("status").textContent = "Showing movies that earned " + words + " or more worldwide.";
    Array.prototype.forEach.call(document.querySelectorAll(".setting-words"), function (node) {
      node.textContent = words;
    });

    var regulars = ranked(model.regulars, minRevenue);
    var guests = ranked(model.guests, minRevenue).filter(function (entry) { return entry.hits.length > 0; });
    var scaleMax = Math.max(1, regulars.length ? regulars[0].hits.length : 0, guests.length ? guests[0].hits.length : 0);
    var found = function (entry) { return matches(entry.person, query); };

    // Regulars: rows for those with hits, one group for those with none.
    var withHits = regulars.filter(function (entry) { return entry.hits.length > 0 && found(entry); });
    var without = regulars.filter(function (entry) { return entry.hits.length === 0 && found(entry); });
    $("regulars-total").textContent = number(model.regulars.length);
    fill($("regular-rows"), withHits.map(function (entry) { return personRow(entry, scaleMax, false); }));
    show($("zero"), without.length > 0);
    $("zero-sentence").textContent = "No regular has a movie that earned " + words + " or more worldwide.";
    $("zero-count").textContent = plural(0, "hit", "hits");
    fill($("zero-list"), without.map(zeroItem));
    $("zero-lower").textContent = lowerText;
    show($("zero-lower"), lower !== null);
    show($("regulars-no-match"), withHits.length + without.length === 0);

    // Shared movies.
    var shared = sharedMovies(model, minRevenue, state.guests);
    var sharedFound = shared.filter(function (item) { return item.cast.some(found); });
    var sharedShown = state.allMovies ? sharedFound : sharedFound.slice(0, MOVIE_ROWS);
    $("shared-lead").textContent = "Movies with two or more " + (state.guests ? "regulars or guests" : "regulars") +
      ", at " + words + " or more worldwide.";
    $("include-guests").setAttribute("aria-pressed", state.guests ? "true" : "false");
    fill($("shared-list"), sharedShown.map(function (item) { return movieBlock(item.movie, item.cast, true); }));
    show($("shared-none"), shared.length === 0);
    $("shared-none").textContent = "No movie has two or more " + (state.guests ? "cast members" : "regulars") +
      " at " + words + " or more worldwide.";
    $("shared-lower").textContent = lowerText;
    show($("shared-lower"), shared.length === 0 && lower !== null);
    show($("shared-no-match"), shared.length > 0 && sharedFound.length === 0);
    show($("shared-more"), sharedFound.length > MOVIE_ROWS);
    $("shared-more").textContent = state.allMovies ? "Show fewer movies" :
      "Show all " + plural(sharedFound.length, "movie", "movies");

    // Guests: only those with a hit, most hits first.
    $("guests-total").textContent = number(guests.length);
    var guestsFound = guests.filter(found);
    var guestsShown = state.allGuests ? guestsFound : guestsFound.slice(0, GUEST_ROWS);
    fill($("guest-rows"), guestsShown.map(function (entry) { return personRow(entry, scaleMax, true); }));
    show($("guests-none"), guests.length === 0);
    $("guests-none").textContent = "No guests have a movie that earned " + words + " or more worldwide.";
    $("guests-lower").textContent = lowerText;
    show($("guests-lower"), guests.length === 0 && lower !== null);
    show($("guests-no-match"), guests.length > 0 && guestsFound.length === 0);
    show($("guests-more"), guestsFound.length > GUEST_ROWS);
    $("guests-more").textContent = state.allGuests ? "Show fewer guests" :
      "Show all " + plural(guestsFound.length, "guest", "guests");

    // Where the search found things: three links, one to each list.
    show($("find-status"), query !== "");
    $("find-regulars").textContent = plural(withHits.length + without.length, "regular", "regulars");
    $("find-shared").textContent = plural(sharedFound.length, "shared movie", "shared movies");
    $("find-guests").textContent = plural(guestsFound.length, "guest", "guests");

    writeUrl(window.location.hash);
  }

  function buildUnknown() {
    if (unknownBuilt) { return; }
    unknownBuilt = true;
    fill($("unknown-list"), model.unknown.map(function (movie) { return movieBlock(movie, movie.cast, false); }));
  }

  // ---- URL state: replaceState only, so the back button always leaves the page

  function writeUrl(hash) {
    var params = [];
    if (state.setting !== defaultSetting) { params.push("bar=" + state.setting); }
    if (state.guests) { params.push("guests=1"); }
    var here = window.location;
    var address = here.pathname + (params.length ? "?" + params.join("&") : "") + hash;
    if (address === here.pathname + here.search + here.hash) { return; }
    try {
      window.history.replaceState(null, "", address);
    } catch (error) {
      // Browsers limit how often the address may change. It is a convenience; the page is already right.
    }
  }

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    var setting = Number(params.get("bar"));
    if (settings.indexOf(setting) !== -1) { state.setting = setting; }
    state.guests = params.get("guests") === "1";
    radios[settings.indexOf(state.setting)].checked = true;
  }

  // ---- moving to a person's row

  function goToPerson(id) {
    var person = model.byId.get(id);
    if (!person) { return; }
    var hasHits = tally(person, state.setting * 1e6).hits.length > 0;
    if (!person.regular && !hasHits) { return; }   // a guest with no hits at this setting has no row
    state.query = "";
    $("find").value = "";
    if (hasHits) { state.open.add(id); }
    render();
    if (!rowsById.has(id)) {
      state.allGuests = true;     // a guest below the first rows
      render();
    }
    var target = rowsById.get(id);   // always there: every regular has a row or a place in the no-hits group
    writeUrl("#p" + id);
    var focusable = target.tagName === "DETAILS" ? target.firstElementChild : target;
    target.scrollIntoView({ block: "center" });
    focusable.focus({ preventScroll: true });
    target.classList.add("flash");
    window.setTimeout(function () { target.classList.remove("flash"); }, FLASH_MS);
  }

  function followHash() {
    var person = /^#p(\d{1,12})$/.exec(window.location.hash);
    if (person) {
      goToPerson(Number(person[1]));
      return;
    }
    var at = SECTION_IDS.indexOf(window.location.hash.slice(1));
    if (at !== -1) { $(SECTION_IDS[at]).scrollIntoView(); }
  }

  // ---- wiring

  function useLowerSetting() {
    var lower = lowerSetting();
    if (lower === null) { return; }
    state.setting = lower;
    radios[settings.indexOf(lower)].checked = true;
    render();
    $("status").focus();
  }

  radios.forEach(function (radio) {
    radio.addEventListener("change", function () {
      state.setting = Number(radio.value);
      render();
    });
  });
  ["zero-lower", "shared-lower", "guests-lower"].forEach(function (id) {
    $(id).addEventListener("click", useLowerSetting);
  });
  $("include-guests").addEventListener("click", function () {
    state.guests = !state.guests;
    render();
  });
  $("shared-more").addEventListener("click", function () {
    state.allMovies = !state.allMovies;
    render();
  });
  $("guests-more").addEventListener("click", function () {
    state.allGuests = !state.allGuests;
    render();
  });
  $("find").addEventListener("input", function () {
    state.query = $("find").value;
    render();
  });
  $("unknown").addEventListener("toggle", buildUnknown);
  window.addEventListener("hashchange", followHash);

  var pulled = longDate(model.fetched);
  Array.prototype.forEach.call(document.querySelectorAll(".pull-date"), function (node) { node.textContent = pulled; });
  $("unknown-summary").textContent = "Box office unknown for " + plural(model.unknown.length, "movie", "movies");
  show($("source-lines"), true);
  show($("fetched-line"), true);

  readUrl();
  show($("app"), true);
  render();
  followHash();
})();
