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
import shutil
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
        self.assertEqual(fetch.clean("Ki\u202erk\u200b \x07Gleason\ufeff", 120), "Kirk Gleason")

    def test_whitespace_collapses_and_newlines_become_one_space(self):
        self.assertEqual(fetch.clean("  Lane\t\n Kim \u00a0", 120), "Lane Kim")

    def test_nfc(self):
        self.assertEqual(fetch.clean("Zoe\u0308", 120), "Zo\u00eb")

    def test_over_length_is_cut_with_an_ellipsis_not_dropped(self):
        cut = fetch.clean("x" * 500, 120)
        self.assertEqual(len(cut), 120)
        self.assertTrue(cut.endswith("\u2026"))

    def test_non_strings_and_empty_strings_are_none(self):
        for value in (None, 7, ["a"], "", " \u200b "):
            self.assertIsNone(fetch.clean(value, 120))

    def test_markup_survives_as_text_and_is_escaped_on_write(self):
        name = fetch.clean("<img src=x onerror=alert(1)>", 120)
        written = fetch.to_js({"source": "s", "fetched": "2026-12-08", "tv_ids": [1],
                               "people": [{"id": 1, "name": name, "episodes": 1, "characters": ["A & B\u2028</script>"]}],
                               "movies": []})
        for forbidden in ("<", ">", "&", "\u2028", "</script"):
            self.assertNotIn(forbidden, written)
        self.assertTrue(written.isascii())
        body = written[len("window.GILMORE_CAST = "):].rstrip().rstrip(";")
        self.assertEqual(json.loads(body)["people"][0]["characters"], ["A & B\u2028</script>"])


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
            ({"title": "\u200b"}, "movies with a bad field"),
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


class ArchiveRoles(unittest.TestCase):
    def test_a_series_role_made_from_archive_material_goes_with_its_episodes(self):
        drops = collections.Counter()
        people = fetch.build_people([
            tv(member(1, "Edward Herrmann", 153, [("Richard Gilmore", 153)])),
            tv(member(1, "Edward Herrmann", 1, [("Richard Gilmore (archive sound) (uncredited)", 1)]),
               member(2, "Two Parts", 5, [("Voice (ARCHIVE recording)", 2), ("Clerk (uncredited)", 3)])),
        ], drops)
        self.assertEqual(people[1]["episodes"], 153)
        self.assertEqual(dict(people[1]["roles"]), {"Richard Gilmore": 153})
        self.assertEqual(people[2]["episodes"], 3)
        self.assertEqual(dict(people[2]["roles"]), {"Clerk (uncredited)": 3})      # every other string stays as given
        self.assertEqual(drops["series roles left out (archive material)"], 2)

    def test_someone_seen_only_in_archive_material_is_not_a_cast_member_and_not_a_bad_record(self):
        drops = collections.Counter()
        people = fetch.build_people([tv(member(3, "Only Archive", 2, [("Self (archive footage)", 2)]),
                                        member(4, "Fine", 1, [("X", 1)]))], drops)
        self.assertEqual(sorted(people), [4])
        self.assertEqual(drops["cast members left out (bad field)"], 0)


def film(mid, millions, *cast):
    revenue = None if millions is None else millions * 1_000_000
    return {"id": mid, "title": "T%d" % mid, "year": 2000, "revenue": revenue, "cast": [[pid, 0] for pid in cast]}


