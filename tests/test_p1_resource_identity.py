"""Static synthetic bindings; not a package admission implementation."""

import hashlib
import json
import unittest
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / "tests" / "fixtures"
BINDINGS = FIXTURES / "p1-resource-identity" / "bindings.json"
TYPED = FIXTURES / "p1-typed-core"


def load(path: Path) -> Any:
    return json.loads(path.read_bytes())


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


class ResourceIdentityTests(unittest.TestCase):
    def test_historical_bytes(self) -> None:
        for path, expected in load(BINDINGS)["historical_sha256"].items():
            with self.subTest(path=path):
                self.assertEqual(digest(ROOT / path), expected)

    def test_explicit_bindings(self) -> None:
        fixture = load(BINDINGS)
        authority = load(TYPED / "authority.json")
        core = fixture["core"]
        profile = fixture["profile"]
        resources = fixture["resources"]
        self.assertEqual(core["resource"], resources["typed-core"]["id"])
        self.assertEqual(profile["resource"], resources["synthetic-profile"]["id"])
        releases = profile["releases"]
        self.assertEqual([row["fixture"] for row in releases], ["base", "extension"])
        ids = [
            core["series"],
            core["release"],
            core["resource"],
            profile["series"],
            profile["resource"],
        ]
        ids.extend(row["release"] for row in releases)
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(core["version"], "0.1.0-typed-candidate.1")
        self.assertEqual(
            core["embedded_version"],
            load(FIXTURES / "p1-core/candidate-positive.json")["core_version"],
        )
        self.assertEqual(
            core["release"], "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.1"
        )
        for row, version in zip(releases, ("0.1.0-candidate.1", "0.1.0-candidate.2"), strict=True):
            with self.subTest(release=row["release"]):
                path = TYPED / f"profile-{row['fixture']}.json"
                self.assertEqual(row["release"], load(path)["profile_id"])
                self.assertEqual(row["version"], version)
                self.assertEqual(row["sha256"], authority["profile"][row["fixture"]])
                self.assertEqual(digest(path), row["sha256"])

    def test_profile_binding_mismatches(self) -> None:
        # Exact tuple lookup in a test-only fixture; no runtime admission.
        profile = load(BINDINGS)["profile"]
        authority = load(TYPED / "authority.json")
        allowed = {
            (profile["series"], row["release"], row["version"], profile["resource"], row["sha256"])
            for row in profile["releases"]
        }
        request = (
            "urn:kmm:research:profile-series:01",
            load(TYPED / "profile-base.json")["profile_id"],
            "0.1.0-candidate.1",
            "urn:kmm:research:resource:synthetic-profile:0.1.0-resource-candidate.1",
            authority["profile"]["base"],
        )
        self.assertIn(request, allowed)
        extension = load(TYPED / "profile-extension.json")
        mismatches = (
            "urn:kmm:research:core-series:01",
            extension["profile_id"],
            "0.1.0-candidate.2",
            "urn:kmm:research:resource:typed-core:0.1.0-resource-candidate.1",
            authority["profile"]["extension"],
        )
        for index, wrong in enumerate(mismatches):
            with self.subTest(field=index):
                self.assertNotIn((*request[:index], wrong, *request[index + 1 :]), allowed)

    def test_preserved_declarations(self) -> None:
        base = load(TYPED / "profile-base.json")
        extension = load(TYPED / "profile-extension.json")
        for kind in ("types", "properties", "relations"):
            for declaration in base[kind]:
                self.assertIn(declaration, extension[kind])


if __name__ == "__main__":
    unittest.main()
