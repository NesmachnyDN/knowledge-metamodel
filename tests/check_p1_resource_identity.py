"""Opt-in locked generation and independent Python structural vectors."""

import copy
import hashlib
import importlib
import json
import subprocess
import sys
from importlib.metadata import version
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / "tests" / "fixtures"
MODEL = ROOT / "model" / "p1-resource-identity"


def read(path: Path) -> Any:
    return json.loads(path.read_bytes())


def generate(name: str, root: str) -> bytes:
    raw = subprocess.check_output(
        [
            str(Path(sys.executable).parent / "gen-json-schema"),
            "--top-class",
            root,
            "--closed",
            "--no-include-null",
            str(MODEL / f"{name}.yaml"),
        ],
        cwd=ROOT,
    )
    return subprocess.run(
        [str(ROOT / "node_modules/.bin/prettier"), "--parser", "json"],
        input=raw,
        check=True,
        capture_output=True,
        cwd=ROOT,
    ).stdout


def shape(schema: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in schema.items() if key not in {"$id", "title", "version"}}


def inputs(binding: Any) -> dict[str, Any]:
    typed = FIXTURES / "p1-typed-core"
    return {
        "core": {
            "candidate_id": binding["core"]["release"],
            "candidate_version": binding["core"]["version"],
            "bundle": read(FIXTURES / "p1-core/candidate-positive.json"),
            "property_values": read(typed / "authority.json")["typed_history"],
        },
        "base": read(typed / "profile-base.json"),
        "extension": read(typed / "profile-extension.json"),
    }


def payload(base: Any, changes: list[dict[str, Any]]) -> Any:
    data = copy.deepcopy(base)
    for change in changes:
        assert change["op"] == "replace"
        *parts, key = change["path"].split("/")[1:]
        node = data
        for part in parts:
            node = node[int(part)] if isinstance(node, list) else node[part]
        node[key] = change["value"]
    return data


def qualify(directory: Path, binding: Any) -> dict[str, Any]:
    validator = importlib.import_module("jsonschema").Draft201909Validator
    checks = {}
    for name, resource in binding["resources"].items():
        raw = generate(name, resource["root"])
        assert raw == generate(name, resource["root"]), name
        schema = json.loads(raw)
        assert schema["$id"] == resource["id"], name
        assert schema["$schema"] == "https://json-schema.org/draft/2019-09/schema"
        assert shape(schema) == shape(read(ROOT / resource["historical"])), name
        validator.check_schema(schema)
        checks[name] = validator(schema)
        (directory / f"{name}.json").write_bytes(raw)
        print(
            f"{name}: two identical generations; historical shape preserved; SHA-256 {hashlib.sha256(raw).hexdigest()}"
        )
    return checks


def verify_vectors(binding: Any, checks: dict[str, Any]) -> None:
    data = inputs(binding)
    for row in binding["vectors"]:
        errors = list(
            checks[row["resource"]].iter_errors(payload(data[row["input"]], row.get("patch", [])))
        )
        assert (not errors) == row["valid"], row["id"]
        if "keyword" in row:
            assert [
                (error.validator, "/" + "/".join(map(str, error.absolute_path))) for error in errors
            ] == [(row["keyword"], row["error_path"])], row["id"]
        print(row["id"], "PASS")


if __name__ == "__main__":
    assert len(sys.argv) == 2, "Pass a fresh output directory"
    assert sys.version_info[:2] == (3, 12)
    for package, expected in (
        ("linkml", "1.12.0"),
        ("linkml-runtime", "1.12.1"),
        ("jsonschema", "4.26.0"),
    ):
        assert version(package) == expected, package
        print(package, expected)
    out = Path(sys.argv[1]).resolve()
    out.mkdir()
    fixture = read(FIXTURES / "p1-resource-identity/bindings.json")
    verify_vectors(fixture, qualify(out, fixture))