class Reachable(unittest.TestCase):
    """Only what the page can show at some setting is published (logic.js holds the other half of the rule)."""

    PEOPLE = {1: {"episodes": 20}, 2: {"episodes": 1}, 3: {"episodes": 1}, 4: {"episodes": 20}}
    # 1 a regular with a hit; 2 a guest with a hit; 3 a guest with none; 4 a regular with none.

    def kept(self, movies):
        return {m["id"]: [pid for pid, _ in m["cast"]] for m in fetch.prune_unreachable(self.PEOPLE, movies)}

    def test_hits_and_unknown_box_office_stay_with_their_whole_cast(self):
        self.assertEqual(self.kept([film(100, 300, 1, 2, 3), film(104, None, 3), film(105, 25, 3)]),
                         {100: [1, 2, 3], 104: [3], 105: [3]})

    def test_a_small_movie_stays_only_as_one_of_the_two_just_under_a_setting_for_someone_with_a_hit(self):
        kept = self.kept([film(100, 300, 2), film(101, 20, 2, 3), film(102, 10, 2), film(103, 5, 2), film(106, 8, 3)])
        self.assertEqual(kept, {100: [2], 101: [2], 102: [2]})      # 103 is third under; guest 3 has no row at all

    def test_a_regular_with_no_hits_keeps_only_the_named_movie(self):
        named = fetch.NAMED_MOVIE_ID
        self.assertEqual(self.kept([film(105, 15, 4), film(named, 12, 4), film(107, 9, 3), film(named + 1, 12, 3)]),
                         {named: [4]})

    def test_the_named_movie_takes_the_second_line_under_a_setting(self):
        named = fetch.NAMED_MOVIE_ID
        kept = self.kept([film(100, 300, 1), film(101, 20, 1), film(102, 10, 1), film(named, 5, 1)])
        self.assertEqual(kept, {100: [1], 101: [1], named: [1]})

    def test_a_guest_left_with_no_movie_is_not_listed(self):
        roles = collections.Counter
        people = {pid: {"id": pid, "name": "N%d" % pid, "episodes": p["episodes"], "roles": roles({"C": 1})}
                  for pid, p in self.PEOPLE.items()}
        movies = fetch.prune_unreachable(people, [film(100, 300, 1, 2), film(106, 8, 3)])
        self.assertEqual([p["id"] for p in fetch.build_output(people, movies, "2026-12-08")["people"]], [1, 2, 4])


class Floors(unittest.TestCase):
    """A build this small means the source changed shape. Each floor refuses on its own."""

    def reasons(self, regulars=40, guests=460, movies=1000, kept=500, bad=0, no_id=0, adult=0):
        output = {"people": [{"episodes": 10}] * regulars + [{"episodes": 9}] * guests, "movies": [{}] * movies}
        drops = collections.Counter({"cast members left out (bad field)": bad, "cast entries with no usable id": no_id,
                                     "cast members left out (adult flag)": adult})
        return fetch.shortfalls(output, kept, drops)

    def test_a_sound_build_has_nothing_against_it(self):
        self.assertEqual(self.reasons(), [])

    def test_fewer_than_40_regulars(self):
        self.assertEqual(self.reasons(regulars=39, guests=461), ["39 regulars, fewer than 40"])

    def test_fewer_than_500_cast_members(self):
        self.assertEqual(self.reasons(guests=459), ["499 cast members, fewer than 500"])

    def test_fewer_than_1000_movies(self):
        self.assertEqual(self.reasons(movies=999), ["999 movies, fewer than 1000"])

    def test_more_than_5_percent_of_cast_records_dropped_for_a_bad_field(self):
        self.assertEqual(self.reasons(kept=570, bad=30), [])                    # exactly 5% is allowed
        self.assertEqual(self.reasons(kept=569, bad=31), ["31 of 600 cast records dropped for a bad field, more than 5%"])
        self.assertEqual(self.reasons(kept=560, bad=20, no_id=20), ["40 of 600 cast records dropped for a bad field, more than 5%"])
        self.assertEqual(self.reasons(kept=560, adult=40), [])                  # the adult rule is not a bad field

    def test_every_reason_is_named_at_once(self):
        self.assertEqual(len(self.reasons(regulars=0, guests=0, movies=0, kept=0, bad=930)), 4)


def no_key():
    raise AssertionError("the key was read")


def no_call(path, key):
    raise AssertionError("a call was made: " + path)


