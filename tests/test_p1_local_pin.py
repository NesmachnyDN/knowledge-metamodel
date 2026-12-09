"""Frozen synthetic package-pinning checks; optional full local validation with P0 locks."""

import importlib
import importlib.metadata
import json
import sys
import tempfile
import unittest
from hashlib import sha256
from pathlib import Path
from typing import Any

from tools.p1_local_pin import Compilation, verify

REPO = Path(__file__).resolve().parents[1]
FIXTURES = REPO / "tests" / "fixtures" / "p1-local-pin"
EXACT_SCHEMA = (REPO / "model" / "p1-core" / "core.schema.json").read_bytes()
SCHEMA_NAME = "core.schema.json"
WRONG_DIALECT = "https://json-schema.org/draft/2020-12/schema"


def fixture(name: str) -> Any:
    return json.loads((FIXTURES / f"{name}.json").read_bytes())


def encode(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True).encode()


def mutate_manifest(case: str, manifest: dict[str, Any]) -> None:
    member = manifest["member"]
    if case == "04":
        del member["sha256"]
    changes: dict[str, dict[str, object]] = {
        "05": {"core_id": "urn:example:other"},
        "06": {"core_release": "urn:example:other-release"},
        "09": {"runtime_imports": ["urn:example:unpinned"]},
        "17": {"required_layers": ["structure", "graph"]},
    }
    manifest.update(changes.get(case, {}))
    member.update(
        {
            "07": {"dialect": WRONG_DIALECT},
            "08": {"root": "OtherRoot"},
            "15": {"path": "../core.schema.json"},
        }.get(case, {})
    )


def mutate_member(case: str, manifest: dict[str, Any]) -> bytes:
    if case == "11":
        return EXACT_SCHEMA + b"\n"
    if case not in {"12", "13", "14", "18", "19", "20", "21", "22"}:
        return EXACT_SCHEMA
    data = json.loads(EXACT_SCHEMA)
    data.update(
        {"12": {"$schema": WRONG_DIALECT}, "13": {"$id": "urn:example:other-release"}}.get(case, {})
    )
    if case == "14":
        data["$defs"]["Injected"] = {"$ref": "https://example.invalid/unpinned"}
    root = data["$defs"]["Core"]
    if case == "18":
        data["not"] = {}
    if case == "19":
        root["not"] = {}
    if case == "20":
        data["required"] = root["required"] = "not-a-list"
    if case == "21":
        data["$defs"]["EntityRevision"]["properties"]["label"] = {"$ref": "#/$defs/Absent"}
    if case == "22":
        data["$defs"]["EntityRevision"]["$id"] = "urn:example:kmm:other-synthetic-resource"
    raw = encode(data)
    manifest["member"]["sha256"] = sha256(raw).hexdigest()
    return raw


def exact_positive() -> Any:
    root = REPO / "tests" / "fixtures" / "p1-core"
    return json.loads((root / "candidate-positive.json").read_bytes())


def exercise(case: str, *, actual_validator: bool = False) -> tuple[str, int, int]:
    manifest = fixture("manifest")
    mutate_manifest(case, manifest)
    raw = mutate_member(case, manifest)
    pristine = {"01", "02", "03", "10", "11", "16"}
    manifest_bytes = (
        (FIXTURES / "manifest.json").read_bytes() if case in pristine else encode(manifest)
    )
    pin = (
        fixture("trusted-pin")["manifest_sha256"]
        if case in pristine
        else sha256(manifest_bytes).hexdigest()
    )
    pin = {"02": None, "03": "0" * 64}.get(case, pin)
    payload = exact_positive()
    if case == "16":
        del payload["entity_revisions"][0]["entity_id"]
    events: list[str] = []

    def prepare(schema: dict[str, Any]) -> Compilation | str:
        if not actual_validator:
            # The gate checks the admission boundary, not runtime conformance.
            assert schema == json.loads(EXACT_SCHEMA)
            return lambda: True
        validator = importlib.import_module("jsonschema").Draft201909Validator
        schema_error = importlib.import_module("jsonschema.exceptions").SchemaError
        unresolved = importlib.import_module("referencing.exceptions").Unresolvable
        registry = importlib.import_module("referencing").Registry()
        try:
            validator.check_schema(schema)
            compiled = validator(schema, registry=registry)
        except schema_error:
            return "SCHEMA_INVALID"

        def validate() -> bool | str:
            try:
                return bool(compiled.is_valid(payload))
            except unresolved:
                # The public referencing base exception covers the jsonschema wrapper.
                return "UNRESOLVED_SCHEMA_REFERENCE"

        return validate

    with tempfile.TemporaryDirectory() as td:
        package = Path(td)
        (package / "manifest.json").write_bytes(manifest_bytes)
        if case != "10":
            (package / SCHEMA_NAME).write_bytes(raw)
        result = verify(package, pin, prepare, events.append)
    return result, events.count("READ_MEMBER"), events.count("CONSUME_SCHEMA")


