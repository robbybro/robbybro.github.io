#!/usr/bin/env python3
"""Pull the Gilmore Girls cast's movie credits from The Movie Database (TMDB) and write data/cast.js.

    python3 model/fetch.py             reuse the raw cache; look up only what is missing
    python3 model/fetch.py --refresh   look everything up again

Run by hand only: no scheduler, no loop. A pull needs the network and the Keychain.
A full pull is about 5,500 calls, and TMDB's terms bar excessive use at its sole discretion.

Rules this script holds (docs/review/2026-12-08-gilmore-cast/security.constraints.md):
  - The key is read from the macOS Keychain item `tmdb-api`, handed to curl on stdin,
    and never printed, logged, or put on a command line.
  - Raw API dumps live outside the repository, in ~/.cache/gilmore-cast/raw/ (0700).
  - The only file written inside the repository is data/cast.js, built field by field
    from an allowlist. Nothing is copied from a TMDB object wholesale.
  - TMDB strings are community-edited and untrusted: normalised, stripped of control
    and direction characters, and length-capped before they are written.
  - Only records the page can show at some setting are published, and nothing is
    written when the result is too small to be a real pull.
"""
import argparse
import collections
import concurrent.futures
import datetime
import json
import os
import re
import subprocess
import sys
import threading
import time
import unicodedata
from urllib.parse import urlencode

HERE = os.path.dirname(os.path.abspath(__file__))
ARTIFACT = os.path.dirname(HERE)
OUT = os.path.join(ARTIFACT, "data", "cast.js")
RAW_DIR = os.path.join(os.path.expanduser("~"), ".cache", "gilmore-cast", "raw")

API = "https://api.themoviedb.org/3"
KEYCHAIN_SERVICE = "tmdb-api"
SOURCE = "The Movie Database"
TV_IDS = (4586, 68799)          # Gilmore Girls; Gilmore Girls: A Year in the Life

REGULAR_MIN_EPISODES = 10       # app.js holds the same number; tests/test_fetch.py checks they agree
MIN_VOTES = 20                  # a movie needs this many votes to be looked up; index.html states it
WORKERS = 4
RETRIES_ON_429 = 8
ABORT_AFTER_FAILURES = 20       # consecutive; a revoked key or an outage must not loop
MAX_BYTES = 5 * 1024 * 1024     # per response

# Floors. A build under any of them means the source changed shape; nothing is written.
MIN_REGULARS = 40
MIN_PEOPLE = 500
MIN_MOVIES = 1000
MAX_BAD_CAST_SHARE = 0.05       # of the series cast records

# The page's rendering rules, mirrored so that only records it can show are published.
# tests/test_fetch.py checks each against index.html and app.js.
SETTINGS_MILLIONS = (25, 50, 100, 200, 500, 1000)   # the options of "A hit earned at least"
UNDER_LINES = 2                 # movies listed just under the setting, per cast member
NAMED_MOVIE_ID = 9779           # the movie the request named; shown under the setting when it is no hit

PULLED = "pulled.json"          # in the raw cache: the date each raw file was pulled

NAME_MAX = 120                  # names and titles
CHARACTER_MAX = 200
ID_MAX = 10 ** 9
EPISODES_MAX = 1000
ORDER_MAX = 5000
REVENUE_MAX = 5_000_000_000
YEAR_MIN = 1880
SELF_WORDS = ("self", "himself", "herself")

# C0 and C1 controls, zero-width and direction controls, byte-order mark.
_UNSAFE = re.compile("[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]")
_SPACE = re.compile(r"\s+")
_DATE = re.compile(r"^(\d{4})-\d{2}-\d{2}$")


# ---------------------------------------------------------------- validation

def clean(text, limit):
    """A TMDB string made safe to publish, or None when nothing is left of it."""
    if not isinstance(text, str):
        return None
    s = unicodedata.normalize("NFC", text)
    s = _SPACE.sub(" ", s)              # tabs and newlines become one space before controls go
    s = _UNSAFE.sub("", s)
    s = _SPACE.sub(" ", s).strip()
    if len(s) > limit:
        s = s[: limit - 1].rstrip() + "\u2026"
    return s or None


