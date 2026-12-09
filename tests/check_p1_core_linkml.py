"""Opt-in conformance with isolated hash-locked P0 Python dependencies."""

import copy
import importlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "model" / "p1-core"
FIXTURES = ROOT / "tests" / "fixtures" / "p1-core"


def load(path: Path) -> Any:
    return json.loads(path.read_bytes())


def execute(*command: str) -> bytes:
    return subprocess.run(command, cwd=ROOT, check=True, capture_output=True).stdout


def tool(name: str) -> str:
    return str(Path(sys.executable).parent / name)


def generate(path: Path, root: str) -> bytes:
    return execute(
        tool("gen-json-schema"), "--top-class", root, "--closed", "--no-include-null", str(path)
    )


def verify_artifact() -> None:
    raw = generate(MODEL / "core.yaml", "Core")
    normalized = subprocess.run(
        [str(ROOT / "node_modules" / ".bin" / "prettier"), "--parser", "json"],
        cwd=ROOT,
        input=raw,
        check=True,
        capture_output=True,
    ).stdout
    assert normalized == (MODEL / "core.schema.json").read_bytes()


def validator(schema: Any) -> Any:
    jsonschema = importlib.import_module("jsonschema")
    cls = jsonschema.Draft201909Validator
    cls.check_schema(schema)
    return cls(schema)


def verify_structure() -> None:
    check = validator(load(MODEL / "core.schema.json"))
    base = load(FIXTURES / "candidate-positive.json")
    check.validate(base)
    optional = copy.deepcopy(base)
    del optional["source_revisions"][0]["sha256"]
    check.validate(optional)
    expected_keywords = (
        "required",
        "required",
        "pattern",
        "enum",
        "type",
        "minimum",
        "enum",
        "additionalProperties",
    )
    cases = [row for row in load(FIXTURES / "negative-cases.json") if row["layer"] == "structure"]
    for row, keyword in zip(cases, expected_keywords, strict=True):
        candidate = copy.deepcopy(base)
        (operation,) = row["patch"]
        *path, key = operation["path"].split("/")[1:]
        node = candidate
        for part in path:
            node = node[int(part)] if isinstance(node, list) else node[part]
        if operation["op"] == "remove":
            del node[key]
        else:
            node[key] = operation["value"]
        expected_path = path if keyword in {"required", "additionalProperties"} else [*path, key]
        (error,) = check.iter_errors(candidate)
        assert [str(part) for part in error.absolute_path] == expected_path, row["id"]
        assert error.validator == keyword, row["id"]
        if keyword in {"required", "additionalProperties"}:
            assert repr(key) in error.message
    for row in load(FIXTURES / "digest-regressions.json"):
        candidate = copy.deepcopy(base)
        candidate["source_revisions"][0]["sha256"] = row["value"]
        (error,) = check.iter_errors(candidate)
        assert list(error.absolute_path) == ["source_revisions", 0, "sha256"], row["id"]
        assert error.validator == row["keyword"], row["id"]
    print("Python Draft 2019-09: 2 positive controls, 8 frozen rejects, 5 digest regressions.")


def variant(model: Any, work: Path, version: str, field: str, changed: bool) -> tuple[str, Any]:
    # Isolate the actual Locator class and meanings: converter evidence here is
    # not proof that the full structural core can be projected losslessly.
    locator = copy.deepcopy(model["classes"]["Locator"])
    original_slot = locator["attributes"].pop("kind")
    if changed:
        original_slot["slot_uri"] = "candidate:changed-test-meaning"
    locator["attributes"][field] = original_slot
    candidate = {
        **model,
        "id": f"urn:kmm:research:rename:{version}",
        "version": version,
        "classes": {"Locator": locator},
        "enums": {"LocatorKind": model["enums"]["LocatorKind"]},
    }
    source = work / f"{version}.yaml"
    # JSON is a valid serialization of this subset of YAML.
    source.write_text(json.dumps(candidate), encoding="utf-8")
    check = validator(json.loads(generate(source, "Locator")))
    payload = {"start": 0, "end": 2, field: "utf8-byte-range"}
    check.validate(payload)
    other = "category" if field == "kind" else "kind"
    assert not check.is_valid({"start": 0, "end": 2, other: "utf8-byte-range"})
    data = source.with_suffix(".json")
    data.write_text(json.dumps(payload), encoding="utf-8")
    rdf = source.with_suffix(".ttl")
    execute(
        tool("linkml-convert"),
        "-s",
        str(source),
        "-C",
        "Locator",
        "-t",
        "ttl",
        "-o",
        str(rdf),
        str(data),
    )
    graph = importlib.import_module("rdflib").Graph().parse(rdf)
    return candidate["id"], graph


def verify_semantic_identity() -> None:
    model = importlib.import_module("yaml").safe_load((MODEL / "core.yaml").read_bytes())
    all_ids = []
    for cls in model["classes"].values():
        all_ids.append(cls["class_uri"])
        all_ids.extend(attr["slot_uri"] for attr in cls["attributes"].values())
    for enum in model["enums"].values():
        all_ids.extend(value["meaning"] for value in enum["permissible_values"].values())
    assert len(all_ids) == len(set(all_ids))
    assert all(value.startswith("candidate:") for value in all_ids)
    assert ":" not in model["prefixes"]["candidate"].removeprefix("urn:kmm:research:element:")
    with tempfile.TemporaryDirectory() as directory:
        work = Path(directory)
        before, renamed, changed = [
            variant(model, work, version, field, changed)
            for version, field, changed in (
                ("0.1.0", "kind", False),
                ("0.2.0", "category", False),
                ("0.3.0", "category", True),
            )
        ]
    isomorphic = importlib.import_module("rdflib.compare").isomorphic
    assert before[0] != renamed[0] != changed[0]
    assert isomorphic(before[1], renamed[1]) and not isomorphic(renamed[1], changed[1])
    print("R6a: wire spelling changes; same-ID graph remains equal, changed-ID graph differs.")


if __name__ == "__main__":
    verify_artifact()
    verify_structure()
    verify_semantic_identity()
