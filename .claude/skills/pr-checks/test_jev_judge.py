"""Unit tests for jev_judge.py. Stdlib-only, no network. Run with:

cd .claude/skills/pr-checks && python3 -m unittest -v
"""

from __future__ import annotations

import io
import json
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

import jev_judge as jev


def fake_response(headers=0.1, voice=0.1, ai=0.1, families=None, cost=0.0003) -> dict:
    answers = {
        "headers": {"score": headers},
        "voice": {"score": voice},
        "ai-patterns": {"score": ai},
    }
    for name in jev.FAMILIES:
        answers[f"family_{name}"] = {"noul": (families or {}).get(name, 0.05)}
    return {"answers": answers, "usage": {"cost": cost}}


class ChunkTest(unittest.TestCase):
    def test_short_text_is_one_chunk(self):
        self.assertEqual(jev.chunk("short", limit=100), ["short"])

    def test_splits_on_section_headings(self):
        text = "## a\n" + "x" * 80 + "\n## b\n" + "y" * 80 + "\n"
        chunks = jev.chunk(text, limit=100)
        self.assertEqual(len(chunks), 2)
        self.assertTrue(chunks[1].startswith("## b"))

    def test_an_oversized_section_is_hard_split(self):
        chunks = jev.chunk("## a\n" + "x" * 250, limit=100)
        self.assertTrue(all(len(c) <= 100 for c in chunks))
        self.assertEqual("".join(chunks), "## a\n" + "x" * 250)

    def test_worst_takes_the_highest_value_across_chunks(self):
        answers = [{"k": {"score": 1.0}}, {"k": {"score": 3.2}}]
        self.assertEqual(jev.worst(answers, "k", "score"), 3.2)


class ApiKeyTest(unittest.TestCase):
    def test_env_key_wins(self):
        with mock.patch.dict(
            "os.environ", {"OPENROUTER_API_KEY": "sk-env"}, clear=True
        ):
            self.assertEqual(jev.api_key(), "sk-env")

    def test_secret_box_fallback(self):
        with tempfile.TemporaryDirectory() as tmp:
            box = Path(tmp) / "box.json"
            box.write_text('{"OPEN_ROUTER_KEY": "sk-box"}')
            with mock.patch.dict("os.environ", {"SECRET_BOX": str(box)}, clear=True):
                self.assertEqual(jev.api_key(), "sk-box")

    def test_missing_everything_is_none(self):
        with mock.patch.dict("os.environ", {}, clear=True):
            self.assertIsNone(jev.api_key())

    def test_unreadable_secret_box_is_none_not_an_exception(self):
        with mock.patch.dict(
            "os.environ", {"SECRET_BOX": "/nope/missing.json"}, clear=True
        ):
            self.assertIsNone(jev.api_key())


def http_error(code: int, message: str) -> urllib.error.HTTPError:
    body = json.dumps({"error": {"message": message, "code": code}}).encode()
    return urllib.error.HTTPError(jev.URL, code, "nope", None, io.BytesIO(body))


class ZeroRetentionTest(unittest.TestCase):
    """Mocked at urlopen, so these see the bytes that would go out."""

    def test_every_request_carries_the_zero_retention_fields(self):
        judged = fake_response()
        judged["answers"] |= {k: {"noul": 0.05} for k in jev.DOUBLED_KEYS}
        document = "## a\n" + "x " * 20_000 + "\n## b\n" + "y " * 20_000
        # The first attempt fails, so the retry is covered too.
        busy = http_error(502, "busy")
        self.addCleanup(busy.close)
        replies = [busy] + [io.BytesIO(json.dumps(judged).encode()) for _ in range(4)]
        with (
            mock.patch.object(jev.urllib.request, "urlopen", side_effect=replies) as up,
            mock.patch.object(jev.time, "sleep"),
        ):
            result = jev.judge(document, "sk", document=document)
        self.assertIsNone(result.error)
        self.assertEqual(up.call_count, 5)
        for call in up.call_args_list:
            sent = json.loads(call.args[0].data)
            self.assertEqual(
                sent["provider"],
                {
                    "zdr": True,
                    "data_collection": "deny",
                    "only": ["typesafe/zdr"],
                    "allow_fallbacks": False,
                },
            )

    def test_no_route_is_named_and_not_retried(self):
        gone = http_error(404, "No allowed providers are available")
        with mock.patch.object(jev.urllib.request, "urlopen", side_effect=gone) as up:
            result = jev.judge("Prose.", "sk", document="doc")
        up.assert_called_once()
        self.assertTrue(result.no_route)
        self.assertEqual(result.scores, {})
        self.assertIn(f"no zero-retention route for {jev.MODEL}", result.error or "")
        self.assertIn("No allowed providers", result.error or "")

    def test_other_failures_are_not_called_no_route(self):
        with mock.patch.object(
            jev.urllib.request, "urlopen", side_effect=http_error(401, "bad key")
        ):
            result = jev.judge("Prose.", "sk")
        self.assertFalse(result.no_route)
        self.assertIsNotNone(result.error)


