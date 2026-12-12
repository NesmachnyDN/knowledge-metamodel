"""Opt-in native LinkML URI and structural qualification; no publication."""

import copy
import importlib
import json
import sys
from hashlib import sha256
from importlib.metadata import version
from pathlib import Path
from typing import Any

from tests.check_p1_core_linkml import generate, validator
from tests.check_p1_resource_identity import inputs, shape, verify_vectors
from tests.test_p1_explicit_identities import (
    FROZEN,
    MODEL,
    RELEASE,
    RESOURCE_VERSION,
    ROOT,
    VERSION,
    reservations,
    yaml_model,
)


def effective_uri(view: Any, kind: str, declaration: str) -> str:
    if kind == "class":
        return str(view.get_uri(view.get_class(declaration), expand=True))
    owner, name = declaration.split(".")
    if kind == "slot":
        return str(view.get_uri(view.induced_slot(name, owner), expand=True))
    assert kind == "enum-meaning"
    return str(view.expand_curie(view.get_enum(owner).permissible_values[name].meaning))


def verify_uris(view: Any, core: Any) -> None:
    expected = {row["declaration"]: row["reserved_id"] for row in reservations()}
    received = {
        row["declaration"]: effective_uri(view, row["kind"], row["declaration"])
        for row in reservations()
    }
    assert received == expected
    assert len(set(received.values())) == 26
    prefix = core["prefixes"]["candidate"]
    old = {}
    for cls, definition in core["classes"].items():
        old[cls] = effective_uri(view, "class", cls)
        assert old[cls] == definition["class_uri"].replace("candidate:", prefix, 1)
        for slot, node in definition["attributes"].items():
            declaration = f"{cls}.{slot}"
            old[declaration] = effective_uri(view, "slot", declaration)
            assert old[declaration] == node["slot_uri"].replace("candidate:", prefix, 1)
    for enum, node in core["enums"].items():
        for symbol, entry in node["permissible_values"].items():
            declaration = f"{enum}.{symbol}"
            old[declaration] = effective_uri(view, "enum-meaning", declaration)
            assert old[declaration] == entry["meaning"].replace("candidate:", prefix, 1)
    assert len(set(old.values())) == 36
    assert not set(old.values()) & set(received.values())
    assert effective_uri(view, "slot", "TypedEmbeddedCore.core_version") == old["Core.core_version"]


def binding() -> Any:
    path = ROOT / "tests/fixtures/p1-resource-identity/bindings.json"
    data = json.loads(path.read_bytes())
    data["core"]["release"] = RELEASE
    data["core"]["version"] = VERSION
    for name, resource in data["resources"].items():
        resource["id"] = f"urn:kmm:research:resource:{name}:{RESOURCE_VERSION}"
    return data


def qualify_schemas(directory: Path, data: Any) -> dict[str, Any]:
    checks = {}
    for name, resource in data["resources"].items():
        source = MODEL / f"{name}.yaml"
        first = generate(source, resource["root"])
        assert first == generate(source, resource["root"]), name
        schema = json.loads(first)
        assert schema["$id"] == resource["id"]
        assert schema["$schema"] == "https://json-schema.org/draft/2019-09/schema"
        assert schema["version"] == RESOURCE_VERSION
        historical = json.loads((FROZEN / f"{name}.json").read_bytes())
        expected = copy.deepcopy(historical)
        expected["$defs"]["TypedCandidateId"]["enum"] = [RELEASE]
        expected["$defs"]["TypedCandidateVersion"]["enum"] = [VERSION]
        assert shape(schema) == shape(expected), name
        checks[name] = validator(schema)
        (directory / f"{name}.json").write_bytes(first)
        print(name, "two identical generations", sha256(first).hexdigest())
    return checks


def verify_cross_refusal(data: Any, checks: Any) -> None:
    candidate = inputs(data)["core"]
    historical = json.loads((FROZEN / "typed-core.json").read_bytes())
    old_check = validator(historical)
    new_check = checks["typed-core"]
    old_candidate = copy.deepcopy(candidate)
    old_candidate["candidate_id"] = "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.1"
    old_candidate["candidate_version"] = "0.1.0-typed-candidate.1"
    assert old_check.is_valid(old_candidate)
    assert new_check.is_valid(candidate)
    assert not old_check.is_valid(candidate)
    assert not new_check.is_valid(old_candidate)
    print("Both exact typed releases accepted only by their own structural resource")


def main() -> None:
    assert len(sys.argv) == 2, "Pass a fresh output directory"
    assert sys.version_info[:2] == (3, 12)
    for name, expected in (
        ("linkml", "1.12.0"),
        ("linkml-runtime", "1.12.1"),
        ("jsonschema", "4.26.0"),
    ):
        assert version(name) == expected
    view = importlib.import_module("linkml_runtime.utils.schemaview").SchemaView
    core = yaml_model(ROOT / "model/p1-core/core.yaml")
    for resource in ("typed-core", "synthetic-profile"):
        verify_uris(view(str(MODEL / f"{resource}.yaml")), core)
    print(
        "26/26 explicit identities; 36/36 historical Core identities and inherited slot preserved in both wrappers"
    )
    out = Path(sys.argv[1]).resolve()
    out.mkdir()
    data = binding()
    checks = qualify_schemas(out, data)
    verify_vectors(data, checks)
    verify_cross_refusal(data, checks)
    print("9/9 fixed structural outcomes; 2/2 cross-release refusals")


if __name__ == "__main__":
    main()
