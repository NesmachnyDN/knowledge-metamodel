"""Optional synthetic detached Core experiment; assembly here, two independent consumers away."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from tests.test_p1_local_pin import (
    EXACT_SCHEMA,
    exact_positive,
    fixture,
    mutate_manifest,
    mutate_member,
)
from tests.test_p1_local_pin import (
    FIXTURES as PIN_FIXTURES,
)

HERE = Path(__file__).resolve().parent
ORACLE = HERE / "fixtures" / "p1-detached-core" / "expected.json"
CORE = HERE / "fixtures" / "p1-core"
ORACLE_SHA = "f8b028c3c25834f8017b90314b93483e08e750b8ba9d4178d2e9c606e884122d"
P0_PYTHON_TOPS = {
    "attr": "attrs",
    "attrs": "attrs",
    "jsonschema": "jsonschema",
    "jsonschema_specifications": "jsonschema_specifications",
    "referencing": "referencing",
    "rpds": "rpds_py",
    "typing_extensions.py": "typing_extensions",
}


def save(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, sort_keys=True, ensure_ascii=False), encoding="utf-8")


def load(path: Path) -> Any:
    return json.loads(path.read_bytes())


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def manifest_for(case: str) -> tuple[bytes, bytes | None]:
    """Reuse the reviewed P1.3 fixture mutation machinery during assembly only."""
    manifest = fixture("manifest")
    mutate_manifest(case, manifest)
    raw = mutate_member(case, manifest)
    exact = (PIN_FIXTURES / "manifest.json").read_bytes()
    manifest_bytes = (
        exact
        if manifest == fixture("manifest")
        else json.dumps(manifest, sort_keys=True, ensure_ascii=False).encode()
    )
    return manifest_bytes, None if case == "10" else raw


def stage(
    workspace: Path,
    name: str,
    manifest: bytes,
    schema: bytes | None,
    trusted_pin: str | None,
    payload: Any,
) -> None:
    package = workspace / "cases" / name
    package.mkdir()
    (package / "manifest.json").write_bytes(manifest)
    if schema is not None:
        (package / "core.schema.json").write_bytes(schema)
    save(workspace / "trust" / f"{name}.json", {"manifest_sha256": trusted_pin, "payload": payload})


def stage_admission(workspace: Path, names: list[str], trusted_pin: str) -> None:
    for name in names:
        case = name[:2]
        manifest, schema = manifest_for(case)
        candidate_pin = digest(manifest)
        supplied_pin = trusted_pin if candidate_pin == trusted_pin else candidate_pin
        pin = {"02": None, "03": "0" * 64}.get(case, supplied_pin)
        payload = exact_positive()
        if case == "16":
            del payload["entity_revisions"][0]["entity_id"]
        stage(workspace, name, manifest, schema, pin, payload)


def structural_patch(row: dict[str, Any]) -> Any:
    """The frozen S-cases each use one simple add/replace/remove operation."""
    payload = exact_positive()
    (op,) = row["patch"]
    *path, key = op["path"].split("/")[1:]
    node = payload
    for part in path:
        node = node[int(part)] if isinstance(node, list) else node[part]
    if op["op"] == "remove":
        del node[key]
    else:
        node[key] = op["value"]
    return payload


def structural_payloads() -> dict[str, Any]:
    payloads = {"struct-positive": exact_positive(), "struct-optional-sha256": exact_positive()}
    del payloads["struct-optional-sha256"]["source_revisions"][0]["sha256"]
    for row in load(CORE / "negative-cases.json"):
        if row["layer"] == "structure":
            payloads["struct-" + row["id"]] = structural_patch(row)
    for row in load(CORE / "digest-regressions.json"):
        altered = exact_positive()
        altered["source_revisions"][0]["sha256"] = row["value"]
        payloads["struct-" + row["id"]] = altered
    return payloads


def assemble(workspace: Path) -> str:
    manifest = (PIN_FIXTURES / "manifest.json").read_bytes()
    pin: str = fixture("trusted-pin")["manifest_sha256"]
    if digest(manifest) != pin or digest(EXACT_SCHEMA) != fixture("manifest")["member"]["sha256"]:
        raise ValueError("Existing carrier bytes do not match separate trusted inputs")
    filenames = {"manifest.json": manifest, "core.schema.json": EXACT_SCHEMA}
    for assembly in ("assembly-1", "assembly-2"):
        destination = workspace / assembly
        destination.mkdir()
        for filename, raw in filenames.items():
            (destination / filename).write_bytes(raw)
    detached = workspace / "detached"
    shutil.copytree(workspace / "assembly-1", detached)
    if {p.name: p.read_bytes() for p in (workspace / "assembly-2").iterdir()} != filenames:
        raise ValueError("Second assembly differs")
    if {p.name: p.read_bytes() for p in detached.iterdir()} != filenames:
        raise ValueError("Detached carrier changed or gained non-carrier files")
    print(f"Identical two-file carriers: manifest={pin} member={digest(EXACT_SCHEMA)}")
    return pin


def make_matrix(workspace: Path, pin: str) -> dict[str, Any]:
    expected: dict[str, Any] = load(ORACLE)
    canonical = json.dumps(expected, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    if digest(canonical.encode()) != ORACLE_SHA:
        raise ValueError("Frozen detached outcome/trace matrix changed")
    admission = fixture("expected") | fixture("schema-regressions")
    if any(expected[name] != [*row, None] for name, row in admission.items()):
        raise ValueError("Previously frozen admission vectors changed")
    payloads = structural_payloads()
    if set(expected) != set(admission) | set(payloads) or len(expected) != 37:
        raise ValueError("Unexpected detached matrix")
    stage_admission(workspace, list(admission), pin)
    carrier = workspace / "detached"
    for name, payload in payloads.items():
        stage(
            name=name,
            workspace=workspace,
            manifest=(carrier / "manifest.json").read_bytes(),
            schema=(carrier / "core.schema.json").read_bytes(),
            trusted_pin=pin,
            payload=payload,
        )
    save(workspace / "case-names.json", list(expected))
    return expected


def isolated_python(python: Path, destination: Path) -> None:
    """Copy only existing locked validator modules into a disposable import allowlist."""
    site = Path(
        subprocess.check_output(
            [python, "-I", "-c", "import sysconfig;print(sysconfig.get_path('purelib'))"], text=True
        ).strip()
    )
    destination.mkdir()
    for module, distribution in P0_PYTHON_TOPS.items():
        path = site / module
        if path.is_file():
            shutil.copyfile(path, destination / module)
        else:
            shutil.copytree(
                path, destination / module, ignore=shutil.ignore_patterns("__pycache__", "*.pyc")
            )
        (metadata,) = site.glob(f"{distribution}-*.dist-info")
        if not (destination / metadata.name).exists():
            shutil.copytree(metadata, destination / metadata.name)


def verify_result(result: bytes, expected: dict[str, Any], label: str) -> None:
    measured = json.loads(result)
    if measured != expected:
        differing = sorted(k for k in expected if measured.get(k) != expected[k])
        raise ValueError(f"{label} detached outcome/trace mismatch: {differing}")
    print(
        f"{label}: {len(measured)}/{len(expected)} inherited verdict/read/consume/diagnostic rows"
    )


def main(python: Path, node_root: Path) -> None:
    with tempfile.TemporaryDirectory(prefix="kmm-detached-core-") as directory:
        workspace = Path(directory)
        for child in ("cases", "trust", "run"):
            (workspace / child).mkdir()
        pin = assemble(workspace)
        expected = make_matrix(workspace, pin)
        dependencies = workspace / "validator-imports"
        isolated_python(python, dependencies)
        run = workspace / "run"
        for launcher in ("p1_detached_python.py", "p1-detached-ajv.cjs"):
            shutil.copyfile(HERE / launcher, run / launcher)
        py = subprocess.check_output(
            [python, "-I", "-S", "p1_detached_python.py", dependencies], cwd=run
        )
        node_env = {
            key: value
            for key, value in os.environ.items()
            if key not in {"NODE_OPTIONS", "NODE_PATH"}
        }
        js = subprocess.check_output(
            ["node", "p1-detached-ajv.cjs", node_root], cwd=run, env=node_env
        )
        verify_result(py, expected, "Python jsonschema 4.26.0")
        verify_result(js, expected, "Ajv 8.20.0 strict")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("locked_python", type=Path)
    parser.add_argument("locked_node_directory", type=Path)
    args = parser.parse_args()
    main(args.locked_python.absolute(), args.locked_node_directory.absolute())
