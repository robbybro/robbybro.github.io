/* Where the Gilmore Girls cast went: the page.
 *
 * Reads window.GILMORE_CAST (data/cast.js, written by model/fetch.py). Every number on the page is
 * computed from that file by logic.js. Strings in it are community-edited and untrusted: they reach
 * the page through textContent only, and are never used as markup, a selector, an id, a class name or a URL.
 *
 * Two views of the same data: the drawing (stage.js draws it; this file owns its settings, summary,
 * buttons, key and details) and the lists below it. This is a classic script that imports nothing, so
 * the lists work even when the drawing's files do not load or the browser will not start it.
 */
(function () {
  "use strict";

  var L = window.GilmoreLogic;
  var FLASH_MS = 1600;
  var SLOW_MS = 1000;              // after this long without a drawing, say what is being arranged
  var SECTION_IDS = ["drawing", "lists", "most-hits", "zero", "connected", "guests"];
  var DEFAULT_EPISODES = 10;       // where the lists split regulars from guests
  var TURN_STEP = 15;              // degrees per press
  var TILT_STEP = 10;
  var ZOOM_STEP = 1.5;             // times per press
  var MAX_REBUILDS = 3;            // times in a row the drawing is started again after the browser drops it
  var STEADY_MS = 30000;           // a restarted drawing that stays up this long clears that count
  var KEY_AMOUNTS = [["key-disc-100", 100e6], ["key-disc-500", 500e6], ["key-disc-2000", 2e9]];
  var NO_MATCH = "No cast member matches. Try a first name.";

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

  var model = L ? L.buildModel(window.GILMORE_CAST) : null;
  if (!model) {
    show($("load-error"), true);
    return;
  }
  if (L.isExpired(model.fetched, Date.now())) {
    show($("expired"), true);
    return;
  }

  var plural = L.plural, number = L.number;
  var barSelect = $("bar"), episodeSelect = $("eps");
  var settings = Array.prototype.map.call(barSelect.options, function (option) { return Number(option.value); });   // millions of dollars
  var defaultSetting = Number(Array.prototype.filter.call(barSelect.options, function (option) { return option.defaultSelected; })[0].value);
  var state = {
    setting: defaultSetting, guests: false, allGuests: false, allMovies: false, query: "", open: new Set(),
    episodes: DEFAULT_EPISODES, sharedOnly: false, batches: 1,
    selection: null,             // {kind: "p" or "m", id} of the body whose details are open
    listPerson: null,            // the cast member whose row in the lists a link last led to (their id), if that is what the address names
    drag: false,                 // the switch: a finger drag turns the drawing (touch), the wheel zooms it (mouse)
    titles: false                // the switch: movie titles are placed before cast members' names
  };
  var rowsById = new Map();      // person id -> the element that stands for that person in the current render
  var unknownBuilt = false;

  function settingWords(value) {
    return barSelect.options[settings.indexOf(value)].textContent;
  }

  function stepFrom(list, value, by) {
    var at = list.indexOf(value) + by;
    return at >= 0 && at < list.length ? list[at] : null;
  }

  function lowerSetting() { return stepFrom(settings, state.setting, -1); }

  function amount(revenue) { return L.money(revenue, settings); }

  /* A regular is known by the character, a guest by the actor: that name leads, the other follows. */
  function leadName(person) { return person.regular && person.character ? person.character : person.name; }

  function otherName(person) { return leadName(person) === person.name ? person.character : person.name; }

  /* The muted line under a name in a movie's cast: the other name, the episodes, the billing. */
  function castDetail(entry) {
    var person = entry.person;
    return [otherName(person), plural(person.episodes, "episode", "episodes"), L.billed(entry.order)]
      .filter(function (part) { return part !== ""; }).join(" \u00b7 ");
  }

  function underLine(credit) {
    return credit.movie.title + ", " + credit.movie.year + ", earned " + amount(credit.movie.revenue) +
      ", under " + settingWords(state.setting) + ".";
  }

  function textButton(text, label, onClick) {
    var button = el("button", "text-button", text);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", onClick);
    return button;
  }

  // ================================================================== the lists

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
      item.appendChild(el("span", "billing", L.billed(credit.order)));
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
    head.appendChild(el("h4", "title", movie.title + ", " + movie.year));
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

  function renderLists() {
    var words = settingWords(state.setting);
    var minRevenue = state.setting * 1e6;
    var lower = lowerSetting();
    var lowerText = lower === null ? "" : "Show " + settingWords(lower) + " or more";
    var query = L.fold(state.query.trim());
    rowsById.clear();

    $("status").textContent = "Showing movies that earned " + words + " or more worldwide.";
    Array.prototype.forEach.call(document.querySelectorAll(".setting-words"), function (node) {
      node.textContent = words;
    });

    var regulars = L.ranked(model.regulars, minRevenue);
    var guests = L.ranked(model.guests, minRevenue).filter(function (entry) { return entry.hits.length > 0; });
    var scaleMax = Math.max(1, regulars.length ? regulars[0].hits.length : 0, guests.length ? guests[0].hits.length : 0);
    // The one search field finds a cast member by character or actor, or by the title of one of their hits.
    var found = function (entry) {
      return L.matches(entry.person, query) ||
        entry.hits.some(function (credit) { return L.titleMatches(credit.movie, query); });
    };
    var foundCast = function (entry) { return L.matches(entry.person, query); };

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
    var shared = L.sharedMovies(model, minRevenue, state.guests);
    var sharedFound = shared.filter(function (item) { return item.cast.some(foundCast) || L.titleMatches(item.movie, query); });
    var sharedShown = state.allMovies ? sharedFound : sharedFound.slice(0, L.MOVIE_ROWS);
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
    show($("shared-more"), sharedFound.length > L.MOVIE_ROWS);
    $("shared-more").textContent = state.allMovies ? "Show fewer movies" :
      "Show all " + plural(sharedFound.length, "movie", "movies");

    // Guests: only those with a hit, most hits first.
    $("guests-total").textContent = number(guests.length);
    var guestsFound = guests.filter(found);
    var guestsShown = state.allGuests ? guestsFound : guestsFound.slice(0, L.GUEST_ROWS);
    fill($("guest-rows"), guestsShown.map(function (entry) { return personRow(entry, scaleMax, true); }));
    show($("guests-none"), guests.length === 0);
    $("guests-none").textContent = "No guests have a movie that earned " + words + " or more worldwide.";
    $("guests-lower").textContent = lowerText;
    show($("guests-lower"), guests.length === 0 && lower !== null);
    show($("guests-no-match"), guests.length > 0 && guestsFound.length === 0);
    show($("guests-more"), guestsFound.length > L.GUEST_ROWS);
    $("guests-more").textContent = state.allGuests ? "Show fewer guests" :
      "Show all " + plural(guestsFound.length, "guest", "guests");

    // Where the search found things: three links, one to each list.
    show($("find-status"), query !== "");
    $("find-regulars").textContent = plural(withHits.length + without.length, "regular", "regulars");
    $("find-shared").textContent = plural(sharedFound.length, "shared movie", "shared movies");
    $("find-guests").textContent = plural(guestsFound.length, "guest", "guests");
  }

  function buildUnknown() {
    if (unknownBuilt) { return; }
    unknownBuilt = true;
    fill($("unknown-list"), model.unknown.map(function (movie) { return movieBlock(movie, movie.cast, false); }));
  }

  // ================================================================== the drawing

  var stage = null;              // the WebGL stage, once stage.js has started it
  var createStage = null;
  var drawingOff = false;        // this browser cannot show the drawing: the text block stands in for it
  var stageLost = false;
  var rebuilds = 0;
  var idle = "";                 // why the stage is empty, when there is nothing to draw: said in the hint row under it
  var drawn = null;              // what the last render chose: the set, each body's key, and the layout on the stage
  var moreBatches = 1;           // how many groups the "Show more" button would bring the drawing to
  var coarse = window.matchMedia("(pointer: coarse)");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var slowTimer = null;
  var steadyTimer = null;
  var VIEW_CONTROLS = ["drag-switch", "titles-switch", "zoom-in", "zoom-out", "reset-view", "turn-left", "turn-right", "tilt-up", "tilt-down"];

  function keyOf(selection) { return selection ? selection.kind + selection.id : null; }

  /* The name on a cast member's cube: the first character for a regular, the actor for a guest. */
  function markName(person) { return person.regular && person.firstCharacter ? person.firstCharacter : person.name; }

  function episodeWords(value) { return value + " or more episodes"; }

  function hasHave(n, one, other) { return n === 1 ? "1 " + one + " has" : number(n) + " " + other + " have"; }

  function currentSet(overrides) {
    var options = {
      minRevenue: state.setting * 1e6, minEpisodes: state.episodes, sharedOnly: state.sharedOnly,
      query: L.fold(state.query.trim()), batches: state.batches
    };
    Object.keys(overrides || {}).forEach(function (name) { options[name] = overrides[name]; });
    return L.drawingSet(model, options);
  }

  function isDrawn(selection) {
    if (!selection || !drawn) { return false; }
    return drawn.keys.has(keyOf(selection));
  }

  /* What stands in the middle of the stage when nothing is drawn: the ways out (buttons, a link). Why
   * nothing is drawn is said once, in the hint row under the stage (renderHint). The only text here is
   * the line shown while the drawing's files are still arriving. */
  function stageNote(text, actions) {
    var note = $("stage-note");
    var offer = actions || {};
    var episodes = offer.episodes === undefined || offer.episodes === null ? null : offer.episodes;
    var dollars = offer.dollars === undefined || offer.dollars === null ? null : offer.dollars;
    $("stage-note-text").textContent = text;
    $("note-episodes").textContent = episodes === null ? "" : "Show " + episodeWords(episodes);
    show($("note-episodes"), episodes !== null);
    $("note-episodes").dataset.value = episodes === null ? "" : String(episodes);
    $("note-dollars").textContent = dollars === null ? "" : "Show " + settingWords(dollars) + " or more";
    show($("note-dollars"), dollars !== null);
    $("note-dollars").dataset.value = dollars === null ? "" : String(dollars);
    show($("note-again"), offer.again === true);
    show($("note-lists"), offer.lists === true);
    show(note, text !== "" || episodes !== null || dollars !== null || offer.again === true || offer.lists === true);
  }

  function renderDrawing(keepView) {
    var words = settingWords(state.setting);
    var set = currentSet();
    $("draw-status").textContent = "Showing cast members with " + episodeWords(state.episodes) +
      " and movies that earned " + words + " or more worldwide.";
    $("shared-only").setAttribute("aria-pressed", state.sharedOnly ? "true" : "false");

    var keys = new Set();
    set.people.forEach(function (item) { keys.add("p" + item.person.id); });
    set.movies.forEach(function (item) { keys.add("m" + item.movie.id); });
    set.hollow.forEach(function (item) { keys.add("m" + item.movie.id); });
    var earlier = drawn && keepView === true ? drawn.layout : null;      // "Show more" grows the layout already on the stage
    drawn = { set: set, keys: keys, layout: null };
    if (state.selection && !isDrawn(state.selection)) { state.selection = null; }

    var bodyCount = set.people.length + set.movies.length + set.hollow.length;
    var tooMany = !L.withinCaps(bodyCount, set.lines);
    var empty = set.people.length === 0;
    var query = L.fold(state.query.trim());

    // The summary: what is drawn, in words. Nothing when nothing is. The longer sentence is the
    // drawing's description for a screen reader only.
    var summary = "", describe = "", extra = [], noHitLink = false;
    if (!empty && !tooMany) {
      var counts = plural(set.people.length, "cast member", "cast members") + " and " + plural(set.movies.length, "movie", "movies");
      var sharing = hasHave(set.shared, "movie", "movies") + " two or more cast members.";
      summary = counts + ". " + sharing;
      describe = "A drawing of " + counts + ", with a line from each movie to every cast member in it. " + sharing +
        " The lists have the same information.";
      if (set.total > set.within) {
        extra.push("Showing " + number(set.people.length) + " of the " + number(set.total) + " cast members who " +
          (query === "" ? "have a hit, the " + number(set.people.length) + " with the most hits." : "match."));
      }
      if (set.leftOut > 0 && set.guestsLeftOut > 0) {
        extra.push(hasHave(set.leftOut, "more cast member", "more cast members") + " no hit at " + words +
          ". The lists do not show guests with no hits.");
      } else if (set.leftOut > 0) {
        extra.push(hasHave(set.leftOut, "cast member", "cast members") + " no hit at " + words + ".");
        noHitLink = !$("zero").hidden;      // they are regulars: the lists name them in one group
      }
    }
    $("draw-summary").textContent = summary;
    $("draw-describe").textContent = describe;
    $("draw-extra").textContent = extra.join(" ");
    show($("draw-no-hit"), noHitLink);

    // "Show more": the next group that adds someone, unless it would pass a ceiling.
    var more = 0;
    moreBatches = state.batches;
    if (!empty && !tooMany) {
      for (var ahead = state.batches + 1; more === 0 && (ahead - 1) * L.BATCH < set.total; ahead++) {
        var next = currentSet({ batches: ahead });
        if (!L.withinCaps(next.people.length + next.movies.length + next.hollow.length, next.lines)) { break; }
        more = next.people.length - set.people.length;
        moreBatches = ahead;
      }
    }
    $("draw-more").textContent = more > 0 ? "Show " + plural(more, "more cast member", "more cast members") : "";
    show($("draw-more"), more > 0);

    renderGoTo(set);
    renderDetails();
    window.clearTimeout(slowTimer);
    if (!stage) {
      // The drawing's files are still arriving. Say so only when it takes long, and never to a reader who asked for no motion.
      if (!drawingOff && !empty && !tooMany && !calm.matches) {
        slowTimer = window.setTimeout(function () {
          if (!stage && !drawingOff) {
            stageNote("Arranging " + plural(set.people.length, "cast member", "cast members") + " and " +
              plural(set.movies.length, "movie", "movies") + ".");
          }
        }, SLOW_MS);
      }
      return;
    }
    if (stageLost) { return; }

    // Nothing to draw: the hint row says why, the stage offers the ways out, and the view's controls are off.
    if (tooMany) {
      stage.setScene({ bodies: [], lines: [], fit: 1, center: { x: 0, y: 0, z: 0 } }, false);
      idle = plural(set.people.length, "cast member", "cast members") + " and " + plural(set.movies.length, "movie", "movies") +
        " are too many to draw at once.";
      stageNote("", { episodes: stepFrom(L.EPISODE_STEPS, state.episodes, 1), dollars: stepFrom(settings, state.setting, 1), lists: true });
      renderKey(null);
      renderHint();
      return;
    }
    if (empty) {
      stage.setScene({ bodies: [], lines: [], fit: 1, center: { x: 0, y: 0, z: 0 } }, false);
      var lowerSteps = { episodes: stepFrom(L.EPISODE_STEPS, state.episodes, -1), dollars: lowerSetting() };
      if (query !== "" && set.beforeSearch > 0) {
        idle = NO_MATCH;
        stageNote("");
      } else if (state.sharedOnly && currentSet({ sharedOnly: false, query: "" }).people.length > 0) {
        idle = "No movie that earned " + words + " or more has two or more cast members with " + episodeWords(state.episodes) + ".";
        stageNote("", lowerSteps);
      } else {
        idle = "No cast member with " + episodeWords(state.episodes) + " has a movie that earned " + words + " or more worldwide.";
        stageNote("", lowerSteps);
      }
      renderKey(null);
      renderHint();
      return;
    }
    idle = "";
    stageNote("");
    renderHint();

    // A movie's label is its title; two drawn movies with one title both add the year. The largest movie
    // on show also carries its amount, so size can be read on the stage itself.
    var titles = new Map();
    set.movies.concat(set.hollow).forEach(function (item) { titles.set(item.movie.title, (titles.get(item.movie.title) || 0) + 1); });
    function titleOf(movie) { return titles.get(movie.title) > 1 ? movie.title + ", " + movie.year : movie.title; }
    var largest = set.movies[0].movie;
    var largestLabel = titleOf(largest) + ", " + amount(largest.revenue);
    // The layout is told how big each name is, and that one label, so it can keep a place for each.
    var layout = L.layoutScene(set, stage.size(), model.maxRevenue, function (id) {
      return stage.measure(markName(model.byId.get(id)), true);
    }, earlier, stage.measure(largestLabel, false));
    drawn.layout = layout;
    var order = new Map(), byHits = new Map();
    set.movies.forEach(function (item, at) { order.set(item.movie.id, at); });       // biggest box office first
    set.people.forEach(function (item, at) { byHits.set(item.person.id, at); });     // most hits first
    layout.bodies.forEach(function (body) {
      if (body.kind === "p") {
        body.label = markName(model.byId.get(body.id));
        body.order = byHits.get(body.id);
      } else {
        var movie = model.movieById.get(body.id);
        body.order = order.has(body.id) ? order.get(body.id) : set.movies.length;
        body.lead = body.id === largest.id && !body.hollow;
        body.label = body.lead ? largestLabel : titleOf(movie);
      }
    });
    stage.setScene(layout, keepView === true);
    renderKey(layout);
    applyMarks();
  }

  /* The size key: three circles at the drawing's own scale at the starting view. */
  function renderKey(layout) {
    KEY_AMOUNTS.forEach(function (pair) {
      var across = layout ? 2 * L.movieRadius(pair[1], model.maxRevenue, layout.rMax) * layout.fit : 0;
      var disc = $(pair[0]);
      disc.style.width = across.toFixed(2) + "px";
      disc.style.height = across.toFixed(2) + "px";
    });
  }

  function renderGoTo(set) {
    var select = $("go-to");
    var options = [el("option", "", "No cast member selected")];
    options[0].value = "";
    set.people.slice().sort(function (a, b) {
      return leadName(a.person).localeCompare(leadName(b.person), "en") || (a.person.id - b.person.id);
    }).forEach(function (item) {
      var other = otherName(item.person);
      var option = el("option", "", leadName(item.person) + (other ? ", " + other : ""));
      option.value = String(item.person.id);
      options.push(option);
    });
    fill(select, options);
    select.value = state.selection && state.selection.kind === "p" ? String(state.selection.id) : "";
  }

  /* The selected body, its neighbours and the search's own matches, for the stage to ring and label. */
  function applyMarks() {
    if (!stage || !drawn) { return; }
    var set = drawn.set;
    var near = [], found = [];
    var selection = state.selection;
    if (selection && selection.kind === "p") {
      set.movies.forEach(function (item) {
        if (item.cast.some(function (entry) { return entry.person.id === selection.id; })) { near.push("m" + item.movie.id); }
      });
      set.hollow.forEach(function (item) { if (item.person.id === selection.id) { near.push("m" + item.movie.id); } });
    } else if (selection) {
      var movie = set.movieById.get(selection.id);
      if (movie) { movie.cast.forEach(function (entry) { near.push("p" + entry.person.id); }); }
      set.hollow.forEach(function (item) { if (item.movie.id === selection.id) { near.push("p" + item.person.id); } });
    }
    if (state.query.trim() !== "") {
      set.people.forEach(function (item) { if (item.found) { found.push("p" + item.person.id); } });
      set.movies.forEach(function (item) { if (item.found) { found.push("m" + item.movie.id); } });
    }
    stage.setMarks({ selected: keyOf(selection), near: near, found: found });
  }

  // ---- the details of the selected cast member or movie

  function personCard(item) {
    var person = item.person;
    var parts = [el("p", "card-name", leadName(person))];
    if (otherName(person)) { parts.push(el("p", "card-line", otherName(person))); }
    parts.push(el("p", "card-count", plural(person.episodes, "episode", "episodes") + " \u00b7 " + plural(item.hits.length, "hit", "hits")));
    var list = el("ul", "card-list");
    item.hits.forEach(function (credit) {
      var movie = credit.movie;
      var line = el("li");
      var name = movie.title + ", " + movie.year;
      if (drawn.keys.has("m" + movie.id)) {
        line.appendChild(textButton(name, name + ", show its cast members", function () { select({ kind: "m", id: movie.id }, true); }));
      } else {
        line.appendChild(el("span", "", name));
      }
      line.appendChild(el("span", "rest", " \u00b7 " + amount(movie.revenue) + " \u00b7 " + L.billed(credit.order)));
      list.appendChild(line);
    });
    parts.push(list);
    item.under.forEach(function (credit) { parts.push(el("p", "under", underLine(credit))); });
    return parts;
  }

  function movieCard(movie, cast, hollow) {
    var parts = [
      el("p", "card-name", movie.title + ", " + movie.year),
      el("p", "card-line", amount(movie.revenue) + " worldwide"),
      el("p", "card-count", plural(cast.length, "cast member", "cast members"))
    ];
    var list = el("ul", "card-list");
    cast.forEach(function (entry) {
      var line = el("li");
      var name = leadName(entry.person);
      line.appendChild(textButton(name, name + ", show their movies", function () { select({ kind: "p", id: entry.person.id }, true); }));
      line.appendChild(el("span", "cast-detail card-line", castDetail(entry)));
      list.appendChild(line);
    });
    parts.push(list);
    if (hollow) { parts.push(el("p", "under", underLine({ movie: movie }))); }
    return parts;
  }

  function renderDetails() {
    var body = $("details-body");
    var selection = isDrawn(state.selection) ? state.selection : null;
    var set = drawn.set;
    show($("close-details"), selection !== null);
    $("go-to").value = selection && selection.kind === "p" ? String(selection.id) : "";
    if (!selection) {
      fill(body, []);            // the hint under the drawing says how to select; nothing to say twice
      return;
    }
    if (selection.kind === "p") {
      fill(body, personCard(set.people.filter(function (item) { return item.person.id === selection.id; })[0]));
      return;
    }
    var item = set.movieById.get(selection.id);
    if (item) {
      fill(body, movieCard(item.movie, item.cast, false));
      return;
    }
    var hollow = set.hollow.filter(function (entry) { return entry.movie.id === selection.id; });
    fill(body, movieCard(hollow[0].movie, hollow.map(function (entry) { return { person: entry.person, order: entry.order }; }), true));
  }

  /* Selects a body, or nothing. fromOutside: chosen from the details, the picker, the search or the
   * address, so the drawing brings it to the middle; a tap on the body itself never moves the view. */
  function select(next, fromOutside) {
    state.selection = next && isDrawn(next) ? { kind: next.kind, id: next.id } : null;
    state.listPerson = null;
    renderDetails();
    applyMarks();
    if (state.selection && fromOutside && stage && !stageLost) { stage.focusOn(keyOf(state.selection)); }
    writeUrl(addressHash());
  }

  /* What the address should end with: the cast member a lists link last led to, else the selection,
   * else a section's name left as it is. A selection that is gone leaves nothing behind. */
  function addressHash() {
    if (state.listPerson !== null) { return "#p" + state.listPerson; }
    if (state.selection) { return "#" + keyOf(state.selection); }
    var here = window.location.hash;
    return /^#[pm]\d+$/.test(here) ? "" : here;
  }

  // ---- the view: buttons, keys, the drag switch

  var viewButtons = [
    ["zoom-in", "canZoomIn", function () { stage.zoomBy(ZOOM_STEP); }],
    ["zoom-out", "canZoomOut", function () { stage.zoomBy(1 / ZOOM_STEP); }],
    ["reset-view", null, function () { stage.reset(); }],
    ["turn-left", null, function () { stage.turn(-TURN_STEP); }],
    ["turn-right", null, function () { stage.turn(TURN_STEP); }],
    ["tilt-up", "canTiltUp", function () { stage.tilt(TILT_STEP); }],
    ["tilt-down", "canTiltDown", function () { stage.tilt(-TILT_STEP); }]
  ];

  function act(id) {
    var entry = viewButtons.filter(function (candidate) { return candidate[0] === id; })[0];
    if (!stage || stageLost || $(id).getAttribute("aria-disabled") === "true") { return; }
    entry[2]();
  }

  /* A button at its limit stays where it is and says it is unavailable; it is never removed. */
  function onView(can) {
    viewButtons.forEach(function (entry) {
      if (entry[1] === null) { return; }
      var value = can[entry[1]] ? "false" : "true";
      if ($(entry[0]).getAttribute("aria-disabled") !== value) { $(entry[0]).setAttribute("aria-disabled", value); }
    });
  }

  function renderDrag() {
    var touch = coarse.matches;
    $("stage").classList.toggle("dragging", state.drag);
    $("drag-switch").setAttribute("aria-pressed", state.drag ? "true" : "false");
    $("titles-switch").setAttribute("aria-pressed", state.titles ? "true" : "false");
    // One switch. On a touch screen it decides whether a drag turns the drawing or scrolls the page;
    // with a mouse a drag always turns it, and the switch decides whether the wheel zooms it or scrolls the page.
    $("drag-switch").textContent = touch ? "Drag to turn the view" : "Scroll to zoom";
    renderHint();
    if (stage) {
      stage.setDrag(state.drag);
      stage.setTitlesFirst(state.titles);
    }
  }

  /* The row under the stage. With a drawing on it: how to turn and zoom it, and how to select. With the
   * drawing stopped, or nothing to draw: that, said once and here, and the controls that would move a
   * drawing are off. */
  function renderHint() {
    var touch = coarse.matches;
    var how;
    if (stageLost) {
      how = rebuilds < MAX_REBUILDS ? "The drawing stopped. Select Try again to draw it again. If it stops again, reload the page." :
        "The drawing stopped. Reload the page to draw it again. The lists below still work.";
    } else if (idle !== "") {
      how = idle;
    } else if (touch) {
      how = (state.drag ? "Drag to turn the view. Pinch to zoom." : "Dragging scrolls the page. Use Zoom in and Zoom out to zoom the drawing.") +
        " Select a cast member or movie for details.";
    } else {
      how = "Drag to turn the view. " + (state.drag ? "Scroll to zoom." : "Hold Control or Command and scroll to zoom.") +
        " Select a cast member or movie for details.";
    }
    var off = stageLost || idle !== "";
    if ($("stage-hint").textContent !== how) { $("stage-hint").textContent = how; }
    $("stage-hint").classList.toggle("state", off);
    VIEW_CONTROLS.forEach(function (id) { $(id).disabled = off; });
  }

  function setDrag(on) {
    state.drag = on;
    renderDrag();
  }

  // ---- starting the stage, and what happens when it cannot run

  function drawingFailed() {
    if (drawingOff) { return; }
    drawingOff = true;
    window.clearTimeout(slowTimer);
    if (stage) { stage.dispose(); stage = null; }
    $("app").classList.add("no-drawing");
    show($("draw-fallback"), true);
    var selection = state.selection;
    state.selection = null;
    if (selection && selection.kind === "p") { goToPerson(selection.id); }
  }

  function startStage(savedView) {
    try {
      stage = createStage({
        view: $("stage-view"), overlay: $("stage-labels"), logic: L,
        onPick: function (picked) { select(picked, false); },
        onView: onView,
        onResize: resized,
        onLost: function () {
          stageLost = true;
          window.clearTimeout(steadyTimer);
          stageNote("", { again: rebuilds < MAX_REBUILDS });
          renderDrag();
        },
        onRestored: rebuild
      });
    } catch (error) {
      stage = null;
      drawingFailed();       // no hardware WebGL here: the lists are the page
      return;
    }
    stageLost = false;
    renderDrag();
    renderDrawing(false);
    if (savedView && stage) { stage.setView(savedView); }
    if (state.selection && !savedView) { stage.focusOn(keyOf(state.selection)); }
  }

  /* The stage changed size (a rotated phone, a resized window): everything is laid out again for the
   * new size, and the reader keeps their turn, tilt and how far they had zoomed. */
  function resized() {
    var before = stage.getView();
    renderDrawing(false);
    if (!stage || stageLost || !drawn.layout) { return; }
    var middle = { x: 0, y: 0, z: 0 };
    var key = keyOf(state.selection);
    drawn.layout.bodies.forEach(function (body) { if (body.key === key) { middle = body; } });
    stage.setView({ azimuth: before.azimuth, polar: before.polar, zoom: before.zoom / before.fit * drawn.layout.fit, target: middle });
  }

  /* After the browser dropped the drawing: start it again, a few times in a row at most. One that then
   * stays up is counted as recovered, so a phone that drops the drawing now and then keeps getting it back. */
  function rebuild() {
    if (!stage || !stageLost || rebuilds >= MAX_REBUILDS) { return; }
    rebuilds += 1;
    var saved = stage.getView();
    stage.dispose();
    stage = null;
    startStage(saved);
    window.clearTimeout(steadyTimer);
    steadyTimer = window.setTimeout(function () {
      if (stage && !stageLost) { rebuilds = 0; }
    }, STEADY_MS);
  }

  // The hook stage.js calls when it has loaded. inspect() is for the tests and the capture script.
  window.GilmoreCastPage = {
    attach: function (create) {
      if (createStage || drawingOff) { return; }
      createStage = create;
      startStage(null);
    },
    inspect: function () { return stage && !stageLost ? stage.inspect() : null; }
  };

  // ================================================================== the address

  // replaceState only, so the back button always leaves the page. The view (turn, tilt, zoom) is never written here.
  function writeUrl(hash) {
    var params = [];
    if (state.setting !== defaultSetting) { params.push("bar=" + state.setting); }
    if (state.episodes !== DEFAULT_EPISODES) { params.push("eps=" + state.episodes); }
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
    var episodes = Number(params.get("eps"));
    if (L.EPISODE_STEPS.indexOf(episodes) !== -1) { state.episodes = episodes; }
    state.guests = params.get("guests") === "1";
    barSelect.value = String(state.setting);
    episodeSelect.value = String(state.episodes);
  }

  function render(keepView) {
    renderLists();
    renderDrawing(keepView);
    writeUrl(addressHash());
  }

  /* For a change only the lists show (guests in or out, a longer list). */
  function refreshLists() {
    renderLists();
    writeUrl(addressHash());
  }

  // ---- moving to a person's row in the lists

  function goToPerson(id) {
    var person = model.byId.get(id);
    if (!person) { return; }
    var hasHits = L.tally(person, state.setting * 1e6).hits.length > 0;
    if (!person.regular && !hasHits) { return; }   // a guest with no hits at this setting has no row
    var searched = state.query.trim() !== "";
    state.query = "";
    $("find").value = "";
    if (hasHits) { state.open.add(id); }
    if (searched) { render(false); } else { refreshLists(); }   // clearing a search changes the drawing too
    if (!rowsById.has(id)) {
      state.allGuests = true;     // a guest below the first rows
      refreshLists();
    }
    var target = rowsById.get(id);   // always there: every regular has a row or a place in the no-hits group
    state.listPerson = id;
    writeUrl(addressHash());
    var focusable = target.tagName === "DETAILS" ? target.firstElementChild : target;
    target.scrollIntoView({ block: "center" });
    focusable.focus({ preventScroll: true });
    target.classList.add("flash");
    window.setTimeout(function () { target.classList.remove("flash"); }, FLASH_MS);
  }

  /* #p<id> and #m<id> name a cast member or a movie by number. One that is in the drawing is selected
   * there; a cast member who is not goes to their row in the lists. Anything else is ignored. */
  function followHash() {
    var hash = window.location.hash;
    var person = /^#p(\d{1,12})$/.exec(hash);
    var movie = /^#m(\d{1,12})$/.exec(hash);
    if (person || movie) {
      var wanted = { kind: person ? "p" : "m", id: Number((person || movie)[1]) };
      if (!drawingOff && isDrawn(wanted)) {
        select(wanted, true);
      } else if (person) {
        goToPerson(wanted.id);
      }
      return;
    }
    var at = SECTION_IDS.indexOf(hash.slice(1));
    if (at !== -1) { $(SECTION_IDS[at]).scrollIntoView(); }
  }

  // ================================================================== wiring

  function useSetting(value, focusOn) {
    if (value === null) { return; }
    state.setting = value;
    state.batches = 1;
    barSelect.value = String(value);
    render(false);
    $(focusOn).focus();
  }

  function useEpisodes(value) {
    if (value === null) { return; }
    state.episodes = value;
    state.batches = 1;
    episodeSelect.value = String(value);
    render(false);
  }

  barSelect.addEventListener("change", function () {
    var value = Number(barSelect.value);
    if (settings.indexOf(value) === -1) { return; }
    state.setting = value;
    state.batches = 1;
    render(false);
  });
  episodeSelect.addEventListener("change", function () {
    var value = Number(episodeSelect.value);
    if (L.EPISODE_STEPS.indexOf(value) !== -1) { useEpisodes(value); }
  });
  ["zero-lower", "shared-lower", "guests-lower"].forEach(function (id) {
    $(id).addEventListener("click", function () { useSetting(lowerSetting(), "status"); });
  });
  $("note-dollars").addEventListener("click", function () {
    var value = Number($("note-dollars").dataset.value);
    useSetting(settings.indexOf(value) !== -1 ? value : null, "draw-status");
  });
  $("note-episodes").addEventListener("click", function () {
    var value = Number($("note-episodes").dataset.value);
    if (L.EPISODE_STEPS.indexOf(value) === -1) { return; }
    useEpisodes(value);
    $("draw-status").focus();
  });
  $("note-again").addEventListener("click", rebuild);
  $("include-guests").addEventListener("click", function () {
    state.guests = !state.guests;
    refreshLists();
  });
  $("shared-more").addEventListener("click", function () {
    state.allMovies = !state.allMovies;
    refreshLists();
  });
  $("guests-more").addEventListener("click", function () {
    state.allGuests = !state.allGuests;
    refreshLists();
  });
  $("find").addEventListener("input", function () {
    state.query = $("find").value;
    state.batches = 1;
    render(false);
    // A search that finds exactly one cast member or movie selects it.
    var found = [];
    drawn.set.people.forEach(function (item) { if (item.found) { found.push({ kind: "p", id: item.person.id }); } });
    drawn.set.movies.forEach(function (item) { if (item.found) { found.push({ kind: "m", id: item.movie.id }); } });
    if (found.length === 1) { select(found[0], true); }
  });
  $("unknown").addEventListener("toggle", buildUnknown);
  window.addEventListener("hashchange", followHash);

  $("shared-only").addEventListener("click", function () {
    state.sharedOnly = !state.sharedOnly;
    state.batches = 1;
    renderDrawing(false);
    writeUrl(addressHash());     // a selection the switch removed leaves the address too
  });
  $("draw-more").addEventListener("click", function () {
    state.batches = Math.max(state.batches + 1, moreBatches);
    renderDrawing(true);         // what is already drawn stays where it is, and so does the view
  });
  $("titles-switch").addEventListener("click", function () {
    state.titles = !state.titles;
    renderDrag();
  });
  $("go-to").addEventListener("change", function () {
    var id = Number($("go-to").value);
    select($("go-to").value !== "" && Number.isSafeInteger(id) ? { kind: "p", id: id } : null, true);
  });
  $("close-details").addEventListener("click", function () { select(null, false); });
  $("drag-switch").addEventListener("click", function () { setDrag(!state.drag); });
  viewButtons.forEach(function (entry) {
    $(entry[0]).addEventListener("click", function () { act(entry[0]); });
  });
  // With the stage focused: arrows turn and tilt, plus and minus zoom, zero starts over, Escape closes the details.
  $("stage").addEventListener("keydown", function (event) {
    if (event.target !== $("stage") || event.altKey || event.ctrlKey || event.metaKey) { return; }
    var keys = { ArrowLeft: "turn-left", ArrowRight: "turn-right", ArrowUp: "tilt-up", ArrowDown: "tilt-down",
      "+": "zoom-in", "=": "zoom-in", "-": "zoom-out", "_": "zoom-out", "0": "reset-view" };
    if (event.key === "Escape") {
      if (state.selection) { select(null, false); } else if (state.drag) { setDrag(false); }
    } else if (Object.prototype.hasOwnProperty.call(keys, event.key)) {
      act(keys[event.key]);
    } else {
      return;
    }
    event.preventDefault();
  });
  // Older browsers have addListener here and no addEventListener; without either the hint simply does not follow a change of pointer.
  if (coarse.addEventListener) { coarse.addEventListener("change", renderDrag); } else if (coarse.addListener) { coarse.addListener(renderDrag); }
  // The drawing's files did not arrive, are not the files that were published, will not run, or this
  // browser runs no modules: the text block and the lists.
  $("stage-script").addEventListener("error", drawingFailed);
  window.addEventListener("error", function (event) {
    if (!stage && typeof event.filename === "string" && /\/(stage\.js|vendor\/three\/[A-Za-z.]+\.js)$/.test(event.filename)) { drawingFailed(); }
  });
  if (!("noModule" in HTMLScriptElement.prototype)) { drawingFailed(); }

  var pulled = L.longDate(model.fetched);
  Array.prototype.forEach.call(document.querySelectorAll(".pull-date"), function (node) { node.textContent = pulled; });
  $("unknown-summary").textContent = "Box office unknown for " + plural(model.unknown.length, "movie", "movies");
  show($("source-lines"), true);
  show($("fetched-line"), true);

  readUrl();
  show($("app"), true);
  renderDrag();
  renderLists();
  renderDrawing(false);
  followHash();                  // a cast member or movie named in the address, before the address is tidied
  writeUrl(addressHash());
})();
