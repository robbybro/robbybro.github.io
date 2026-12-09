#!/usr/bin/env python3
"""Tests for model/fetch.py. Offline: no TMDB call, no real key.

    python3 -m unittest discover -s artifacts/gilmore-cast/tests -v      (from the repo root)
"""
import collections
import contextlib
import importlib.util
import io
import json
import os
import re
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ARTIFACT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location("fetch", os.path.join(ARTIFACT, "model", "fetch.py"))
fetch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch)

FAKE_KEY = "k" * 32


def read(name):
    with open(os.path.join(ARTIFACT, name), encoding="utf-8") as handle:
        return handle.read()


class Strings(unittest.TestCase):
    def test_controls_and_direction_marks_are_removed(self):
        self.assertEqual(fetch.clean("Ki‮rk​ \x07Gleason﻿", 120), "Kirk Gleason")

    def test_whitespace_collapses_and_newlines_become_one_space(self):
        self.assertEqual(fetch.clean("  Lane\t\n Kim  ", 120), "Lane Kim")

    def test_nfc(self):
        self.assertEqual(fetch.clean("Zoë", 120), "Zoë")

    def test_over_length_is_cut_with_an_ellipsis_not_dropped(self):
        cut = fetch.clean("x" * 500, 120)
        self.assertEqual(len(cut), 120)
        self.assertTrue(cut.endswith("…"))

    def test_non_strings_and_empty_strings_are_none(self):
        for value in (None, 7, ["a"], "", " ​ "):
            self.assertIsNone(fetch.clean(value, 120))

    def test_markup_survives_as_text_and_is_escaped_on_write(self):
        name = fetch.clean("<img src=x onerror=alert(1)>", 120)
        written = fetch.to_js({"source": "s", "fetched": "2026-12-08", "tv_ids": [1],
                               "people": [{"id": 1, "name": name, "episodes": 1, "characters": ["A & B </script>"]}],
                               "movies": []})
        for forbidden in ("<", ">", "&", " ", "</script"):
            self.assertNotIn(forbidden, written)
        self.assertTrue(written.isascii())
        body = written[len("window.GILMORE_CAST = "):].rstrip().rstrip(";")
        self.assertEqual(json.loads(body)["people"][0]["characters"], ["A & B </script>"])


class Numbers(unittest.TestCase):
    def test_bool_is_not_an_int(self):
        self.assertFalse(fetch.is_int(True, 0, 10))
        self.assertTrue(fetch.is_int(0, 0, 10))
        self.assertFalse(fetch.is_int(11, 0, 10))
        self.assertFalse(fetch.is_int("3", 0, 10))
        self.assertFalse(fetch.is_int(3.0, 0, 10))


class SelfRule(unittest.TestCase):
    def test_lead_rule_exact_words_and_archive_footage(self):
        for character in ("Self", "himself", "HERSELF", "Rory Gilmore (archive footage)", "Archive Footage"):
            self.assertTrue(fetch.is_self_or_archive(character), character)
        for character in ("", "Kirk Gleason", "Self - Narrator (voice)", "Selfridge", "Nurse (uncredited)", "Dory (voice)"):
            self.assertFalse(fetch.is_self_or_archive(character), character)


def tv(*entries):
    return {"cast": list(entries)}


def member(pid, name, episodes, roles, **extra):
    entry = {"id": pid, "name": name, "total_episode_count": episodes,
             "roles": [{"character": c, "episode_count": n} for c, n in roles]}
    entry.update(extra)
    return entry