def is_int(value, low, high):
    """True for a real int in range. bool is an int in Python and is refused."""
    return type(value) is int and low <= value <= high


def is_self_or_archive(character):
    """Lead data rule: not an acting part when the character is the person, or archive footage."""
    folded = character.casefold()
    return folded in SELF_WORDS or "archive footage" in folded


def is_archive_role(character):
    """A series role made from archive material (for example "(archive sound)") is not a part played."""
    return "archive" in character.casefold()


# ---------------------------------------------------------------- key and network

def keychain_key(service=KEYCHAIN_SERVICE):
    """The API key, or exit 2. Called once, in the main thread, before the first call."""
    found = subprocess.run(
        ["security", "find-generic-password", "-s", service, "-w"],
        capture_output=True, text=True,
    ).stdout.strip()
    if len(found) < 30:
        print("key not found in Keychain `%s`" % service, file=sys.stderr)
        raise SystemExit(2)
    return found


def call_api(path, key, base=API, sleep=time.sleep):
    """One GET of an API path. Returns ("ok", dict), ("gone", status) or ("fail", (status, curl_exit)).

    The key travels only in curl's stdin config. Nothing returned or raised here carries
    the query string: callers report the path, the HTTP status and curl's exit code.
    """
    config = ('url = "%s%s?%s"\n' % (base, path, urlencode({"api_key": key}))).encode()
    command = [
        "curl", "-s", "-m", "40", "--compressed", "--proto", "=https", "--max-redirs", "0",
        "--max-filesize", str(MAX_BYTES), "-w", "\n%{http_code}", "-K", "-",
    ]
    status, code = 0, 0
    for attempt in range(1 + RETRIES_ON_429):
        done = subprocess.run(command, input=config, capture_output=True)
        code = done.returncode
        body, _, tail = done.stdout.rpartition(b"\n")
        status = int(tail) if tail.isdigit() else 0
        if code != 0:
            return ("fail", (status, code))
        parsed = None
        if len(body) <= MAX_BYTES:
            try:
                parsed = json.loads(body.decode("utf-8"))
            except ValueError:          # covers bad UTF-8 and bad JSON
                parsed = None
        limited = status == 429 or (isinstance(parsed, dict) and parsed.get("status_code") == 25)
        if limited:
            sleep(2 + attempt)
            continue
        if status == 404:
            return ("gone", status)
        if status != 200 or not isinstance(parsed, dict) or parsed.get("success") is False:
            return ("fail", (status, code))
        return ("ok", parsed)
    return ("fail", (status, code))


# ---------------------------------------------------------------- raw cache

def forbidden_roots():
    """Directories the raw cache must never be under: the repository and this artifact."""
    roots = [ARTIFACT]
    top = subprocess.run(
        ["git", "-C", HERE, "rev-parse", "--show-toplevel"], capture_output=True, text=True,
    ).stdout.strip()
    if top:
        roots.append(top)
    return roots


def require_outside(path, roots):
    """Exit 2 when the raw cache path sits inside a repository tree (commits there auto-publish)."""
    real = os.path.realpath(path)
    for root in roots:
        root = os.path.realpath(root)
        if real == root or real.startswith(root + os.sep):
            print("refusing to keep raw API dumps inside the repository tree", file=sys.stderr)
            raise SystemExit(2)


def read_raw(raw_dir, name):
    """A cached response, or None when it is absent or unreadable (it is then looked up again)."""
    try:
        with open(os.path.join(raw_dir, name), encoding="utf-8") as handle:
            value = json.load(handle)
    except (OSError, ValueError):
        return None
    return value if isinstance(value, dict) else None


