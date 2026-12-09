"""Integrity checks for the author oracle, not normative model validation."""

import hashlib
import json
import unittest
from pathlib import Path

FIXTURES = Path(__file__).parent / "fixtures" / "p1-core"


class P1CoreFixturesTests(unittest.TestCase):
    def test_exact_source_revision_and_locator(self) -> None:
        bundle = json.loads((FIXTURES / "candidate-positive.json").read_text(encoding="utf-8"))
        originals = json.loads((FIXTURES / "originals.json").read_text(encoding="utf-8"))
        by_revision = {row["source_revision_id"]: row["utf8"].encode() for row in originals}
        sources = {row["revision_id"]: row for row in bundle["source_revisions"]}
        self.assertEqual(len(by_revision), 3)
        self.assertEqual(set(by_revision), set(sources))
        for key, raw in by_revision.items():
            self.assertEqual(hashlib.sha256(raw).hexdigest(), sources[key]["sha256"])
        revisions = bundle["source_revisions"]
        self.assertEqual(revisions[0]["source_id"], revisions[1]["source_id"])
        self.assertNotEqual(revisions[0]["sha256"], revisions[1]["sha256"])
        self.assertNotEqual(revisions[0]["source_id"], revisions[2]["source_id"])
        self.assertEqual(revisions[0]["sha256"], revisions[2]["sha256"])
        for evidence in bundle["evidence_fragments"]:
            original = by_revision[evidence["source_revision_id"]]
            locator = evidence["locator"]
            self.assertEqual(
                original[locator["start"] : locator["end"]].decode(),
                original.decode().rstrip("\n"),
            )
        with self.assertRaises(UnicodeDecodeError):
            next(iter(by_revision.values()))[1:].decode()

    def test_positive_identity_and_claim_relative_reuse(self) -> None:
        bundle = json.loads((FIXTURES / "candidate-positive.json").read_text(encoding="utf-8"))
        revision_ids = [
            row["revision_id"]
            for key in ("entity_revisions", "source_revisions", "claim_revisions")
            for row in bundle[key]
        ]
        self.assertEqual(len(revision_ids), len(set(revision_ids)))
        entity_ids = {row["revision_id"] for row in bundle["entity_revisions"]}
        fragments = {row["fragment_id"] for row in bundle["evidence_fragments"]}
        claims = bundle["claim_revisions"]
        for claim in claims:
            self.assertIn(claim["subject_revision_id"], entity_ids)
            self.assertIn(claim["object_revision_id"], entity_ids)
            for association in claim["evidence"]:
                self.assertIn(association["fragment_id"], fragments)
        self.assertEqual(claims[0]["claim_id"], claims[1]["claim_id"])
        self.assertNotEqual(claims[0]["revision_id"], claims[1]["revision_id"])
        self.assertEqual(
            claims[1]["evidence"][0]["fragment_id"], claims[2]["evidence"][0]["fragment_id"]
        )
        self.assertNotEqual(claims[1]["evidence"][0]["stance"], claims[2]["evidence"][0]["stance"])

    def test_fixed_negative_case_inventory(self) -> None:
        cases = json.loads((FIXTURES / "negative-cases.json").read_text(encoding="utf-8"))
        expected = (
            {f"S{i:02}" for i in range(1, 9)}
            | {f"G{i:02}" for i in range(1, 8)}
            | {f"I{i:02}" for i in range(1, 10)}
        )
        self.assertEqual(len(cases), 24)
        self.assertEqual({row["id"] for row in cases}, expected)
        self.assertEqual(
            {row["id"] for row in cases if row["expected"] == "UNAVAILABLE_OR_REJECT"}, {"I04"}
        )
        for row in cases:
            self.assertTrue(row["invariant"])
            self.assertTrue(row.get("patch") or row.get("context"))

    def test_isolated_uniqueness_fixture(self) -> None:
        bundle = json.loads((FIXTURES / "candidate-positive.json").read_text(encoding="utf-8"))
        cases = json.loads((FIXTURES / "negative-cases.json").read_text(encoding="utf-8"))
        g01 = next(row for row in cases if row["id"] == "G01")
        collision, rewire = g01["patch"]
        self.assertEqual(collision["path"], "/source_revisions/2/revision_id")
        self.assertEqual(rewire["path"], "/evidence_fragments/2/source_revision_id")
        self.assertEqual(
            g01["invariant"], "Revision-node ID must be globally unique before projection"
        )
        self.assertEqual(g01["expected"], "REJECT")
        self.assertEqual(collision["value"], bundle["entity_revisions"][0]["revision_id"])
        bundle["source_revisions"][2]["revision_id"] = collision["value"]
        bundle["evidence_fragments"][2]["source_revision_id"] = rewire["value"]
        source_ids = {row["revision_id"] for row in bundle["source_revisions"]}
        for fragment in bundle["evidence_fragments"]:
            self.assertIn(fragment["source_revision_id"], source_ids)

    def test_history_and_original_boundary_witnesses(self) -> None:
        bundle = json.loads((FIXTURES / "candidate-positive.json").read_text(encoding="utf-8"))
        prior = json.loads((FIXTURES / "negative-cases.json").read_text(encoding="utf-8"))
        cases = {row["id"]: row for row in prior}
        controls = json.loads((FIXTURES / "positive-counterparts.json").read_text(encoding="utf-8"))
        self.assertEqual([row["id"] for row in controls], [f"P-I{i:02}" for i in range(5, 10)])
        for c in controls:
            self.assertEqual(c["expected"], "ACCEPT")
            self.assertEqual(c["layer"], cases[c["id"][2:]]["layer"])
        self.assertEqual(
            controls[0]["patch"][0]["value"]["label"], cases["I05"]["patch"][0]["value"]
        )
        self.assertEqual(
            controls[1]["patch"][0]["value"]["relation_type_id"], cases["I06"]["patch"][0]["value"]
        )
        self.assertIn(
            cases["I07"]["patch"][0]["value"], controls[2]["patch"][0]["value"]["evidence"]
        )
        self.assertEqual(
            controls[3]["patch"][0]["value"]["locator"]["end"], cases["I08"]["patch"][0]["value"]
        )
        for c in controls:
            add = c["patch"][0]
            key = add["path"].split("/")[1]
            field = "fragment_id" if key == "evidence_fragments" else "revision_id"
            self.assertNotIn(add["value"][field], {row[field] for row in bundle[key]})
        b = controls[-1]
        bad = cases["I09"]
        source = b["patch"][0]["value"]["source_revision_id"]
        originals = json.loads((FIXTURES / "originals.json").read_text(encoding="utf-8"))
        raw = next(x["utf8"] for x in originals if x["source_revision_id"] == source).encode()
        self.assertEqual(hashlib.sha256(raw).hexdigest(), b["original_sha256"])
        self.assertEqual(bad["original_sha256"], b["original_sha256"])
        good_loc = b["patch"][0]["value"]["locator"]
        bad_loc = bad["patch"][0]["value"]["locator"]
        self.assertEqual(good_loc["start"], bad_loc["start"])
        self.assertEqual(good_loc["end"], len(raw))
        self.assertEqual(bad_loc["end"], len(raw) + 1)
        self.assertEqual(raw[good_loc["start"] : good_loc["end"]].decode(), b["expected_excerpt"])
        self.assertIsNone(bad["expected_excerpt"])
