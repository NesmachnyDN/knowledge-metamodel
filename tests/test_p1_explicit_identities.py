"""Exact versioned authoring comparison, independent of LinkML generation."""

import copy
import importlib
import json
import unittest
from hashlib import sha256
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "model/p1-explicit-identities"
FROZEN = ROOT / "model/p1-resource-identity"
VERSION = "0.1.0-typed-candidate.2"
RELEASE = "urn:kmm:research:typed:candidate:" + VERSION
RESOURCE_VERSION = "0.1.0-resource-candidate.2"
PREFIX = "urn:kmm:research:typed:explicit:element:"
PINS = {
    "typed.yaml": "1039d9e0365636db99560bf6bf621daee953355470f24c7bdd03a553686622b5",
    "typed-core.yaml": "e25e4bffe5a05b3b4e928d58e93d3e26a8b194fe12677d0c534e4f3114c60e15",
    "synthetic-profile.yaml": "b11d28e43e39abbf4776d20ac1023bd035ec1d0c191f6813c1ff68beb477daf0",
}


def yaml_model(path: Path) -> Any:
    return importlib.import_module("yaml").safe_load(path.read_bytes())


def reservations() -> list[dict[str, str]]:
    raw = (FROZEN / "semantic-allocations.json").read_bytes()
    assert (
        sha256(raw).hexdigest()
        == "b52d769b994684424d6be21a2a77ba89f74730658eb9789db67527e6121c45bd"
    )
    rows: list[dict[str, str]] = json.loads(raw)["allocations"]
    return rows


def identity_node(model: Any, row: dict[str, str]) -> tuple[Any, str]:
    declaration = row["declaration"]
    if row["kind"] == "class":
        return model["classes"][declaration], "class_uri"
    owner, field = declaration.split(".")
    if row["kind"] == "slot":
        return model["classes"][owner]["attributes"][field], "slot_uri"
    assert row["kind"] == "enum-meaning"
    return model["enums"][owner]["permissible_values"][field], "meaning"


class ExplicitIdentityTests(unittest.TestCase):
    def test_exact_revision_preserves_every_other_declaration(self) -> None:
        historical = ROOT / "model/p1-typed-core/typed.yaml"
        self.assertEqual(
            sha256(historical.read_bytes()).hexdigest(),
            "d66c69565c1285022add2e67bd6905bd534f331360714438c1f07cecd8cedc01",
        )
        expected = copy.deepcopy(yaml_model(historical))
        expected.update(
            id="urn:kmm:research:typed:linkml:" + VERSION,
            name="kmm_p1_explicit_typed_core_candidate",
            version=VERSION,
        )
        expected["prefixes"]["typed"] = PREFIX
        expected["enums"]["TypedCandidateId"]["permissible_values"] = {RELEASE: {}}
        expected["enums"]["TypedCandidateVersion"]["permissible_values"] = {VERSION: {}}
        rows = reservations()
        for row in rows:
            node, field = identity_node(expected, row)
            self.assertNotIn(field, node)
            node[field] = row["reserved_id"]
        actual = yaml_model(MODEL / "typed.yaml")
        self.assertEqual(actual, expected)
        self.assertEqual(len({row["reserved_id"] for row in rows}), 26)
        self.assertEqual(actual["imports"], ["linkml:types", "../p1-core/core"])
        self.assertEqual(
            actual["classes"]["TypedEmbeddedCore"]["slot_usage"],
            {"core_version": {"equals_string": "0.1.0-candidate.1"}},
        )

    def test_distinct_exact_resource_wrappers(self) -> None:
        model = yaml_model(MODEL / "typed.yaml")
        for resource in ("typed-core", "synthetic-profile"):
            self.assertEqual(
                yaml_model(MODEL / f"{resource}.yaml"),
                {
                    "id": f"urn:kmm:research:resource:{resource}:{RESOURCE_VERSION}",
                    "name": "kmm_p1_explicit_resource_" + resource.replace("-", "_"),
                    "version": RESOURCE_VERSION,
                    "prefixes": model["prefixes"],
                    "default_prefix": "typed",
                    "default_range": "string",
                    "imports": ["typed"],
                },
            )
        for name, pin in PINS.items():
            self.assertEqual(sha256((MODEL / name).read_bytes()).hexdigest(), pin, name)


if __name__ == "__main__":
    unittest.main()
