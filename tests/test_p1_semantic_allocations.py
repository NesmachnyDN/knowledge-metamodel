"""Verify the frozen source anchor and proposed semantic allocations, not aliases."""

import hashlib
import json
import unittest
from pathlib import Path
from uuid import RFC_4122, UUID

ROOT = Path(__file__).resolve().parents[1]
CANDIDATE = ROOT / "model/p1-resource-identity/semantic-allocations.json"
CLASSES = {
    "TypedEmbeddedCore": (),
    "TypedCoreCandidate": ("candidate_id", "candidate_version", "bundle", "property_values"),
    "TypedPropertyValue": ("entity_revision_id", "property_id", "integer_value"),
    "SyntheticTypedProfile": ("profile_id", "types", "properties", "relations"),
    "TypeDeclaration": ("type_id",),
    "PropertyDeclaration": ("property_id", "owner_type_id", "scalar_kind"),
    "RelationDeclaration": ("relation_type_id", "domain_type_id", "range_type_id"),
}


class SemanticAllocationTests(unittest.TestCase):
    def test_inventory_and_reserved_ids(self) -> None:
        candidate = json.loads(CANDIDATE.read_bytes())
        self.assertEqual(candidate["status"], "reserved-pending-independent-review")
        source = candidate["source"]
        self.assertEqual(source["path"], "model/p1-typed-core/typed.yaml")
        raw = (ROOT / source["path"]).read_bytes()
        self.assertEqual(hashlib.sha256(raw).hexdigest(), source["sha256"])
        expected = {("class", name) for name in CLASSES}
        expected.update(
            ("slot", f"{name}.{slot}") for name, slots in CLASSES.items() for slot in slots
        )
        expected.add(("enum-meaning", "SupportedScalarKind.integer"))
        rows = candidate["allocations"]
        self.assertEqual(len(rows), 26)
        self.assertEqual({(row["kind"], row["declaration"]) for row in rows}, expected)
        ids: set[str] = set()
        for row in rows:
            self.assertEqual(set(row), {"kind", "declaration", "reserved_id"})
            identity = row["reserved_id"]
            parsed = UUID(identity.removeprefix("urn:uuid:"))
            self.assertEqual(identity, parsed.urn)
            self.assertEqual(parsed.version, 4)
            self.assertEqual(parsed.variant, RFC_4122)
            self.assertNotIn(identity, ids)
            self.assertNotIn(identity.encode(), raw)
            ids.add(identity)


if __name__ == "__main__":
    unittest.main()