class People(unittest.TestCase):
    def test_episodes_sum_across_both_series_and_characters_merge(self):
        drops = collections.Counter()
        people = fetch.build_people([
            tv(member(1, "Lauren Graham", 153, [("Lorelai Gilmore", 153)])),
            tv(member(1, "Lauren Graham", 4, [("Lorelai Gilmore", 4)]), member(2, "Sean Gunn", 3, [("Mick", 1), ("Kirk", 2)])),
        ], drops)
        self.assertEqual(people[1]["episodes"], 157)
        self.assertEqual(dict(people[1]["roles"]), {"Lorelai Gilmore": 157})
        self.assertEqual(dict(people[2]["roles"]), {"Mick": 1, "Kirk": 2})

    def test_adult_flag_in_either_series_leaves_the_person_out_of_both(self):
        drops = collections.Counter()
        people = fetch.build_people([
            tv(member(1, "A", 5, [("X", 5)])),
            tv(member(1, "A", 5, [("X", 5)], adult=True), member(2, "B", 1, [("Y", 1)])),
        ], drops)
        self.assertEqual(sorted(people), [2])
        self.assertEqual(drops["cast members left out (adult flag)"], 1)

    def test_bad_fields_are_dropped_and_counted(self):
        drops = collections.Counter()
        people = fetch.build_people([tv(
            member(True, "Bool id", 1, [("X", 1)]),
            member(3, "", 1, [("X", 1)]),
            member(4, "Episodes as text", "12", [("X", 1)]),
            member(5, "Fine", 12, [("X", 12)]),
            "not a dict",
        )], drops)
        self.assertEqual(sorted(people), [5])
        self.assertEqual(drops["cast entries with no usable id"], 2)
        self.assertEqual(drops["cast members left out (bad field)"], 2)


def credit(mid, votes=500, order=0, character="Someone", **extra):
    entry = {"id": mid, "vote_count": votes, "order": order, "character": character, "title": "ignored"}
    entry.update(extra)
    return entry


class Credits(unittest.TestCase):
    def build(self, credits):
        drops = collections.Counter()
        return fetch.build_credits({1: {}}, {1: {"cast": credits, "crew": [credit(99)]}}, drops), drops

    def test_crew_is_never_read(self):
        movies, _ = self.build([credit(10)])
        self.assertEqual(sorted(movies), [10])

    def test_self_and_archive_credits_are_left_out(self):
        movies, drops = self.build([credit(10, character="Self"), credit(11, character="Rory (archive footage)"),
                                    credit(12, character="Dory (voice)"), credit(13, character="Nurse (uncredited)"),
                                    credit(14, character=None)])
        self.assertEqual(sorted(movies), [12, 13, 14])
        self.assertEqual(drops["movie credits left out (as self, or archive footage)"], 2)

    def test_adult_and_bad_fields_are_left_out(self):
        movies, drops = self.build([credit(10, adult=True), credit(11, order=True), credit(12, order=-1),
                                    credit(13, votes="9"), credit("14"), credit(15, order=None)])
        self.assertEqual(sorted(movies), [15])
        self.assertIsNone(movies[15]["cast"][1])
        self.assertEqual(drops["movie credits left out (adult flag)"], 1)
        self.assertEqual(drops["movie credits with a bad field"], 4)

    def test_two_parts_in_one_movie_keep_the_earlier_billing(self):
        for orders, expected in (((33, 7), 7), ((7, 33), 7), ((None, 4), 4), ((4, None), 4), ((None, None), None)):
            movies, _ = self.build([credit(10, order=orders[0]), credit(10, order=orders[1])])
            self.assertEqual(movies[10]["cast"], {1: expected}, orders)

    def test_votes_keep_the_highest_seen(self):
        movies, _ = self.build([credit(10, votes=19), credit(10, votes=20)])
        self.assertEqual(movies[10]["votes"], 20)


def detail(**changes):
    base = {"id": 10, "title": "Sin City", "release_date": "2005-04-01", "revenue": 158733820, "adult": False,
            "imdb_id": "tt0401792", "homepage": "https://example.com", "popularity": 9.9, "overview": "text",
            "vote_count": 9000, "budget": 1}
    base.update(changes)
    return base


class Movies(unittest.TestCase):
    def build(self, **changes):
        drops = collections.Counter()
        return fetch.build_movie(10, detail(**changes), {7: 6, 3: None}, drops, 2036), drops

    def test_only_allowlisted_fields_are_published(self):
        movie, _ = self.build()
        self.assertEqual(movie, {"id": 10, "title": "Sin City", "year": 2005, "revenue": 158733820,
                                 "cast": [[3, None], [7, 6]]})

    def test_revenue_zero_is_unknown_never_zero(self):
        movie, _ = self.build(revenue=0)
        self.assertIsNone(movie["revenue"])

    def test_bad_records_are_dropped_and_counted(self):
        for changes, reason in (
            ({"revenue": True}, "movies with a bad field"),
            ({"revenue": -5}, "movies with a bad field"),
            ({"revenue": 10 ** 11}, "movies with a bad field"),
            ({"revenue": 1.5e8}, "movies with a bad field"),
            ({"title": "​"}, "movies with a bad field"),
            ({"id": 11}, "movies with a bad field"),
            ({"adult": True}, "movies left out (adult flag)"),
            ({"release_date": ""}, "movies with no usable release year"),
            ({"release_date": None}, "movies with no usable release year"),
            ({"release_date": "1700-01-01"}, "movies with no usable release year"),
            ({"release_date": "2099-01-01"}, "movies with no usable release year"),
        ):
            movie, drops = self.build(**changes)
            self.assertIsNone(movie, changes)
            self.assertEqual(dict(drops), {reason: 1}, changes)


