"""Nonnormative single-member admission witness for a synthetic local package."""

import json
import re
from collections.abc import Callable
from hashlib import sha256
from pathlib import Path
from typing import Any

CORE_ID = "urn:example:kmm:synthetic-pin-test:core"
CORE_RELEASE = "urn:kmm:research:artifact:core:0.1.0-candidate.1"
DIALECT = "https://json-schema.org/draft/2019-09/schema"
ROOT = "Core"
SCHEMA_FILE = "core.schema.json"
MANIFEST_FILE = "manifest.json"
HEX_DIGEST = re.compile(r"[0-9a-f]{64}")
MANIFEST_LIMIT = 64 * 1024
MEMBER_LIMIT = 1024 * 1024


def _is_digest(value: object) -> bool:
    return isinstance(value, str) and HEX_DIGEST.fullmatch(value) is not None


def _read_local(path: Path, limit: int) -> bytes | None:
    try:
        # This witness uses a caller-controlled synthetic directory, not arbitrary package paths.
        if path.is_symlink() or not path.is_file():
            return None
        with path.open("rb") as stream:
            data = stream.read(limit + 1)
    except OSError:
        return None
    return data if len(data) <= limit else None


def _json_object(raw: bytes) -> dict[str, Any] | None:
    try:
        item = json.loads(raw.decode("utf-8"))
    except (ValueError, RecursionError):
        return None
    return item if isinstance(item, dict) else None


def _manifest_failure(manifest: dict[str, Any]) -> str | None:
    member = manifest.get("member")
    if not isinstance(member, dict):
        return "MANIFEST_INVALID"
    if (
        manifest.get("status") != "synthetic-research-only"
        or manifest.get("contract") != "test-only-v1"
        or manifest.get("compatibility") != "unknown-not-claimed"
    ):
        return "MANIFEST_INVALID"
    if not _is_digest(member.get("sha256")):
        return "MISSING_MEMBER_PIN"
    checks: tuple[tuple[object, object, str], ...] = (
        (manifest.get("core_id"), CORE_ID, "UNSUPPORTED_CORE_IDENTITY"),
        (manifest.get("core_release"), CORE_RELEASE, "UNSUPPORTED_CORE_RELEASE"),
        (member.get("dialect"), DIALECT, "UNSUPPORTED_DIALECT"),
        (member.get("root"), ROOT, "UNSUPPORTED_ROOT"),
        (manifest.get("runtime_imports"), [], "UNSUPPORTED_IMPORT_CLOSURE"),
        (manifest.get("required_layers"), ["structure"], "UNSUPPORTED_VALIDATION_LAYERS"),
        (member.get("path"), SCHEMA_FILE, "UNSUPPORTED_MEMBER_PATH"),
    )
    return next((reason for found, wanted, reason in checks if found != wanted), None)


def _contains_nonlocal_reference(schema: dict[str, Any]) -> bool:
    pending: list[Any] = [schema]
    while pending:
        item = pending.pop()
        if isinstance(item, list):
            pending.extend(item)
        elif isinstance(item, dict):
            for key, value in item.items():
                if key in {"$ref", "$recursiveRef", "$dynamicRef"} and (
                    not isinstance(value, str) or not value.startswith("#")
                ):
                    return True
                pending.append(value)
    return False


def _schema_failure(schema: dict[str, Any]) -> str | None:
    if schema.get("$schema") != DIALECT:
        return "SCHEMA_DIALECT_MISMATCH"
    if schema.get("$id") != CORE_RELEASE:
        return "SCHEMA_ID_MISMATCH"
    if _contains_nonlocal_reference(schema):
        return "NONLOCAL_SCHEMA_REFERENCE"
    definitions = schema.get("$defs")
    root = definitions.get(ROOT) if isinstance(definitions, dict) else None
    invariants = ("properties", "required", "type", "additionalProperties")
    if not isinstance(root, dict) or any(
        field not in schema or schema[field] != root.get(field) for field in invariants
    ):
        return "SCHEMA_ROOT_MISMATCH"
    return None


def _admitted_member(
    package: Path,
    digest: str,
    consume: Callable[[dict[str, Any]], bool],
    observe: Callable[[str], None],
) -> str:
    observe("READ_MEMBER")
    raw = _read_local(package / SCHEMA_FILE, MEMBER_LIMIT)
    if raw is None:
        return "MEMBER_UNAVAILABLE"
    if sha256(raw).hexdigest() != digest:
        return "MEMBER_DIGEST_MISMATCH"
    schema = _json_object(raw)
    if schema is None:
        return "SCHEMA_INVALID"
    failure = _schema_failure(schema)
    if failure:
        return failure
    observe("CONSUME_SCHEMA")
    return "ACCEPT" if consume(schema) else "STRUCTURAL_REJECT"


def verify(
    package: Path,
    trusted_manifest_sha256: str | None,
    consume: Callable[[dict[str, Any]], bool],
    observe: Callable[[str], None],
) -> str:
    """Authenticate neither owner nor semantics; enforce caller-supplied exact pins."""
    if not _is_digest(trusted_manifest_sha256):
        return "MISSING_TRUST_PIN"
    raw = _read_local(package / MANIFEST_FILE, MANIFEST_LIMIT)
    if raw is None:
        return "MANIFEST_UNAVAILABLE"
    if sha256(raw).hexdigest() != trusted_manifest_sha256:
        return "MANIFEST_DIGEST_MISMATCH"
    manifest = _json_object(raw)
    if manifest is None:
        return "MANIFEST_INVALID"
    failure = _manifest_failure(manifest)
    if failure:
        return failure
    return _admitted_member(package, manifest["member"]["sha256"], consume, observe)
