"""Standalone synthetic Core consumer. Runs with only explicit validator imports."""

import importlib
import importlib.metadata
import importlib.util
import json
import re
import sys
from hashlib import sha256
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
HEX = re.compile(r"[0-9a-f]{64}")
DIALECT = "https://json-schema.org/draft/2019-09/schema"
RELEASE = "urn:kmm:research:artifact:core:0.1.0-candidate.1"
METADATA = {"title", "description", "version", "metamodel_version"}
TOP_ONLY = {"$id", "$schema", "$defs"}
RESOURCE_BOUNDARIES = TOP_ONLY | {"$anchor", "$recursiveAnchor", "$dynamicAnchor"}
TOKENS = {"$ref", "$recursiveRef", "$dynamicRef"}
Trace = tuple[str, int, int, list[str] | None]


def digest(value: bytes) -> str:
    return sha256(value).hexdigest()


def ispin(value: object) -> bool:
    return isinstance(value, str) and HEX.fullmatch(value) is not None


def projection(obj: dict[str, Any], exclude: set[str]) -> str:
    return json.dumps({k: v for k, v in obj.items() if k not in exclude}, sort_keys=True)


def reference_failure(key: str, value: object, definitions: dict[str, Any]) -> str | None:
    if key in RESOURCE_BOUNDARIES:
        return "UNSUPPORTED_SCHEMA_RESOURCE"
    if key not in TOKENS:
        return None
    if not isinstance(value, str) or not value.startswith("#"):
        return "NONLOCAL_SCHEMA_REFERENCE"
    ref = re.fullmatch(r"#/\$defs/([A-Za-z][A-Za-z0-9_]*)", value)
    if key != "$ref" or ref is None:
        return "UNSUPPORTED_SCHEMA_REFERENCE"
    return None if isinstance(definitions.get(ref[1]), dict) else "UNRESOLVED_SCHEMA_REFERENCE"


def preflight(schema: dict[str, Any]) -> str | None:
    defs = schema["$defs"]
    root = defs.get("Core")
    if not isinstance(root, dict) or projection(schema, METADATA | TOP_ONLY) != projection(
        root, METADATA
    ):
        return "SCHEMA_ROOT_MISMATCH"
    pending = [{k: v for k, v in schema.items() if k not in TOP_ONLY}, *defs.values()]
    while pending:
        node = pending.pop()
        if isinstance(node, list):
            pending.extend(node)
        if isinstance(node, dict):
            for key, value in node.items():
                if failure := reference_failure(key, value, defs):
                    return failure
                pending.append(value)
    return None


def reject_manifest(manifest: dict[str, Any]) -> str | None:
    if (
        manifest.get("status") != "synthetic-research-only"
        or manifest.get("contract") != "test-only-v1"
        or manifest.get("compatibility") != "unknown-not-claimed"
    ):
        return "UNSUPPORTED_FIXTURE_ENVELOPE"
    member = manifest["member"]
    if not ispin(member.get("sha256")):
        return "MISSING_MEMBER_PIN"
    expected: tuple[tuple[object, object, str], ...] = (
        (
            manifest["core_id"],
            "urn:example:kmm:synthetic-pin-test:core",
            "UNSUPPORTED_CORE_IDENTITY",
        ),
        (manifest["core_release"], RELEASE, "UNSUPPORTED_CORE_RELEASE"),
        (member["dialect"], DIALECT, "UNSUPPORTED_DIALECT"),
        (member["root"], "Core", "UNSUPPORTED_ROOT"),
        (manifest["runtime_imports"], [], "UNSUPPORTED_IMPORT_CLOSURE"),
        (manifest["required_layers"], ["structure"], "UNSUPPORTED_VALIDATION_LAYERS"),
        (member["path"], "core.schema.json", "UNSUPPORTED_MEMBER_PATH"),
    )
    return next((code for actual, wanted, code in expected if actual != wanted), None)


def evaluate(schema: dict[str, Any], payload: Any, include_diagnostic: bool) -> Trace:
    validator = importlib.import_module("jsonschema").Draft201909Validator
    schema_error = importlib.import_module("jsonschema.exceptions").SchemaError
    unresolved = importlib.import_module("referencing.exceptions").Unresolvable
    try:
        validator.check_schema(schema)
    except schema_error:
        return "SCHEMA_INVALID", 1, 0, None
    try:
        registry = importlib.import_module("referencing").Registry()
        errors = list(validator(schema, registry=registry).iter_errors(payload))
    except unresolved:
        return "UNRESOLVED_SCHEMA_REFERENCE", 1, 1, None
    if not errors:
        return "ACCEPT", 1, 1, None
    diagnostic = None
    if include_diagnostic:
        (error,) = errors
        path = "/" + "/".join(str(part) for part in error.absolute_path)
        diagnostic = [error.validator, path]
    return "STRUCTURAL_REJECT", 1, 1, diagnostic


def admitted_member(path: Path, manifest: dict[str, Any], payload: Any, diagnostic: bool) -> Trace:
    member = manifest["member"]
    try:
        raw = (path / member["path"]).read_bytes()
    except FileNotFoundError:
        return "MEMBER_UNAVAILABLE", 1, 0, None
    if digest(raw) != member["sha256"]:
        return "MEMBER_DIGEST_MISMATCH", 1, 0, None
    schema = json.loads(raw)
    if schema["$schema"] != member["dialect"]:
        return "SCHEMA_DIALECT_MISMATCH", 1, 0, None
    if schema["$id"] != manifest["core_release"]:
        return "SCHEMA_ID_MISMATCH", 1, 0, None
    if failure := preflight(schema):
        return failure, 1, 0, None
    return evaluate(schema, payload, diagnostic)


def consume(name: str) -> Trace:
    package = ROOT / "cases" / name
    trust = json.loads((ROOT / "trust" / f"{name}.json").read_bytes())
    pin = trust["manifest_sha256"]
    if not ispin(pin):
        return "MISSING_TRUST_PIN", 0, 0, None
    manifest_bytes = (package / "manifest.json").read_bytes()
    if digest(manifest_bytes) != pin:
        return "MANIFEST_DIGEST_MISMATCH", 0, 0, None
    manifest = json.loads(manifest_bytes)
    if failure := reject_manifest(manifest):
        return failure, 0, 0, None
    return admitted_member(package, manifest, trust["payload"], name.startswith("struct-"))


if __name__ == "__main__":
    sys.path.insert(0, sys.argv[1])
    if importlib.metadata.version("jsonschema") != "4.26.0":
        raise SystemExit("P0 jsonschema 4.26.0 required")
    if any(importlib.util.find_spec(module) is not None for module in ("linkml", "tools")):
        raise SystemExit("Unexpected producer or LinkML import path")
    names = json.loads((ROOT / "case-names.json").read_bytes())
    print(json.dumps({name: consume(name) for name in names}, sort_keys=True))
