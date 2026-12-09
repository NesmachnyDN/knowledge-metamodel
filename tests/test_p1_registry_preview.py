"""Frozen synthetic registry and exact directional no-write preview checks."""

import json
import unittest
from dataclasses import replace
from hashlib import sha256
from pathlib import Path

from tools.p1_registry_preview import (
    Pins,
    Provenance,
    Selection,
    Snapshot,
    check_transition,
    preview,
    read_snapshot,
)

FIXTURES = Path(__file__).parent / "fixtures" / "p1-registry-preview"


def fixture(name: str) -> bytes:
    return (FIXTURES / f"{name}.json").read_bytes()


def load_snapshot(name: str) -> Snapshot:
    snapshot = read_snapshot(fixture(name))
    if snapshot is None:
        raise AssertionError(f"Bad synthetic fixture: {name}")
    return snapshot


class RegistryPreviewTest(unittest.TestCase):
    def setUp(self) -> None:
        self.expected: dict[str, str] = json.loads(fixture("expected"))
        self.source = load_snapshot("source")
        self.target = load_snapshot("target")
        self.source_bytes = fixture("source")
        self.target_bytes = fixture("target")
        self.original = fixture("original")
        self.pins = Pins(**json.loads(fixture("pins")))
        candidate = self.target.symbols[-2]
        self.provenance = Provenance(candidate.allocated_by, self.pins, "record-a7")
        self.selection = Selection(candidate.id, self.provenance)

    def assert_case(self, number: str, actual: str) -> None:
        (expected,) = (
            value for key, value in self.expected.items() if key.startswith(number + "-")
        )
        self.assertEqual(actual, expected)

    def test_metadata_rename_and_split_preserve_old_bindings(self) -> None:
        old_slot, renamed = self.source.symbols[1], self.target.symbols[1]
        self.assertEqual(old_slot.id, renamed.id)
        self.assertNotEqual(old_slot.wire, renamed.wire)
        self.assertNotEqual(old_slot.label, renamed.label)
        self.assertNotEqual(old_slot.presentation, renamed.presentation)
        self.assert_case("01", check_transition(self.source, self.target))

    def test_uniqueness_immutable_binding_and_tombstones(self) -> None:
        original = self.target.symbols
        retired = original[2]
        cross_kind = replace(original[0], id=original[1].id)
        cases = {
            "02": (*original, cross_kind),
            "03": (replace(original[0], meaning="changed meaning"), *original[1:]),
            "04": (*original[:2], *original[3:]),
            "06": (
                *original[:2],
                replace(retired, successors=(original[1].id, original[3].id)),
                *original[3:],
            ),
        }
        for number, rows in cases.items():
            with self.subTest(case=number):
                self.assert_case(
                    number, check_transition(self.source, replace(self.target, symbols=rows))
                )
        resurrected = (*original[:2], self.source.symbols[2], *original[3:])
        self.assert_case("05", check_transition(self.target, Snapshot("fixture-r3", resurrected)))

    def test_exact_pins_returns_read_only_split_proposal(self) -> None:
        result = preview(
            self.source_bytes, self.target_bytes, self.original, self.pins, self.selection
        )
        self.assert_case("07", result.status)
        if result.proposal is None:
            self.fail("A valid explicit split must return a preview")
        self.assertEqual(result.proposal.previous_id, self.source.symbols[2].id)
        self.assertEqual(result.proposal.next_id, self.selection.successor)
        self.assertEqual(result.proposal.provenance, self.selection.provenance)
        self.assertEqual(
            (result.proposal.source_release, result.proposal.target_release),
            ("fixture-r1", "fixture-r2"),
        )
        self.assertEqual(self.original, fixture("original"))
        self.assertEqual(self.source_bytes, fixture("source"))
        self.assertEqual(self.target_bytes, fixture("target"))

    def test_ambiguity_pins_and_provenance_fail_without_proposal_or_write(self) -> None:
        wrong_target = replace(self.selection, successor=self.source.symbols[1].id)
        wrong_provenance = replace(
            self.selection, provenance=replace(self.provenance, decision="stale-decision")
        )
        cases = (
            ("08", self.source_bytes, self.target_bytes, self.original, None),
            ("09", self.source_bytes, self.target_bytes, self.original, wrong_target),
            ("10", self.target_bytes, self.source_bytes, self.original, self.selection),
            ("11", self.source_bytes, self.target_bytes, self.original + b"\n", self.selection),
            ("12", self.source_bytes, self.target_bytes, self.original, wrong_provenance),
        )
        for number, source, target, original, selection in cases:
            with self.subTest(case=number):
                result = preview(source, target, original, self.pins, selection)
                self.assert_case(number, result.status)
                self.assertIsNone(result.proposal)
        self.assertEqual(self.original, fixture("original"))
        self.assertEqual(self.source_bytes, fixture("source"))
        self.assertEqual(self.target_bytes, fixture("target"))

    def test_matching_hashes_do_not_substitute_for_schema_or_decision_checks(self) -> None:
        malformed = b"[]"
        malformed_pins = replace(self.pins, source=sha256(malformed).hexdigest())
        failed = preview(
            malformed, self.target_bytes, self.original, malformed_pins, self.selection
        )
        self.assertEqual(failed.status, "INVALID_FIXTURE")
        self.assertIsNone(failed.proposal)
        for provenance in (
            None,
            replace(self.provenance, record_id="other-record"),
            replace(self.provenance, pins=replace(self.pins, target=self.pins.source)),
        ):
            failed = preview(
                self.source_bytes,
                self.target_bytes,
                self.original,
                self.pins,
                replace(self.selection, provenance=provenance),
            )
            self.assertEqual(failed.status, "MISSING_PROVENANCE")
            self.assertIsNone(failed.proposal)

    def test_exact_pins_are_independent_fixture_values(self) -> None:
        self.assertEqual(
            self.pins,
            Pins(
                *(
                    sha256(data).hexdigest()
                    for data in (self.source_bytes, self.target_bytes, self.original)
                )
            ),
        )
        self.assertEqual(len(self.expected), 12)