class Output(unittest.TestCase):
    def test_regulars_always_listed_guests_only_with_a_movie(self):
        roles = collections.Counter
        people = {
            1: {"id": 1, "name": "Regular, no movies", "episodes": 10, "roles": roles({"A": 10})},
            2: {"id": 2, "name": "Guest in a movie", "episodes": 9, "roles": roles({"Small": 1, "Big": 8, "Also": 1})},
            3: {"id": 3, "name": "Guest, no movies", "episodes": 9, "roles": roles({"C": 9})},
        }
        movies = [{"id": 20, "title": "T", "year": 2000, "revenue": None, "cast": [[2, 0]]},
                  {"id": 5, "title": "S", "year": 1999, "revenue": 5, "cast": [[2, 1]]}]
        out = fetch.build_output(people, movies, "2026-12-08")
        self.assertEqual(list(out), ["source", "fetched", "tv_ids", "people", "movies"])
        self.assertEqual([p["id"] for p in out["people"]], [1, 2])
        self.assertEqual(list(out["people"][1]), ["id", "name", "episodes", "characters"])
        self.assertEqual(out["people"][1]["characters"], ["Big", "Also", "Small"])     # most episodes first
        self.assertEqual([m["id"] for m in out["movies"]], [5, 20])
        self.assertEqual(out["tv_ids"], [4586, 68799])

    def test_written_file_round_trips(self):
        out = {"source": "s", "fetched": "2026-12-08", "tv_ids": [1, 2],
               "people": [{"id": 1, "name": "N", "episodes": 1, "characters": ["C"]}],
               "movies": [{"id": 2, "title": "T", "year": 2000, "revenue": None, "cast": [[1, 0]]}]}
        written = fetch.to_js(out)
        self.assertTrue(written.startswith("window.GILMORE_CAST = {"))
        self.assertTrue(written.endswith("};\n"))
        self.assertEqual(json.loads(written[len("window.GILMORE_CAST = "):-2]), out)
        empty = dict(out, people=[], movies=[])
        self.assertEqual(json.loads(fetch.to_js(empty)[len("window.GILMORE_CAST = "):-2]), empty)


class Key(unittest.TestCase):
    def test_missing_key_exits_2_and_names_only_the_keychain_item(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err), self.assertRaises(SystemExit) as stop:
            fetch.keychain_key("gilmore-cast-test-no-such-item")
        self.assertEqual(stop.exception.code, 2)
        self.assertEqual(err.getvalue().strip(), "key not found in Keychain `gilmore-cast-test-no-such-item`")


class FakeCurl:
    """Stands in for curl: the network is the one thing these tests cannot control."""

    def __init__(self, replies):
        self.replies = list(replies)
        self.commands = []
        self.inputs = []

    def __call__(self, command, input=None, capture_output=False):
        self.commands.append(command)
        self.inputs.append(input)
        status, body, code = self.replies.pop(0)
        return collections.namedtuple("Done", "returncode stdout")(code, body + b"\n" + str(status).encode())