class P1LocalPinTests(unittest.TestCase):
    def test_fixed_admission_vectors_without_validator_dependencies(self) -> None:
        expected = fixture("expected")
        self.assertEqual(len(expected), 17)
        for key, outcome in expected.items():
            case = key[:2]
            if case == "16":  # Structural result belongs to actual locked verifier.
                continue
            with self.subTest(case=key):
                self.assertEqual(exercise(case), tuple(outcome))

    def test_root_and_reference_controls_stop_before_validator(self) -> None:
        for key, outcome in fixture("schema-regressions").items():
            if key.startswith("20-"):  # A meta-schema check needs the pinned P0 toolchain.
                continue
            with self.subTest(case=key):
                self.assertEqual(exercise(key[:2]), tuple(outcome))

    def test_exact_pins_do_not_admit_malformed_envelopes(self) -> None:
        malformed_manifest = b"[]"
        manifest = fixture("manifest")
        wrong_schema = b"[]"
        manifest["member"]["sha256"] = sha256(wrong_schema).hexdigest()
        cases = [
            (None, EXACT_SCHEMA, "MANIFEST_UNAVAILABLE", []),
            (malformed_manifest, EXACT_SCHEMA, "MANIFEST_INVALID", []),
            (b"{", EXACT_SCHEMA, "MANIFEST_INVALID", []),
            (encode(manifest), wrong_schema, "SCHEMA_INVALID", ["READ_MEMBER"]),
        ]
        for data, raw, expected, steps in cases:
            with self.subTest(expected=expected), tempfile.TemporaryDirectory() as td:
                package = Path(td)
                (package / SCHEMA_NAME).write_bytes(raw)
                pin = "f" * 64
                if data is not None:
                    (package / "manifest.json").write_bytes(data)
                    pin = sha256(data).hexdigest()
                events: list[str] = []
                self.assertEqual(
                    verify(package, pin, lambda _: lambda: False, events.append), expected
                )
                self.assertEqual(events, steps)

    def test_root_pin_refuses_verified_bytes_without_declared_root(self) -> None:
        candidate = json.loads(EXACT_SCHEMA)
        del candidate["$defs"]["Core"]
        raw = encode(candidate)
        manifest = fixture("manifest")
        manifest["member"]["sha256"] = sha256(raw).hexdigest()
        manifest_bytes = encode(manifest)
        with tempfile.TemporaryDirectory() as td:
            package = Path(td)
            (package / "manifest.json").write_bytes(manifest_bytes)
            (package / SCHEMA_NAME).write_bytes(raw)
            events: list[str] = []
            verdict = verify(
                package, sha256(manifest_bytes).hexdigest(), lambda _: lambda: True, events.append
            )
        self.assertEqual(verdict, "SCHEMA_ROOT_MISMATCH")
        self.assertEqual(events, ["READ_MEMBER"])

    def test_positive_file_is_admitted_by_its_out_of_band_digest(self) -> None:
        trusted = fixture("trusted-pin")["manifest_sha256"]
        self.assertEqual(sha256((FIXTURES / "manifest.json").read_bytes()).hexdigest(), trusted)
        actual = sha256(EXACT_SCHEMA).hexdigest()
        self.assertEqual(actual, fixture("manifest")["member"]["sha256"])


def run_locked_validator() -> None:
    if importlib.metadata.version("jsonschema") != "4.26.0":
        raise SystemExit("Install jsonschema 4.26.0 using the existing P0 hash lock")
    expected = fixture("expected")
    for key, wanted in expected.items():
        result = exercise(key[:2], actual_validator=True)
        assert tuple(wanted) == result, (key, wanted, result)
        print(key, *result)
    print(f"{len(expected)}/{len(expected)} exact outcome/read/consume traces match offline")
    controls = fixture("schema-regressions")
    for key, wanted in controls.items():
        result = exercise(key[:2], actual_validator=True)
        assert tuple(wanted) == result, (key, wanted, result)
        print(key, *result)
    print(f"{len(controls)}/{len(controls)} supplemental schema controls match offline")


if __name__ == "__main__":
    if sys.argv[1:] != ["--locked-jsonschema"]:
        raise SystemExit("Pass --locked-jsonschema with the isolated P0 toolchain")
    run_locked_validator()
