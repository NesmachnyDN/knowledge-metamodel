"""Check the exact pinned candidate artifacts without installing generator dependencies."""

import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "model" / "p1-core"


class P1CoreCandidateTests(unittest.TestCase):
    def test_receipt_pins_source_artifact_and_all_three_lockfiles(self) -> None:
        receipt = json.loads((MODEL / "reproducibility.json").read_bytes())
        self.assertEqual(receipt["status"], "non-normative-candidate")
        self.assertEqual(
            set(receipt["sha256"]),
            {
                "model/p1-core/core.yaml",
                "model/p1-core/core.schema.json",
                "docs/discovery/p0/locks/requirements.lock",
                "docs/discovery/p0/locks/package-lock.json",
                "package-lock.json",
            },
        )
        for path, digest in receipt["sha256"].items():
            self.assertEqual(hashlib.sha256((ROOT / path).read_bytes()).hexdigest(), digest)

    def test_generated_dialect_root_id_and_local_references(self) -> None:
        receipt = json.loads((MODEL / "reproducibility.json").read_bytes())
        schema = json.loads((MODEL / "core.schema.json").read_bytes())
        self.assertEqual(schema["$schema"], receipt["dialect"])
        self.assertEqual(schema["$id"], receipt["id"])
        self.assertIn(receipt["root"], schema["$defs"])
        self.assertEqual(schema["properties"], schema["$defs"][receipt["root"]]["properties"])
        self.assertFalse(schema["additionalProperties"])