class Calls(unittest.TestCase):
    def run_with(self, replies, path="/movie/10"):
        fake, naps = FakeCurl(replies), []
        real = fetch.subprocess.run
        fetch.subprocess.run = fake
        try:
            result = fetch.call_api(path, FAKE_KEY, sleep=naps.append)
        finally:
            fetch.subprocess.run = real
        return result, fake, naps

    def test_key_goes_to_curl_on_stdin_and_never_on_the_command_line(self):
        result, fake, _ = self.run_with([(200, b'{"id": 10}', 0)])
        self.assertEqual(result, ("ok", {"id": 10}))
        self.assertNotIn(FAKE_KEY, " ".join(fake.commands[0]))
        sent = fake.inputs[0].decode()
        self.assertTrue(sent.startswith('url = "https://api.themoviedb.org/3/movie/10?'), "one url line on stdin")
        self.assertTrue(sent.endswith('=%s"\n' % FAKE_KEY))
        self.assertEqual(sent.count("\n"), 1)
        for flag in ("-K", "--proto", "=https", "--max-redirs", "-m"):
            self.assertIn(flag, fake.commands[0])
        for flag in ("-v", "-i", "--trace", "--trace-ascii", "--stderr"):
            self.assertNotIn(flag, fake.commands[0])

    def test_failures_report_status_and_exit_code_only(self):
        for replies, expected in (
            ([(401, b'{"success": false, "status_code": 7}', 0)], ("fail", (401, 0))),
            ([(200, b"<html>not json</html>", 0)], ("fail", (200, 0))),
            ([(200, b"[1, 2]", 0)], ("fail", (200, 0))),
            ([(200, b'{"success": false}', 0)], ("fail", (200, 0))),
            ([(0, b"", 28)], ("fail", (0, 28))),
            ([(200, b'{"pad": "' + b"x" * fetch.MAX_BYTES + b'"}', 0)], ("fail", (200, 0))),
            ([(404, b'{"success": false, "status_code": 34}', 0)], ("gone", 404)),
        ):
            result, _, _ = self.run_with(replies)
            self.assertEqual(result, expected)
            self.assertNotIn(FAKE_KEY, repr(result))

    def test_rate_limit_backs_off_and_stops_after_eight_retries(self):
        result, fake, naps = self.run_with([(429, b"{}", 0)] * 3 + [(200, b'{"id": 10}', 0)])
        self.assertEqual(result, ("ok", {"id": 10}))
        self.assertEqual(naps, [2, 3, 4])
        result, fake, naps = self.run_with([(429, b"{}", 0)] * 20)
        self.assertEqual(result, ("fail", (429, 0)))
        self.assertEqual(len(fake.commands), 1 + fetch.RETRIES_ON_429)

    def test_real_curl_refuses_plain_http_and_an_unreachable_host_without_leaking(self):
        for base in ("http://127.0.0.1:1/3", "https://127.0.0.1:1/3"):
            kind, value = fetch.call_api("/movie/10", FAKE_KEY, base=base)
            self.assertEqual(kind, "fail")
            self.assertNotEqual(value[1], 0)
            self.assertNotIn(FAKE_KEY, repr(value))