class WholeRun(unittest.TestCase):
    """run(): the raw cache in, data/cast.js out. A made-up cache big enough to clear the floors.

    Every cast member is in two movies. The first ten are also in three small ones each (3, 2 and
    1 million dollars): the page shows two of those under a setting for someone with a hit, never
    the third, and none for cast members 4 and 8, whose two other movies have unknown box office.
    """

    PEOPLE, REGULARS, MOVIES, SMALL, SEEDED = 600, 60, 1200, 30, "2026-01-02"
    SMALL_SHOWN = 16            # two each for the eight of the first ten who have a hit

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.raw = os.path.join(self.tmp.name, "raw")
        self.out = os.path.join(self.tmp.name, "cast.js")
        os.mkdir(self.raw)

    def tearDown(self):
        self.tmp.cleanup()

    def cache(self, episodes_field="total_episode_count", regulars=None):
        regulars = self.REGULARS if regulars is None else regulars
        names = []
        def put(name, value):
            fetch.write_raw(self.raw, name, value)
            names.append(name)
        cast = [{"id": pid, "name": "Actor %d" % pid, episodes_field: 20 if pid <= regulars else 2,
                 "roles": [{"character": "Character %d" % pid, "episode_count": 20 if pid <= regulars else 2}]}
                for pid in range(1, self.PEOPLE + 1)]
        put("tv4586.json", {"cast": cast})
        put("tv68799.json", {"cast": []})
        small = {}                              # movie id -> revenue
        for pid in range(1, self.PEOPLE + 1):
            mine = [pid, pid + self.PEOPLE]
            if pid <= self.SMALL // 3:
                extra = [self.MOVIES + 3 * (pid - 1) + n for n in (1, 2, 3)]
                small.update(zip(extra, (3_000_000, 2_000_000, 1_000_000)))
                mine += extra
            put("p%d.json" % pid, {"cast": [{"id": mid, "vote_count": 50, "order": 3, "character": "Part"} for mid in mine]})
        for mid in range(1, self.MOVIES + self.SMALL + 1):
            revenue = small.get(mid, 0 if mid % 4 == 0 else 30_000_000 + mid * 100_000)
            put("m%d.json" % mid, {"id": mid, "title": "Movie %d" % mid, "release_date": "2001-05-05", "revenue": revenue})
        fetch.write_raw(self.raw, fetch.PULLED, {"files": {name: self.SEEDED for name in names}})

    def run_it(self, raw=None, **options):
        out, err = io.StringIO(), io.StringIO()
        options.setdefault("key_source", no_key)
        options.setdefault("call", no_call)
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                calls, code = fetch.run(raw or self.raw, self.out, **options), 0
            except SystemExit as stop:
                calls, code = None, stop.code
        return code, calls, out.getvalue() + err.getvalue()

    def written(self):
        with open(self.out, encoding="ascii") as handle:
            return json.loads(handle.read()[len("window.GILMORE_CAST = "):-2])

    def test_a_warm_cache_needs_no_key_and_no_call_and_writes_the_file(self):
        self.cache()
        code, calls, said = self.run_it()
        self.assertEqual((code, calls), (0, 0), said)
        data = self.written()
        self.assertEqual((len(data["people"]), len(data["movies"]), data["fetched"]),
                         (600, self.MOVIES + self.SMALL_SHOWN, self.SEEDED))
        self.assertEqual(sum(1 for p in data["people"] if p["episodes"] >= fetch.REGULAR_MIN_EPISODES), 60)
        self.assertEqual(sum(1 for m in data["movies"] if m["revenue"] is None), 300)
        # Only what the page can show is published: the third small movie never, and none for 4 and 8.
        small = sorted(m["id"] for m in data["movies"] if m["id"] > self.MOVIES)
        self.assertEqual(small, [self.MOVIES + 3 * (pid - 1) + n for pid in (1, 2, 3, 5, 6, 7, 9, 10) for n in (1, 2)])
        self.assertIn("left out: movies the page can never show (known box office under the lowest setting): 14", said)
        first = self.written()
        self.run_it()
        self.assertEqual(self.written(), first, "a second run writes the same file")

    def test_a_copied_cache_does_not_look_newer(self):
        self.cache()
        copy = os.path.join(self.tmp.name, "copy")
        shutil.copytree(self.raw, copy)                         # new file times, as a restore or cp -r gives
        future = 4102444800                                     # 2100-01-01
        for name in os.listdir(copy):
            os.utime(os.path.join(copy, name), (future, future))
        code, _, said = self.run_it(raw=copy)
        self.assertEqual(code, 0, said)
        self.assertEqual(self.written()["fetched"], self.SEEDED)

    def test_a_raw_file_with_no_recorded_date_stops_the_run(self):
        self.cache()
        dates = fetch.read_raw(self.raw, fetch.PULLED)["files"]
        del dates["m7.json"]
        dates["p9.json"] = "yesterday"
        fetch.write_raw(self.raw, fetch.PULLED, {"files": dates})
        code, _, said = self.run_it()
        self.assertEqual(code, 1)
        self.assertIn("no pull date on record for 2 raw files; data/cast.js not written. Run with --refresh.", said)
        self.assertFalse(os.path.exists(self.out))

    def test_a_file_pulled_today_is_dated_today_and_the_oldest_date_still_wins(self):
        self.cache()
        os.remove(os.path.join(self.raw, "m7.json"))
        answer = lambda path, key: ("ok", {"id": 7, "title": "Movie 7", "release_date": "2001-05-05", "revenue": 31_000_000})
        code, calls, said = self.run_it(key_source=lambda: FAKE_KEY, call=answer, today="2026-03-04")
        self.assertEqual((code, calls), (0, 1), said)
        dates = fetch.read_raw(self.raw, fetch.PULLED)["files"]
        self.assertEqual(dates["m7.json"], "2026-03-04")
        self.assertEqual(dates["m8.json"], self.SEEDED)
        self.assertEqual(self.written()["fetched"], self.SEEDED)

    def test_refresh_moves_the_date_only_when_everything_was_pulled_again(self):
        self.cache()
        def answer(path, key):
            kind, number = path.split("/")[1], int(path.split("/")[2])
            name = {"tv": "tv%d.json", "person": "p%d.json", "movie": "m%d.json"}[kind] % number
            return ("ok", fetch.read_raw(self.raw, name))
        code, calls, said = self.run_it(refresh=True, key_source=lambda: FAKE_KEY, call=answer, today="2026-06-01")
        self.assertEqual((code, calls), (0, 2 + self.PEOPLE + self.MOVIES + self.SMALL), said)
        self.assertEqual(self.written()["fetched"], "2026-06-01")

    def test_a_renamed_field_in_the_source_writes_nothing_and_says_what_is_short(self):
        self.cache(episodes_field="episode_total")
        code, _, said = self.run_it()
        self.assertEqual(code, 1)
        self.assertIn("refusing to write data/cast.js: 0 regulars, fewer than 40; 0 cast members, fewer than 500; "
                      "0 movies, fewer than 1000; 600 of 600 cast records dropped for a bad field, more than 5%", said)
        self.assertFalse(os.path.exists(self.out))

    def test_too_few_regulars_writes_nothing(self):
        self.cache(regulars=30)
        code, _, said = self.run_it()
        self.assertEqual(code, 1)
        self.assertIn("refusing to write data/cast.js: 30 regulars, fewer than 40", said)
        self.assertFalse(os.path.exists(self.out))

    def test_a_refusal_leaves_the_published_file_as_it_was(self):
        self.cache()
        self.run_it()
        before = self.written()
        fetch.write_raw(self.raw, "tv4586.json", {"cast": []})
        code, _, said = self.run_it()
        self.assertEqual(code, 1, said)
        self.assertEqual(self.written(), before)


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
        match = re.search(r"var REGULAR_MIN_EPISODES = (\d+);", read("logic.js"))
        self.assertEqual(int(match.group(1)), fetch.REGULAR_MIN_EPISODES)
        page = read("index.html")
        self.assertIn("%d or more episodes" % fetch.REGULAR_MIN_EPISODES, page)
        self.assertIn("Fewer than %d episodes" % fetch.REGULAR_MIN_EPISODES, page)

    def test_vote_rule(self):
        self.assertIn("Movies with fewer than %d votes on The Movie Database are left out." % fetch.MIN_VOTES,
                      read("index.html"))

    def test_series(self):
        self.assertEqual(fetch.TV_IDS, (4586, 68799))

    def test_the_settings_and_the_under_lines_the_pruning_rule_mirrors(self):
        picker = re.search(r'<select id="bar"[^>]*>(.*?)</select>', read("index.html"), re.S).group(1)
        options = re.findall(r'<option value="(\d+)"', picker)
        self.assertEqual(tuple(int(value) for value in options), fetch.SETTINGS_MILLIONS)
        script = read("logic.js")
        self.assertEqual(int(re.search(r"var UNDER_LINES = (\d+);", script).group(1)), fetch.UNDER_LINES)
        self.assertEqual(int(re.search(r"var NAMED_MOVIE_ID = (\d+);", script).group(1)), fetch.NAMED_MOVIE_ID)

    def test_the_floors_the_readme_states(self):
        readme = read("README.md")
        for floor in (fetch.MIN_REGULARS, fetch.MIN_PEOPLE, fetch.MIN_MOVIES):
            self.assertIn("{:,}".format(floor), readme)


class Sources(unittest.TestCase):
    def test_code_and_data_are_plain_ascii(self):
        """An invisible or direction-changing character in a source file is a hazard: escapes only."""
        for name in ("app.js", "logic.js", "stage.js", "model/fetch.py", "data/cast.js", "tests/test_fetch.py",
                     "tests/logic.test.js", "tests/page.test.js", "tests/capture.js"):
            with open(os.path.join(ARTIFACT, name), "rb") as handle:
                self.assertTrue(handle.read().isascii(), name)


if __name__ == "__main__":
    unittest.main()
