"""Exact policy negatives and synthetic-only low-level mechanism positives."""

import dataclasses
import json
import os
import tempfile
import unittest
from hashlib import sha256
from pathlib import Path
from unittest.mock import patch

from tools import p1_package_admission as admission
from tools.p1_local_pin import MANIFEST_LIMIT, MEMBER_LIMIT

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = (ROOT / "model/p1-resource-identity/manifest.json").read_bytes()
PROFILE = (ROOT / "tests/fixtures/p1-typed-core/profile-base.json").read_bytes()
# Deliberately not JSON schemas or generated artifacts. Never passed as public policy.
SPECIMENS = (b"synthetic byte specimen: core\n", b"synthetic byte specimen: profile\n", PROFILE)
NAMES = ("typed-core.json", "synthetic-profile.json", "profile-base.json")
SYNTHETIC_PINS = tuple(
    (name, sha256(raw).hexdigest()) for name, raw in zip(NAMES, SPECIMENS, strict=True)
)


class PackageAdmissionTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.package = Path(self.temporary.name) / "package"
        self.package.mkdir()
        (self.package / "manifest.json").write_bytes(MANIFEST)
        for name, raw in zip(NAMES, SPECIMENS, strict=True):
            (self.package / name).write_bytes(raw)

    def read_specimens(self) -> admission.AdmittedPackage:
        descriptor = os.open(self.package, os.O_RDONLY | os.O_DIRECTORY)
        try:
            return admission._read_members(descriptor, SYNTHETIC_PINS)
        finally:
            os.close(descriptor)

    def test_frozen_manifest_matches_existing_bindings(self) -> None:
        self.assertEqual(sha256(MANIFEST).hexdigest(), admission.MANIFEST_SHA256)
        manifest = json.loads(MANIFEST)
        bindings = json.loads(
            (ROOT / "tests/fixtures/p1-resource-identity/bindings.json").read_bytes()
        )
        self.assertEqual(manifest["core"], bindings["core"])
        profile = bindings["profile"]
        expected = {key: profile[key] for key in ("series", "resource")}
        expected.update({key: profile["releases"][0][key] for key in ("release", "version")})
        self.assertEqual(manifest["profile"], expected)
        self.assertEqual(manifest["runtime_imports"], [])
        self.assertEqual(manifest["required_layers"], ["structure"])
        self.assertEqual(set(manifest["compatibility"].values()), {"unknown-not-claimed"})
        self.assertEqual(
            tuple((row["path"], row["sha256"]) for row in manifest["members"]), admission._MEMBERS
        )
        for row, name in zip(
            manifest["members"][:2], ("typed-core", "synthetic-profile"), strict=True
        ):
            self.assertEqual(row["resource"], bindings["resources"][name]["id"])
            self.assertEqual(row["root"], bindings["resources"][name]["root"])
            self.assertEqual(row["dialect"], "https://json-schema.org/draft/2019-09/schema")
        self.assertEqual(sha256(PROFILE).hexdigest(), admission._MEMBERS[2][1])

    def test_complete_retained_package(self) -> None:
        root = ROOT / "model/p1-resource-identity"
        result = admission.admit(
            root, "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57"
        )
        self.assertEqual(result.profile_base, PROFILE)
        self.assertEqual(result.typed_core, (root / "typed-core.json").read_bytes())
        self.assertEqual(result.synthetic_profile, (root / "synthetic-profile.json").read_bytes())
        manifest = json.loads(MANIFEST)
        for raw, member, historical in zip(
            (result.typed_core, result.synthetic_profile),
            manifest["members"][:2],
            ("typed-candidate.schema.json", "synthetic-profile.schema.json"),
            strict=True,
        ):
            with self.subTest(resource=member["resource"]):
                schema = json.loads(raw)
                self.assertEqual(schema["$id"], member["resource"])
                self.assertEqual(schema["$schema"], member["dialect"])
                self.assertIn(member["root"], schema["$defs"])
                old = json.loads((ROOT / "model/p1-typed-core" / historical).read_bytes())
                metadata = {"$id", "title", "version"}
                self.assertEqual(
                    {key: value for key, value in schema.items() if key not in metadata},
                    {key: value for key, value in old.items() if key not in metadata},
                )

    def test_low_level_success_returns_immutable_bytes_only(self) -> None:
        result = self.read_specimens()
        self.assertEqual(dataclasses.astuple(result), SPECIMENS)
        for field in dataclasses.fields(result):
            with self.assertRaises(dataclasses.FrozenInstanceError):
                setattr(result, field.name, b"changed")
        (self.package / NAMES[0]).write_bytes(b"later change")
        self.assertEqual(result.typed_core, SPECIMENS[0])

    def test_synthetic_bytes_cannot_pass_public_policy(self) -> None:
        with self.assertRaises(admission.AdmissionError) as caught:
            admission.admit(self.package, admission.MANIFEST_SHA256)
        self.assertEqual(caught.exception.code, "MEMBER_DIGEST_MISMATCH")

    def test_absent_or_malformed_pin_precedes_any_open(self) -> None:
        with patch.object(os, "open") as opened:
            for pin in (None, "", "bad", "A" * 64):
                with (
                    self.subTest(pin=pin),
                    self.assertRaisesRegex(admission.AdmissionError, "MISSING_TRUST_PIN"),
                ):
                    admission.admit(self.package, pin)
            opened.assert_not_called()

    def test_wrong_pin_precedes_member_reads(self) -> None:
        with patch.object(admission, "_read_members") as read:
            with self.assertRaisesRegex(admission.AdmissionError, "MANIFEST_DIGEST_MISMATCH"):
                admission.admit(self.package, "0" * 64)
            read.assert_not_called()

    def test_repinned_mutations_never_read_members(self) -> None:
        mutations = [MANIFEST + b"\n", b"{", b"[]", b'{"contract":1,"contract":2}']
        original = json.loads(MANIFEST)
        for key in original:
            changed = dict(original)
            del changed[key]
            mutations.append(json.dumps(changed).encode())
        for index in range(3):
            for key in original["members"][index]:
                changed = json.loads(MANIFEST)
                changed["members"][index][key] = "../untrusted"
                mutations.append(json.dumps(changed).encode())
        for raw in mutations:
            with self.subTest(raw=raw), patch.object(admission, "_read_members") as read:
                (self.package / "manifest.json").write_bytes(raw)
                with self.assertRaisesRegex(admission.AdmissionError, "UNSUPPORTED_MANIFEST"):
                    admission.admit(self.package, sha256(raw).hexdigest())
                read.assert_not_called()

    def test_member_failures_never_publish_partial_result(self) -> None:
        for name in NAMES:
            path = self.package / name
            for kind in ("missing", "tampered", "oversize", "symlink", "directory", "fifo"):
                with self.subTest(name=name, kind=kind):
                    path.unlink()
                    self.make_bad_entry(path, kind, MEMBER_LIMIT)
                    consumed = []
                    with self.assertRaises(admission.AdmissionError):
                        consumed.append(self.read_specimens())
                    self.assertEqual(consumed, [])
                    if path.is_dir():
                        path.rmdir()
                    elif path.exists() or path.is_symlink():
                        path.unlink()
                    path.write_bytes(SPECIMENS[NAMES.index(name)])

    def make_bad_entry(self, path: Path, kind: str, limit: int) -> None:
        if kind == "tampered":
            path.write_bytes(b"tampered")
        elif kind == "oversize":
            with path.open("wb") as stream:
                stream.truncate(limit + 1)
        elif kind == "symlink":
            path.symlink_to(ROOT / "tests/fixtures/p1-typed-core/profile-base.json")
        elif kind == "directory":
            path.mkdir()
        elif kind == "fifo":
            os.mkfifo(path)

    def test_manifest_file_controls_precede_members(self) -> None:
        path = self.package / "manifest.json"
        for kind in ("missing", "oversize", "symlink", "directory", "fifo"):
            with self.subTest(kind=kind), patch.object(admission, "_read_members") as read:
                path.unlink()
                self.make_bad_entry(path, kind, MANIFEST_LIMIT)
                with self.assertRaises(admission.AdmissionError):
                    admission.admit(self.package, admission.MANIFEST_SHA256)
                read.assert_not_called()
                if path.is_dir():
                    path.rmdir()
                elif path.exists() or path.is_symlink():
                    path.unlink()
                path.write_bytes(MANIFEST)

    def test_root_symlink_and_non_directory_are_rejected(self) -> None:
        link = self.package.parent / "link"
        link.symlink_to(self.package, target_is_directory=True)
        for root in (link, self.package / "manifest.json", self.package / "absent"):
            with (
                self.subTest(root=root),
                self.assertRaisesRegex(admission.AdmissionError, "PACKAGE_UNAVAILABLE"),
            ):
                admission.admit(root, admission.MANIFEST_SHA256)

    def test_rejected_entries_close_owned_descriptors(self) -> None:
        descriptor = os.open(self.package, os.O_RDONLY | os.O_DIRECTORY)
        try:
            (self.package / "not-file").mkdir()
            (self.package / "regular").write_bytes(b"synthetic")
            with patch.object(os, "close", wraps=os.close) as closed:
                for _ in range(3):
                    with self.assertRaisesRegex(admission.AdmissionError, "NOT_REGULAR_FILE"):
                        admission._read_flat(descriptor, "not-file", 100)
                self.assertEqual(closed.call_count, 3)
                for call in closed.call_args_list:
                    with self.assertRaises(OSError):
                        os.fstat(call.args[0])
                closed.reset_mock()
                with (
                    patch.object(os, "fdopen", side_effect=OSError("synthetic open failure")),
                    self.assertRaisesRegex(admission.AdmissionError, "FILE_UNAVAILABLE"),
                ):
                    admission._read_flat(descriptor, "regular", 100)
                closed.assert_called_once()
                with self.assertRaises(OSError):
                    os.fstat(closed.call_args.args[0])
        finally:
            os.close(descriptor)

    def test_flat_path_control_and_size_boundary(self) -> None:
        descriptor = os.open(self.package, os.O_RDONLY | os.O_DIRECTORY)
        try:
            for name in ("", ".", "..", "../escape", "/absolute", "sub/file", "sub\\file", "\0"):
                with (
                    self.subTest(name=name),
                    self.assertRaisesRegex(admission.AdmissionError, "UNSUPPORTED_MEMBER_PATH"),
                ):
                    admission._read_flat(descriptor, name, 10)
            for length in (0, 10, 11):
                (self.package / "boundary").write_bytes(b"x" * length)
                if length <= 10:
                    self.assertEqual(
                        admission._read_flat(descriptor, "boundary", 10), b"x" * length
                    )
                else:
                    with self.assertRaisesRegex(admission.AdmissionError, "FILE_TOO_LARGE"):
                        admission._read_flat(descriptor, "boundary", 10)
            with self.assertRaisesRegex(admission.AdmissionError, "UNSUPPORTED_MEMBER_SET"):
                admission._read_members(descriptor, SYNTHETIC_PINS[:2])
        finally:
            os.close(descriptor)

    def test_architecture_package_selection_and_cross_profile_refusal(self) -> None:
        for folder, model, pin, base_pin, member_pins in (
            (
                "architecture",
                "p1-resource-identity",
                admission.ARCHITECTURE_MANIFEST_SHA256,
                admission.MANIFEST_SHA256,
                admission._ARCHITECTURE_MEMBERS,
            ),
            (
                "architecture-d02-research",
                "p1-explicit-identities",
                admission.ARCHITECTURE_D02_MANIFEST_SHA256,
                admission.EXPLICIT_MANIFEST_SHA256,
                admission._ARCHITECTURE_D02_MEMBERS,
            ),
        ):
            with self.subTest(profile=folder):
                architecture = ROOT / "profiles" / folder
                core = ROOT / "model" / model
                base_manifest = (core / "manifest.json").read_bytes()
                raw = (architecture / "manifest.json").read_bytes()
                self.assertEqual(sha256(raw).hexdigest(), pin)
                manifest = json.loads(raw)
                self.assertEqual(manifest["core"], json.loads(base_manifest)["core"])
                self.assertEqual(manifest["members"][:2], json.loads(base_manifest)["members"][:2])
                self.assertEqual(
                    manifest["profile"]["release"],
                    json.loads((architecture / NAMES[2]).read_bytes())["profile_id"],
                )
                self.assertEqual(set(manifest["compatibility"].values()), {"unknown-not-claimed"})
                self.assertEqual(
                    tuple((row["path"], row["sha256"]) for row in manifest["members"]),
                    member_pins,
                )
                manifest_path = self.package / "manifest.json"
                manifest_path.write_bytes(raw)
                for name in NAMES[:2]:
                    (self.package / name).write_bytes((core / name).read_bytes())
                profile = (architecture / NAMES[2]).read_bytes()
                profile_path = self.package / NAMES[2]
                profile_path.write_bytes(profile)
                self.assertEqual(admission.admit(self.package, pin).profile_base, profile)
                with self.assertRaisesRegex(admission.AdmissionError, "MANIFEST_DIGEST_MISMATCH"):
                    admission.admit(self.package, base_pin)
                profile_path.write_bytes(PROFILE)
                with self.assertRaisesRegex(admission.AdmissionError, "MEMBER_DIGEST_MISMATCH"):
                    admission.admit(self.package, pin)
                manifest_path.write_bytes(base_manifest)
                profile_path.write_bytes(profile)
                with self.assertRaisesRegex(admission.AdmissionError, "MEMBER_DIGEST_MISMATCH"):
                    admission.admit(self.package, base_pin)
                manifest_path.write_bytes(raw)
                profile_path.write_bytes(profile)
                other_folder = (
                    "architecture-d02-research" if folder == "architecture" else "architecture"
                )
                other_profile = (ROOT / "profiles" / other_folder / NAMES[2]).read_bytes()
                profile_path.write_bytes(other_profile)
                with self.assertRaisesRegex(admission.AdmissionError, "MEMBER_DIGEST_MISMATCH"):
                    admission.admit(self.package, pin)

    def test_explicit_revision_exact_policy(self) -> None:
        explicit = ROOT / "model/p1-explicit-identities"
        retained = ROOT / "model/p1-resource-identity"
        raw = (explicit / "manifest.json").read_bytes()
        manifest_pin = admission.EXPLICIT_MANIFEST_SHA256
        self.assertEqual(sha256(raw).hexdigest(), manifest_pin)
        manifest = json.loads(raw)
        expected = json.loads(MANIFEST)
        expected["core"]["release"] = "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.2"
        expected["core"]["version"] = "0.1.0-typed-candidate.2"
        for section, name in (("core", "typed-core"), ("profile", "synthetic-profile")):
            expected[section]["resource"] = (
                f"urn:kmm:research:resource:{name}:0.1.0-resource-candidate.2"
            )
        for i, section in enumerate(("core", "profile", "profile")):
            expected["members"][i]["resource"] = expected[section]["resource"]
        for i, (name, pin) in enumerate(admission._EXPLICIT_MEMBERS[:2]):
            expected["members"][i]["sha256"] = pin
            current = (explicit / name).read_bytes()
            self.assertEqual(sha256(current).hexdigest(), pin)
            schema = json.loads(current)
            old_schema = json.loads((retained / name).read_bytes())
            for key in ("$id", "title", "version"):
                old_schema[key] = schema[key]
            old_schema["$defs"]["TypedCandidateId"]["enum"] = [expected["core"]["release"]]
            old_schema["$defs"]["TypedCandidateVersion"]["enum"] = [expected["core"]["version"]]
            self.assertEqual(schema, old_schema)
            self.assertEqual(schema["$id"], expected["members"][i]["resource"])
            self.assertEqual(schema["$schema"], expected["members"][i]["dialect"])
            self.assertEqual(schema["version"], "0.1.0-resource-candidate.2")
            self.assertIn(expected["members"][i]["root"], schema["$defs"])
        self.assertEqual(manifest, expected)
        self.assertFalse((explicit / NAMES[2]).exists())

    def test_explicit_revision_cross_version_refusals(self) -> None:
        explicit = ROOT / "model/p1-explicit-identities"
        retained = ROOT / "model/p1-resource-identity"
        architecture = ROOT / "profiles/architecture"
        raw = (explicit / "manifest.json").read_bytes()
        manifest_pin = admission.EXPLICIT_MANIFEST_SHA256
        manifest_path = self.package / "manifest.json"
        new_members = [(explicit / name).read_bytes() for name in NAMES[:2]] + [PROFILE]
        old_members = [(retained / name).read_bytes() for name in NAMES]
        versions = (
            (raw, manifest_pin, new_members),
            (MANIFEST, admission.MANIFEST_SHA256, old_members),
        )
        for (envelope, pin, members), (_, other_pin, other_members) in (
            versions,
            versions[::-1],
        ):
            manifest_path.write_bytes(envelope)
            for name, value in zip(NAMES, members, strict=True):
                (self.package / name).write_bytes(value)
            self.assertEqual(
                admission.admit(self.package, pin), admission.AdmittedPackage(*members)
            )
            with self.assertRaisesRegex(admission.AdmissionError, "MANIFEST_DIGEST_MISMATCH"):
                admission.admit(self.package, other_pin)
            repinned = envelope + b"\n"
            manifest_path.write_bytes(repinned)
            with self.assertRaisesRegex(admission.AdmissionError, "UNSUPPORTED_MANIFEST"):
                admission.admit(self.package, sha256(repinned).hexdigest())
            manifest_path.write_bytes(envelope)
            for i, name in enumerate(NAMES[:2]):
                path = self.package / name
                path.write_bytes(other_members[i])
                with self.assertRaises(admission.AdmissionError) as refusal:
                    admission.admit(self.package, pin)
                self.assertEqual(refusal.exception.code, "MEMBER_DIGEST_MISMATCH")
                self.assertEqual(refusal.exception.entry, name)
                path.write_bytes(members[i])

        manifest_path.write_bytes(raw)
        for name, value in zip(NAMES, new_members, strict=True):
            (self.package / name).write_bytes(value)
        (self.package / NAMES[2]).write_bytes((architecture / NAMES[2]).read_bytes())
        with self.assertRaisesRegex(admission.AdmissionError, "MEMBER_DIGEST_MISMATCH"):
            admission.admit(self.package, manifest_pin)
