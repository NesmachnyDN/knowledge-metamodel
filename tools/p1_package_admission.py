"""P1.9a frozen research package byte admission; no semantic validation."""

import os
import stat
from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path

from tools.p1_local_pin import HEX_DIGEST, MANIFEST_FILE, MANIFEST_LIMIT, MEMBER_LIMIT

MANIFEST_SHA256 = "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57"
_MEMBERS = (
    ("typed-core.json", "5b7ecb9162b8c9e02154a2dc481738fc69dc901b4e46b58b1226c2ae79ce0ce1"),
    ("synthetic-profile.json", "8a0eb2dc98d057f4b3d31bebb06b72685a14994373c9b4de2a8cb82057959b21"),
    ("profile-base.json", "27450ad8aceb64f90bcb3e4032b2bbbe0b3ed61d6382ee2166ff18d8f39e0242"),
)


ARCHITECTURE_MANIFEST_SHA256 = "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8"
_ARCHITECTURE_MEMBERS = (
    *_MEMBERS[:2],
    ("profile-base.json", "4f1a1aa57de9b32373e88731015306c4a18ee7f94cd30db8b4fbad8bd0f871ba"),
)
EXPLICIT_MANIFEST_SHA256 = "c269c20bb47c5ddde2dedb3bff8e8ff28b338ccdb72c46b0fa7ed6ea6760cfc0"
_EXPLICIT_MEMBERS = (
    ("typed-core.json", "4d363d9d934473dc587feb6c0a9324221324effb68f69e8b8b276c05cf534830"),
    ("synthetic-profile.json", "97edb90b04dad94add15cb4c0b003ac09616680f32be78442de44a2177438039"),
    _MEMBERS[2],
)
ARCHITECTURE_D02_MANIFEST_SHA256 = (
    "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46"
)
_ARCHITECTURE_D02_MEMBERS = (
    *_EXPLICIT_MEMBERS[:2],
    ("profile-base.json", "ec4da458d98b7d549447070729db63499aa3d30ea49d780dc2cfd215579a7f93"),
)
_SUPPORTED = {
    ARCHITECTURE_D02_MANIFEST_SHA256: _ARCHITECTURE_D02_MEMBERS,
    MANIFEST_SHA256: _MEMBERS,
    ARCHITECTURE_MANIFEST_SHA256: _ARCHITECTURE_MEMBERS,
    EXPLICIT_MANIFEST_SHA256: _EXPLICIT_MEMBERS,
}


class AdmissionError(ValueError):
    """Explicit failure code and offending entry, without partial member bytes."""

    def __init__(self, code: str, entry: str) -> None:
        self.code = code
        self.entry = entry
        super().__init__(f"{code}: {entry}")


@dataclass(frozen=True, slots=True)
class AdmittedPackage:
    typed_core: bytes
    synthetic_profile: bytes
    profile_base: bytes


def _read_flat(directory: int, name: str, limit: int) -> bytes:
    """Read an opened regular file without following links or blocking on FIFOs."""
    if not name or name in {".", ".."} or "/" in name or "\\" in name or "\0" in name:
        raise AdmissionError("UNSUPPORTED_MEMBER_PATH", name)
    try:
        descriptor = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
        try:
            info = os.fstat(descriptor)
            if not stat.S_ISREG(info.st_mode):
                raise AdmissionError("NOT_REGULAR_FILE", name)
            if info.st_size > limit:
                raise AdmissionError("FILE_TOO_LARGE", name)
            with os.fdopen(descriptor, "rb", closefd=False) as stream:
                raw = stream.read(limit + 1)
        finally:
            os.close(descriptor)
    except OSError as error:
        raise AdmissionError("FILE_UNAVAILABLE", name) from error
    if len(raw) > limit:
        raise AdmissionError("FILE_TOO_LARGE", name)
    return raw


def _read_members(directory: int, pins: tuple[tuple[str, str], ...]) -> AdmittedPackage:
    """Private mechanism: synthetic pins in unit tests confer no public policy override."""
    if tuple(name for name, _ in pins) != tuple(name for name, _ in _MEMBERS):
        raise AdmissionError("UNSUPPORTED_MEMBER_SET", "members")
    members = []
    for name, digest in pins:
        raw = _read_flat(directory, name, MEMBER_LIMIT)
        if sha256(raw).hexdigest() != digest:
            raise AdmissionError("MEMBER_DIGEST_MISMATCH", name)
        members.append(raw)
    return AdmittedPackage(*members)


def admit(package: Path, trusted_manifest_sha256: str | None) -> AdmittedPackage:
    """Return all three pinned byte strings or raise AdmissionError.

    The caller must trust the directory's parent path (including its ancestors).
    POSIX no-follow directory-relative opens protect the package root and entries;
    there is no portable fallback that weakens these checks. No parser, consumer,
    validator, resolver, or issuer authentication is invoked.
    """
    if not isinstance(trusted_manifest_sha256, str) or not HEX_DIGEST.fullmatch(
        trusted_manifest_sha256
    ):
        raise AdmissionError("MISSING_TRUST_PIN", MANIFEST_FILE)
    if not all(hasattr(os, flag) for flag in ("O_NOFOLLOW", "O_DIRECTORY", "O_NONBLOCK")):
        raise AdmissionError("UNSUPPORTED_PLATFORM", "package")
    try:
        directory = os.open(package, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    except OSError as error:
        raise AdmissionError("PACKAGE_UNAVAILABLE", "package") from error
    try:
        raw = _read_flat(directory, MANIFEST_FILE, MANIFEST_LIMIT)
        digest = sha256(raw).hexdigest()
        if digest != trusted_manifest_sha256:
            raise AdmissionError("MANIFEST_DIGEST_MISMATCH", MANIFEST_FILE)
        pins = _SUPPORTED.get(digest)
        if pins is None:
            raise AdmissionError("UNSUPPORTED_MANIFEST", MANIFEST_FILE)
        # Each supported digest admits one serialization only, including whitespace.
        # No untrusted JSON parsing or manifest-derived path interpretation is needed.
        return _read_members(directory, pins)
    finally:
        os.close(directory)