class JudgeTest(unittest.TestCase):
    def test_scores_and_families_come_back(self):
        with mock.patch.object(jev, "ask", return_value=fake_response(ai=2.5)) as ask:
            result = jev.judge("Prose.", "sk")
        ask.assert_called_once()
        self.assertEqual(result.scores["ai-patterns"], 2.5)
        self.assertEqual(result.calls, 1)
        self.assertEqual(result.cost_usd, 0.0003)
        self.assertIn("family_editorializing", result.nouls)

    def test_worst_chunk_wins(self):
        responses = [fake_response(ai=0.2), fake_response(ai=3.9)]
        body = "## a\n" + "x " * 20_000 + "\n## b\n" + "y " * 20_000
        with mock.patch.object(jev, "ask", side_effect=responses):
            result = jev.judge(body, "sk")
        self.assertEqual(result.chunks, 2)
        self.assertEqual(result.scores["ai-patterns"], 3.9)

    def test_a_failed_call_sets_error_and_no_scores(self):
        with mock.patch.object(jev, "ask", side_effect=urllib.error.URLError("down")):
            result = jev.judge("Prose.", "sk")
        self.assertIsNotNone(result.error)
        self.assertEqual(result.scores, {})

    def test_fails_at_and_above_the_threshold(self):
        result = jev.Judgment(scores={"ai-patterns": 3.0, "voice": 3.49})
        self.assertTrue(result.fails("ai-patterns"))
        self.assertFalse(result.fails("voice"))

    def test_fails_is_false_for_a_key_never_asked(self):
        self.assertFalse(jev.Judgment().fails("ai-patterns"))


class DoubledTest(unittest.TestCase):
    """Jev's second opinion on the checks pr_checks.py settles in code."""

    def doubled_response(self, **nouls) -> dict:
        return {
            "answers": {k: {"noul": nouls.get(k, 0.05)} for k in jev.DOUBLED_KEYS},
            "usage": {"cost": 0.0002},
        }

    def test_doubled_questions_cover_every_doubled_key(self):
        self.assertEqual(set(jev.DOUBLED_QUESTIONS), set(jev.DOUBLED_KEYS))
        self.assertNotIn("rebased", jev.DOUBLED_KEYS)

    def test_document_triggers_a_second_call(self):
        responses = [fake_response(), self.doubled_response(books=0.9)]
        with mock.patch.object(jev, "ask", side_effect=responses) as ask:
            result = jev.judge("Prose.", "sk", document="---\ntitle: T\n---\n\nProse.")
        self.assertEqual(ask.call_count, 2)
        self.assertEqual(result.calls, 2)
        self.assertTrue(result.fails("books"))
        self.assertFalse(result.fails("opening"))
        self.assertEqual(result.cost_usd, 0.0005)

    def test_no_document_asks_nothing_doubled(self):
        with mock.patch.object(jev, "ask", return_value=fake_response()) as ask:
            result = jev.judge("Prose.", "sk")
        self.assertEqual(ask.call_count, 1)
        self.assertIsNone(result.value("books"))

    def test_positional_keys_read_the_first_chunk_only(self):
        # Chunk 2 starts mid-post, where "before the opening paragraph" is
        # meaningless; scanning keys still take the worst of all chunks.
        doubled = [
            self.doubled_response(opening=0.05, images=0.05),
            self.doubled_response(opening=0.95, images=0.95),
        ]
        body = "## a\n" + "x " * 20_000 + "\n## b\n" + "y " * 20_000
        with mock.patch.object(jev, "ask", side_effect=[fake_response()] * 2 + doubled):
            result = jev.judge(body, "sk", document=body)
        self.assertFalse(result.fails("opening"))
        self.assertTrue(result.fails("images"))

    def test_a_failed_doubled_call_keeps_the_judgment_scores(self):
        with mock.patch.object(
            jev, "ask", side_effect=[fake_response(ai=2.0), urllib.error.URLError("x")]
        ):
            result = jev.judge("Prose.", "sk", document="doc")
        self.assertEqual(result.scores["ai-patterns"], 2.0)
        self.assertIsNotNone(result.error)


class LiteralHitsTest(unittest.TestCase):
    def test_reports_line_and_phrase(self):
        hits = jev.literal_hits(
            "Fine.\n\nIt's important to note that this is filler.", 8
        )
        self.assertEqual(len(hits), 1)
        self.assertIn("important to note", hits[0])
        self.assertIn("line 10", hits[0])

    def test_clean_prose_has_none(self):
        self.assertEqual(jev.literal_hits("I biked to the gym and did get-ups."), [])


if __name__ == "__main__":
    unittest.main()