def write_raw(raw_dir, name, value):
    final = os.path.join(raw_dir, name)
    partial = final + ".part"
    with open(os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w", encoding="utf-8") as handle:
        json.dump(value, handle)
    os.replace(partial, final)


class Puller:
    """Fills the raw cache. Holds the key, the call count, and the consecutive-failure stop."""

    def __init__(self, raw_dir, refresh=False, key_source=keychain_key, call=call_api, today=None):
        self.raw_dir = raw_dir
        self.today = today or datetime.date.today().isoformat()     # one date for the whole run: its start
        # {raw file name: the date it was pulled}. The six-month clock reads this, never a file time,
        # so a copied or restored cache cannot look newer than it is.
        self.pulled = dict((read_raw(raw_dir, PULLED) or {}).get("files", {}))
        self.refresh = refresh
        self.key_source = key_source
        self.call = call
        self.key = None
        self.calls = 0
        self.failed = []                # API paths, never query strings
        self.streak = 0
        self.stop = threading.Event()
        self.lock = threading.Lock()
        # API paths TMDB answered 404 for. Kept so a warm run does not ask again; the response is not kept.
        self.gone = set() if refresh else set((read_raw(raw_dir, "gone.json") or {}).get("paths", []))

    def _one(self, name, path):
        if self.stop.is_set():
            return
        kind, value = self.call(path, self.key)
        with self.lock:
            self.calls += 1
            if kind == "ok":
                self.streak = 0
                write_raw(self.raw_dir, name, value)
                self.pulled[name] = self.today
            elif kind == "gone":
                self.streak = 0
                self.gone.add(path)
            else:
                self.streak += 1
                self.failed.append(path)
                print("failed %s: HTTP %s, curl exit %s" % (path, value[0], value[1]), file=sys.stderr)
                if self.streak >= ABORT_AFTER_FAILURES:
                    self.stop.set()

    def fill(self, wanted, label):
        """wanted: {file name: API path}. Looks up whatever the cache lacks."""
        todo = {
            name: path for name, path in wanted.items()
            if path not in self.gone and (self.refresh or read_raw(self.raw_dir, name) is None)
        }
        print("%s: %d cached, %d to look up" % (label, len(wanted) - len(todo), len(todo)), file=sys.stderr)
        if not todo:
            return
        if self.key is None:
            self.key = self.key_source()     # exits 2 before any call when the key is missing
        try:
            with concurrent.futures.ThreadPoolExecutor(WORKERS) as pool:
                list(pool.map(lambda item: self._one(*item), sorted(todo.items())))
        finally:                             # once per pull, and also when it stops part way
            write_raw(self.raw_dir, PULLED, {"files": self.pulled})
            write_raw(self.raw_dir, "gone.json", {"paths": sorted(self.gone)})
        if self.stop.is_set():
            print("stopped after %d consecutive failed calls" % ABORT_AFTER_FAILURES, file=sys.stderr)
        if self.failed:
            # A partial pull never becomes a published file: what was fetched stays cached for the next run.
            print("%d calls failed; data/cast.js not written. Run again to pick up the rest." % len(self.failed),
                  file=sys.stderr)
            raise SystemExit(1)


# ---------------------------------------------------------------- building the published data

def build_people(tv_credits, drops):
    """{person id: {id, name, episodes, roles}} from the aggregate credits of each series."""
    people = {}
    adult, bad = set(), set()
    for credits in tv_credits:
        cast = credits.get("cast")
        for entry in cast if isinstance(cast, list) else []:
            pid = entry.get("id") if isinstance(entry, dict) else None
            if not is_int(pid, 1, ID_MAX):
                drops["cast entries with no usable id"] += 1
                continue
            if entry.get("adult") is True:
                adult.add(pid)
                continue
            name = clean(entry.get("name"), NAME_MAX)
            episodes = entry.get("total_episode_count")
            roles = entry.get("roles")
            if name is None or not is_int(episodes, 1, EPISODES_MAX) or not isinstance(roles, list):
                bad.add(pid)
                continue
            played, archive = [], 0
            for role in roles:
                character = clean(role.get("character"), CHARACTER_MAX) if isinstance(role, dict) else None
                count = role.get("episode_count") if isinstance(role, dict) else None
                if character is None or not is_int(count, 0, EPISODES_MAX):
                    continue
                if is_archive_role(character):
                    archive += 1
                else:
                    played.append((character, count))
            if archive:
                # The role goes with its episodes: what is left is what the kept roles account for.
                drops["series roles left out (archive material)"] += archive
                episodes = min(episodes, sum(count for _, count in played))
                if episodes == 0:
                    continue                # nothing but archive material in this series
            person = people.setdefault(pid, {"id": pid, "name": name, "episodes": 0, "roles": collections.Counter()})
            person["episodes"] += episodes
            for character, count in played:
                person["roles"][character] += count
    for pid in adult | bad:
        people.pop(pid, None)           # refused in one series means left out of both
    drops["cast members left out (adult flag)"] += len(adult)
    drops["cast members left out (bad field)"] += len(bad - adult)
    return people


def build_credits(people, person_credits, drops):
    """{movie id: {"votes": most votes seen, "cast": {person id: billing order or None}}}."""
    movies = {}
    for pid in people:
        cast = (person_credits.get(pid) or {}).get("cast")
        for credit in cast if isinstance(cast, list) else []:
            if not isinstance(credit, dict):
                drops["movie credits with a bad field"] += 1
                continue
            mid, votes, order = credit.get("id"), credit.get("vote_count"), credit.get("order")
            if not is_int(mid, 1, ID_MAX) or not is_int(votes, 0, ID_MAX):
                drops["movie credits with a bad field"] += 1
                continue
            if order is not None and not is_int(order, 0, ORDER_MAX):
                drops["movie credits with a bad field"] += 1
                continue
            if credit.get("adult") is True:
                drops["movie credits left out (adult flag)"] += 1
                continue
            if is_self_or_archive(clean(credit.get("character"), CHARACTER_MAX) or ""):
                drops["movie credits left out (as self, or archive footage)"] += 1
                continue
            movie = movies.setdefault(mid, {"votes": 0, "cast": {}})
            movie["votes"] = max(movie["votes"], votes)
            cast_orders = movie["cast"]
            if cast_orders.get(pid) is None:
                cast_orders[pid] = order
            elif order is not None:
                cast_orders[pid] = min(cast_orders[pid], order)   # two parts in one movie: the earlier billing
    return movies


def build_movie(mid, detail, cast, drops, year_max):
    """One published movie record, or None (counted) when a field fails validation."""
    if not isinstance(detail, dict) or detail.get("id") != mid:
        drops["movies with a bad field"] += 1
        return None
    if detail.get("adult") is True:
        drops["movies left out (adult flag)"] += 1
        return None
    title = clean(detail.get("title"), NAME_MAX)
    released = detail.get("release_date")
    dated = _DATE.match(released) if isinstance(released, str) else None
    year = int(dated.group(1)) if dated else None
    revenue = detail.get("revenue")
    if title is None or not is_int(revenue, 0, REVENUE_MAX):
        drops["movies with a bad field"] += 1
        return None
    if not is_int(year, YEAR_MIN, year_max):
        drops["movies with no usable release year"] += 1
        return None
    return {
        "id": mid,
        "title": title,
        "year": year,
        "revenue": revenue or None,     # TMDB's 0 means unknown, never zero dollars
        "cast": [[pid, cast[pid]] for pid in sorted(cast)],
    }


def build_output(people, movies, fetched):
    """The published object. People: every regular, and each guest in a published movie's cast."""
    seen = {pid for movie in movies for pid, _ in movie["cast"]}
    listed = []
    for pid in sorted(people):
        person = people[pid]
        if person["episodes"] < REGULAR_MIN_EPISODES and pid not in seen:
            continue
        ranked = sorted(person["roles"].items(), key=lambda item: (-item[1], item[0]))
        listed.append({
            "id": pid,
            "name": person["name"],
            "episodes": person["episodes"],
            "characters": [character for character, _ in ranked],
        })
    return {
        "source": SOURCE,
        "fetched": fetched,
        "tv_ids": list(TV_IDS),
        "people": listed,
        "movies": sorted(movies, key=lambda movie: movie["id"]),
    }


def _json(value):
    text = json.dumps(value, ensure_ascii=True, separators=(",", ":"))
    return text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def to_js(output):
    """`window.GILMORE_CAST = <json>;` with one record per line, so a refresh diffs by record."""
    head = {key: output[key] for key in ("source", "fetched", "tv_ids")}
    lines = ["window.GILMORE_CAST = " + _json(head)[:-1] + ',"people":[']
    lines.append(",\n".join(_json(person) for person in output["people"]))
    lines.append('],"movies":[')
    lines.append(",\n".join(_json(movie) for movie in output["movies"]))
    lines.append("]};")
    return "\n".join(lines) + "\n"


def prune_unreachable(people, movies):
    """The movies the page can show at some setting, each with only the cast pairs it can show.

    app.js is the other half of this rule. A movie with unknown box office is in the unknown list.
    A movie at or over the lowest setting is a hit, at that setting, for everyone in it. A smaller
    movie shows only as one of the UNDER_LINES movies just under a setting, in the row of a cast
    member who has a hit at that setting (the named movie also shows beside a regular with none).
    """
    regulars = {pid for pid, person in people.items() if person["episodes"] >= REGULAR_MIN_EPISODES}
    lowest = min(SETTINGS_MILLIONS) * 1_000_000
    credits = collections.defaultdict(list)
    for movie in movies:
        if movie["revenue"] is not None:
            for pid, _ in movie["cast"]:
                credits[pid].append(movie)
    shown = set()                           # (movie id, person id)
    for pid, own in credits.items():
        own.sort(key=lambda movie: (-movie["revenue"], movie["id"]))        # app.js sorts credits the same way
        for millions in SETTINGS_MILLIONS:
            under = [movie for movie in own if movie["revenue"] < millions * 1_000_000]
            has_hits = len(under) < len(own)
            near = under[:UNDER_LINES]
            named = next((movie for movie in under if movie["id"] == NAMED_MOVIE_ID), None)
            if named is not None and named not in near:
                near[-1] = named
            if not has_hits:
                near = [named] if named is not None and pid in regulars else []
            shown.update((movie["id"], pid) for movie in near)
    kept = []
    for movie in movies:
        if movie["revenue"] is None or movie["revenue"] >= lowest:
            kept.append(movie)
            continue
        cast = [pair for pair in movie["cast"] if (movie["id"], pair[0]) in shown]
        if cast:
            kept.append(dict(movie, cast=cast))
    return kept


def shortfalls(output, kept, drops):
    """Why this build must not be published, as a list of plain reasons; empty when it is sound.

    kept: the cast members that passed validation. A renamed TMDB field empties the lists while
    every call succeeds, so success of the pull proves nothing about the result.
    """
    reasons = []
    regulars = sum(1 for person in output["people"] if person["episodes"] >= REGULAR_MIN_EPISODES)
    for count, floor, noun in ((regulars, MIN_REGULARS, "regulars"),
                               (len(output["people"]), MIN_PEOPLE, "cast members"),
                               (len(output["movies"]), MIN_MOVIES, "movies")):
        if count < floor:
            reasons.append("%d %s, fewer than %d" % (count, noun, floor))
    bad = drops["cast members left out (bad field)"] + drops["cast entries with no usable id"]
    seen = kept + drops["cast members left out (adult flag)"] + bad
    if seen and bad > MAX_BAD_CAST_SHARE * seen:
        reasons.append("%d of %d cast records dropped for a bad field, more than %d%%"
                       % (bad, seen, round(MAX_BAD_CAST_SHARE * 100)))
    return reasons


def pull_date(pulled, names):
    """The oldest recorded pull date among the raw files used: the day the six-month clock started.

    Exits 1 when a file has no date on record, because guessing one could make old data look new.
    """
    undated = [name for name in names if not (isinstance(pulled.get(name), str) and _DATE.match(pulled[name]))]
    if undated:
        print("no pull date on record for %d raw files; data/cast.js not written. Run with --refresh."
              % len(undated), file=sys.stderr)
        raise SystemExit(1)
    return min(pulled[name] for name in names)


# ---------------------------------------------------------------- the run

def run(raw_dir, out_path, refresh=False, key_source=keychain_key, call=call_api, today=None):
    """Fill the raw cache, build the published data, check it, write it. Returns the calls made."""
    drops = collections.Counter()
    puller = Puller(raw_dir, refresh=refresh, key_source=key_source, call=call, today=today)
    used = []

    tv_files = {"tv%d.json" % int(tv): "/tv/%d/aggregate_credits" % int(tv) for tv in TV_IDS}
    puller.fill(tv_files, "series credits")
    tv_credits = [read_raw(raw_dir, name) for name in sorted(tv_files)]
    if any(credits is None for credits in tv_credits):
        print("series credits are missing; nothing written", file=sys.stderr)
        raise SystemExit(1)
    used += sorted(tv_files)
    people = build_people(tv_credits, drops)

    person_files = {"p%d.json" % int(pid): "/person/%d/movie_credits" % int(pid) for pid in people}
    puller.fill(person_files, "movie credits per cast member")
    person_credits = {}
    for pid in sorted(people):
        name = "p%d.json" % int(pid)
        credits = read_raw(raw_dir, name)
        if credits is None:
            continue                    # gone from TMDB; counted below
        person_credits[pid] = credits
        used.append(name)

    credited = build_credits(people, person_credits, drops)
    wanted = {mid: movie for mid, movie in credited.items() if movie["votes"] >= MIN_VOTES}
    drops["movies under %d votes, not looked up" % MIN_VOTES] += len(credited) - len(wanted)

    movie_files = {"m%d.json" % int(mid): "/movie/%d" % int(mid) for mid in wanted}
    puller.fill(movie_files, "movie details")

    year_max = datetime.date.today().year + 10
    movies = []
    for mid in sorted(wanted):
        name = "m%d.json" % int(mid)
        detail = read_raw(raw_dir, name)
        if detail is None:
            continue
        used.append(name)
        record = build_movie(mid, detail, wanted[mid]["cast"], drops, year_max)
        if record is not None:
            movies.append(record)
    asked = list(person_files.values()) + list(movie_files.values())
    drops["no longer on TMDB (HTTP 404)"] += sum(1 for path in asked if path in puller.gone)

    shown = prune_unreachable(people, movies)
    drops["movies the page can never show (known box office under the lowest setting)"] += len(movies) - len(shown)
    output = build_output(people, shown, pull_date(puller.pulled, used))

    for reason in sorted(drops):
        if drops[reason]:
            print("left out: %s: %d" % (reason, drops[reason]), file=sys.stderr)
    reasons = shortfalls(output, len(people), drops)
    if reasons:
        print("refusing to write data/cast.js: " + "; ".join(reasons), file=sys.stderr)
        raise SystemExit(1)

    with open(out_path, "w", encoding="ascii") as handle:
        handle.write(to_js(output))
    print("wrote data/cast.js: %d cast members, %d movies, fetched %s, API calls made: %d"
          % (len(output["people"]), len(output["movies"]), output["fetched"], puller.calls))
    return puller.calls


def main():
    parser = argparse.ArgumentParser(description="Pull TMDB data and write data/cast.js.")
    parser.add_argument("--refresh", action="store_true", help="look everything up again")
    options = parser.parse_args()

    require_outside(RAW_DIR, forbidden_roots())
    os.makedirs(RAW_DIR, mode=0o700, exist_ok=True)
    os.chmod(RAW_DIR, 0o700)
    run(RAW_DIR, OUT, refresh=options.refresh)


if __name__ == "__main__":
    main()