class Cache(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.raw = self.tmp.name
        self.asked = []

    def tearDown(self):
        self.tmp.cleanup()

    def puller(self, answer, **options):
        def call(path, key):
            self.asked.append(path)
            return answer(path)
        def key_source():
            self.asked.append("KEY")
            return FAKE_KEY
        return fetch.Puller(self.raw, key_source=key_source, call=call, **options)

    def quiet(self, action):
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            try:
                action()
                code = None
            except SystemExit as stop:
                code = stop.code
        return code, err.getvalue()

    def test_warm_cache_reads_no_key_and_makes_no_call(self):
        fetch.write_raw(self.raw, "m1.json", {"id": 1})
        puller = self.puller(lambda path: ("ok", {}))
        code, _ = self.quiet(lambda: puller.fill({"m1.json": "/movie/1"}, "movies"))
        self.assertIsNone(code)
        self.assertEqual(self.asked, [])
        self.assertEqual(puller.calls, 0)

    def test_missing_and_unreadable_files_are_looked_up_once(self):
        with open(os.path.join(self.raw, "m2.json"), "w") as handle:
            handle.write('{"id": 2')                        # cut short
        puller = self.puller(lambda path: ("ok", {"id": int(path.rsplit("/", 1)[1])}))
        self.quiet(lambda: puller.fill({"m1.json": "/movie/1", "m2.json": "/movie/2"}, "movies"))
        self.assertEqual(self.asked[0], "KEY")
        self.assertEqual(sorted(self.asked[1:]), ["/movie/1", "/movie/2"])
        self.assertEqual(fetch.read_raw(self.raw, "m2.json"), {"id": 2})
        self.assertEqual(os.stat(os.path.join(self.raw, "m1.json")).st_mode & 0o777, 0o600)

    def test_a_failed_call_stops_the_run_and_writes_nothing_for_it(self):
        puller = self.puller(lambda path: ("fail", (500, 0)) if path == "/movie/2" else ("ok", {"id": 1}))
        code, err = self.quiet(lambda: puller.fill({"m1.json": "/movie/1", "m2.json": "/movie/2"}, "movies"))
        self.assertEqual(code, 1)
        self.assertIn("failed /movie/2: HTTP 500, curl exit 0", err)
        self.assertIn("1 calls failed; data/cast.js not written", err)
        self.assertNotIn(FAKE_KEY, err)
        self.assertNotIn("?", err, "no query string in any message")
        self.assertIsNone(fetch.read_raw(self.raw, "m2.json"))

    def test_twenty_failures_in_a_row_end_the_run_early(self):
        puller = self.puller(lambda path: ("fail", (401, 0)))
        wanted = {"m%d.json" % n: "/movie/%d" % n for n in range(300)}
        code, err = self.quiet(lambda: puller.fill(wanted, "movies"))
        self.assertEqual(code, 1)
        self.assertIn("stopped after 20 consecutive failed calls", err)
        self.assertLessEqual(puller.calls, fetch.ABORT_AFTER_FAILURES + fetch.WORKERS)

    def test_a_404_is_remembered_so_the_next_run_does_not_ask_again(self):
        first = self.puller(lambda path: ("gone", 404))
        self.quiet(lambda: first.fill({"m1.json": "/movie/1"}, "movies"))
        self.assertEqual(first.gone, {"/movie/1"})
        self.asked.clear()
        second = self.puller(lambda path: ("ok", {}))
        self.quiet(lambda: second.fill({"m1.json": "/movie/1"}, "movies"))
        self.assertEqual(self.asked, [])
        third = self.puller(lambda path: ("ok", {"id": 1}), refresh=True)     # --refresh asks again
        self.quiet(lambda: third.fill({"m1.json": "/movie/1"}, "movies"))
        self.assertEqual(self.asked, ["KEY", "/movie/1"])

    def test_refresh_looks_up_cached_files_again(self):
        fetch.write_raw(self.raw, "m1.json", {"id": 1, "old": True})
        puller = self.puller(lambda path: ("ok", {"id": 1}), refresh=True)
        self.quiet(lambda: puller.fill({"m1.json": "/movie/1"}, "movies"))
        self.assertEqual(fetch.read_raw(self.raw, "m1.json"), {"id": 1})


class RawCacheLocation(unittest.TestCase):
    def test_a_path_inside_the_repository_is_refused(self):
        roots = fetch.forbidden_roots()
        self.assertIn(ARTIFACT, roots)
        self.assertGreaterEqual(len(roots), 2, "git toplevel not found")
        for inside in (os.path.join(ARTIFACT, "raw"), os.path.join(roots[-1], "anything", "raw"), roots[-1]):
            err = io.StringIO()
            with contextlib.redirect_stderr(err), self.assertRaises(SystemExit) as stop:
                fetch.require_outside(inside, roots)
            self.assertEqual(stop.exception.code, 2)

    def test_the_real_raw_cache_is_outside_it(self):
        fetch.require_outside(fetch.RAW_DIR, fetch.forbidden_roots())


class PageAgreesWithTheScript(unittest.TestCase):
    """Two numbers are written in more than one file. A change to one must fail here."""

    def test_regular_threshold(self):
        match = re.search(r"var REGULAR_MIN_EPISODES = (\d+);", read("app.js"))
        self.assertEqual(int(match.group(1)), fetch.REGULAR_MIN_EPISODES)
        page = read("index.html")
        self.assertIn("%d or more episodes" % fetch.REGULAR_MIN_EPISODES, page)
        self.assertIn("Fewer than %d episodes" % fetch.REGULAR_MIN_EPISODES, page)

    def test_vote_rule(self):
        self.assertIn("Movies with fewer than %d votes on The Movie Database are left out." % fetch.MIN_VOTES,
                      read("index.html"))

    def test_series(self):
        self.assertEqual(fetch.TV_IDS, (4586, 68799))


if __name__ == "__main__":
    unittest.main()
