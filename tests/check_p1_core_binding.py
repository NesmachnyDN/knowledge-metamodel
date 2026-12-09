"""Optional synthetic bindings derived from exact LinkML and generated Core bytes."""

import importlib
import json
import subprocess
import tempfile
from copy import deepcopy
from hashlib import sha256
from importlib.metadata import version
from pathlib import Path
from typing import Any

from tests.check_p1_core_linkml import generate, variant

ROOT = Path(__file__).resolve().parents[1]
MODEL = ROOT / "model" / "p1-core"
PINS = ROOT / "tests" / "fixtures" / "p1-local-pin"
FIXTURES = ROOT / "tests" / "fixtures" / "p1-core-binding"
SOURCE = MODEL / "core.yaml"
ARTIFACT = MODEL / "core.schema.json"
MANIFEST = PINS / "manifest.json"
TRACE_PIN = "8cde618da8a8636fa58f4d1851c0ca7c0922f65fb1361be33c461ac0b2c2e52c"
OUTCOME_PIN = "c2d4a71f4dd5f5d14a84d514c1be5222704afd509644268a3b6fea207cc24cdf"
RECEIPT_PIN = "23d7bdcb0e9ffdbabfe00a1e58c021b7a31625ce03238a21c02d774327ca5875"
ROOT_FIELDS = ("type", "additionalProperties", "properties", "required")
COUNTS = {"class": 7, "slot": 26, "enum-meaning": 3}


class BindingFailure(ValueError):
    """Stable diagnostic for a deliberately bounded fixture failure."""


def need(condition: bool, code: str) -> None:
    if not condition:
        raise BindingFailure(code)


def digest(raw: bytes) -> str:
    return sha256(raw).hexdigest()


def encode(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def read(path: Path) -> Any:
    return json.loads(path.read_bytes())


def pointer(*parts: object) -> str:
    return "/" + "/".join(str(part).replace("~", "~0").replace("/", "~1") for part in parts)


def at(value: Any, path: str) -> Any:
    if not path:
        return value
    for part in path[1:].split("/"):
        part = part.replace("~1", "/").replace("~0", "~")
        value = value[int(part)] if isinstance(value, list) else value[part]
    return value


def normalized(path: Path, root: str = "Core") -> bytes:
    raw = generate(path, root)
    return subprocess.run(
        [ROOT / "node_modules" / ".bin" / "prettier", "--parser", "json"],
        cwd=ROOT,
        input=raw,
        check=True,
        capture_output=True,
    ).stdout


def write_variant(work: Path, model: dict[str, Any], name: str) -> Path:
    path = work / f"{name}.yaml"
    # Preserve authored order to avoid unrelated generator ordering differences.
    path.write_text(json.dumps(model, ensure_ascii=False), encoding="utf-8")
    return path


def verify_pins(
    source: bytes, artifact: bytes, manifest: bytes, pin: str, recipe: dict[str, Any]
) -> None:
    need(digest(source) == recipe["sha256"]["model/p1-core/core.yaml"], "SOURCE_PIN_MISMATCH")
    need(
        digest(artifact) == recipe["sha256"]["model/p1-core/core.schema.json"],
        "ARTIFACT_PIN_MISMATCH",
    )
    need(digest(manifest) == pin, "MANIFEST_PIN_MISMATCH")
    envelope, derived = json.loads(manifest), json.loads(artifact)
    expected = {
        "path": "core.schema.json",
        "root": recipe["root"],
        "dialect": recipe["dialect"],
        "sha256": digest(artifact),
    }
    need(
        envelope["core_release"] == derived["$id"] == recipe["id"]
        and envelope["member"] == expected
        and derived["$schema"] == recipe["dialect"],
        "RELEASE_BINDING_MISMATCH",
    )


def binding_trace(
    model: dict[str, Any], source: Path, artifact: dict[str, Any], root: str
) -> list[dict[str, Any]]:
    view = importlib.import_module("linkml_runtime.utils.schemaview").SchemaView(str(source))
    prefixes = model["prefixes"]
    seen: set[str] = set()
    rows: list[dict[str, Any]] = []
    defs = artifact["$defs"]

    def add(
        kind: str, raw_id: object, path: str, owner: str | None, name: str, pointers: list[str]
    ) -> str:
        if not isinstance(raw_id, str) or ":" not in raw_id or raw_id.split(":")[0] not in prefixes:
            raise BindingFailure("MISSING_EXPLICIT_ID")
        expanded = view.expand_curie(raw_id)
        if not isinstance(expanded, str) or expanded == raw_id or expanded in seen:
            raise BindingFailure("DUPLICATE_EXPANDED_ID")
        seen.add(expanded)
        for loc in pointers:
            at(artifact, loc)
        rows.append(
            {
                "kind": kind,
                "id": expanded,
                "authored_curie": raw_id,
                "source_pointer": path,
                "owner": owner,
                "wire": name,
                "artifact_pointers": pointers,
            }
        )
        return expanded

    need(all(artifact[key] == defs[root][key] for key in ROOT_FIELDS), "ROOT_MIRROR_MISMATCH")
    need(set(defs) == set(model["classes"]) | set(model["enums"]), "WIRE_DEFINITION_MISMATCH")
    for cls, node in model["classes"].items():
        loc = pointer("$defs", cls)
        owner = add(
            "class",
            node.get("class_uri"),
            pointer("classes", cls, "class_uri"),
            None,
            cls,
            [loc, ""] if cls == root else [loc],
        )
        need(set(node["attributes"]) == set(defs[cls]["properties"]), "WIRE_SLOT_MISMATCH")
        for slot, definition in node["attributes"].items():
            prop = pointer("$defs", cls, "properties", slot)
            paths = [prop, pointer("properties", slot)] if cls == root else [prop]
            add(
                "slot",
                definition.get("slot_uri"),
                pointer("classes", cls, "attributes", slot, "slot_uri"),
                owner,
                slot,
                paths,
            )
    for enum, node in model["enums"].items():
        symbols = node["permissible_values"]
        literals = defs[enum]["enum"]
        need(
            set(symbols) == set(literals) and len(literals) == len(symbols), "WIRE_LITERAL_MISMATCH"
        )
        for literal, declaration in symbols.items():
            pos = literals.index(literal)
            add(
                "enum-meaning",
                declaration.get("meaning"),
                pointer("enums", enum, "permissible_values", literal, "meaning"),
                enum,
                literal,
                [pointer("$defs", enum, "enum", pos)],
            )
    return sorted(rows, key=lambda row: (row["kind"], row["id"]))


def rejection(operation: Any) -> str:
    try:
        operation()
    except BindingFailure as error:
        return str(error)
    raise AssertionError("Expected bounded fixture rejection")


def demand_trace(received: list[dict[str, Any]], expected: list[dict[str, Any]]) -> None:
    need(received == expected, "BINDING_TRACE_MISMATCH")


def source_controls(
    model: dict[str, Any],
    shell: dict[str, Any],
    art: bytes,
    rows: list[dict[str, Any]],
    work: Path,
) -> dict[str, str]:
    def missing(kind: str) -> str:
        candidate = deepcopy(model)
        node = {
            "class": (candidate["classes"]["Core"], "class_uri"),
            "slot": (candidate["classes"]["Locator"]["attributes"]["kind"], "slot_uri"),
            "enum": (candidate["enums"]["Stance"]["permissible_values"]["supports"], "meaning"),
        }[kind]
        del node[0][node[1]]
        f = write_variant(work, candidate, f"missing-{kind}")
        return rejection(lambda: binding_trace(candidate, f, shell, "Core"))

    alias = deepcopy(model)
    alias["prefixes"]["alias"] = alias["prefixes"]["candidate"]
    alias["classes"]["Locator"]["attributes"]["kind"]["slot_uri"] = "alias:class-01"
    duplicate = write_variant(work, alias, "duplicate-alias")
    rebound = deepcopy(model)
    rebound["classes"]["Locator"]["attributes"]["kind"]["slot_uri"] = (
        "candidate:changed-test-meaning"
    )
    path = write_variant(work, rebound, "wire-rebound")
    actual = normalized(path)
    assert actual == art, "Same-wire metadata rebind must actually leave structural bytes unchanged"
    received = binding_trace(rebound, path, json.loads(actual), "Core")
    return {
        "missing-class-id": missing("class"),
        "missing-slot-id": missing("slot"),
        "missing-enum-meaning": missing("enum"),
        "duplicate-expanded-alias": rejection(
            lambda: binding_trace(alias, duplicate, shell, "Core")
        ),
        "rebound-same-wire": rejection(lambda: demand_trace(received, rows)),
    }


def projection_controls(
    rows: list[dict[str, Any]],
    model: dict[str, Any],
    shell: dict[str, Any],
) -> dict[str, str]:
    results = {}
    for case, field, value in (
        ("wrong-slot-owner", "owner", "urn:kmm:research:element:class-01"),
        (
            "wrong-wiring-pointer",
            "artifact_pointers",
            ["/$defs/SourceRevision/properties/revision_id"],
        ),
    ):
        changed = deepcopy(rows)
        row = next(r for r in changed if r["authored_curie"] == "candidate:slot-16")
        row[field] = value
        results[case] = rejection(lambda changed=changed: demand_trace(changed, rows))
    literal = deepcopy(shell)
    literal["$defs"]["LocatorKind"]["enum"] = ["wrong-literal"]
    mirror = deepcopy(shell)
    mirror["properties"]["core_version"] = {"const": "wrong-version"}
    return {
        **results,
        "wrong-enum-literal": rejection(lambda: binding_trace(model, SOURCE, literal, "Core")),
        "wrong-root-mirror": rejection(lambda: binding_trace(model, SOURCE, mirror, "Core")),
    }


def pin_controls(
    src: bytes,
    art: bytes,
    man: bytes,
    pin: str,
    recipe: dict[str, Any],
    trace: bytes,
) -> dict[str, str]:
    manifest = json.loads(man)
    manifest["member"]["root"] = "WrongRoot"
    invalid = encode(manifest)
    return {
        "source-pin-mismatch": rejection(lambda: verify_pins(src + b"\n", art, man, pin, recipe)),
        "artifact-pin-mismatch": rejection(lambda: verify_pins(src, art + b"\n", man, pin, recipe)),
        "manifest-pin-mismatch": rejection(lambda: verify_pins(src, art, man + b"\n", pin, recipe)),
        "wrong-artifact-root-under-synthetic-pin": rejection(
            lambda: verify_pins(src, art, invalid, digest(invalid), recipe)
        ),
        "table-receipt-mismatch": rejection(
            lambda: need(digest(trace + b"\n") == TRACE_PIN, "TRACE_PIN_MISMATCH")
        ),
    }


def locator_controls(model: dict[str, Any], work: Path) -> dict[str, str]:
    def actual(which: str, field: str, changed: bool) -> tuple[dict[str, Any], Any]:
        _, graph = variant(model, work, which, field, changed)
        source = work / f"{which}.yaml"
        authored = read(source)
        schema = json.loads(generate(source, "Locator"))
        rows = binding_trace(authored, source, schema, "Locator")
        return next(r for r in rows if r["kind"] == "slot" and r["wire"] == field), graph

    before, older = actual("1.0.0", "kind", False)
    renamed, newer = actual("1.1.0", "category", False)
    rebound, shifted = actual("1.2.0", "category", True)
    identical = importlib.import_module("rdflib.compare").isomorphic
    assert (
        before["id"] == renamed["id"]
        and before["artifact_pointers"] != renamed["artifact_pointers"]
    )
    assert identical(older, newer)
    assert (
        renamed["id"] != rebound["id"]
        and renamed["artifact_pointers"] == rebound["artifact_pointers"]
    )
    assert not identical(newer, shifted)
    return {
        "locator-wire-rename-same-id": "SAME_ID_NEW_POINTER_OLD_WIRE_REJECTED_RDF_EQUAL",
        "locator-wire-same-id-rebound": "SAME_WIRE_CHANGED_ID_RDF_DIFFERS",
    }


def confirm_toolchain(recipe: dict[str, Any]) -> str:
    tools = recipe["toolchain"]
    for package, field in (
        ("linkml", "LinkML"),
        ("linkml-runtime", "LinkML runtime"),
        ("jsonschema", "jsonschema"),
    ):
        assert version(package) == tools[field]
    lock = ROOT / "package-lock.json"
    assert digest(lock.read_bytes()) == recipe["sha256"]["package-lock.json"]
    prettier = read(lock)["packages"]["node_modules/prettier"]["version"]
    actual = subprocess.check_output(
        [ROOT / "node_modules" / ".bin" / "prettier", "--version"], text=True
    ).strip()
    assert actual == prettier
    assert recipe["generatorOptions"] == ["--top-class", "Core", "--closed", "--no-include-null"]
    return actual


def main() -> None:
    src, art, man = SOURCE.read_bytes(), ARTIFACT.read_bytes(), MANIFEST.read_bytes()
    receipt_path = MODEL / "reproducibility.json"
    recipe: dict[str, Any] = read(receipt_path)
    pin: str = read(PINS / "trusted-pin.json")["manifest_sha256"]
    verify_pins(src, art, man, pin, recipe)
    formatter = confirm_toolchain(recipe)
    repeated_1, repeated_2 = normalized(SOURCE), normalized(SOURCE)
    assert repeated_1 == repeated_2 == art
    model = importlib.import_module("yaml").safe_load(src)
    shell = json.loads(art)
    rows = binding_trace(model, SOURCE, shell, "Core")
    repeat = binding_trace(model, SOURCE, json.loads(repeated_2), "Core")
    trace = encode(rows)
    assert trace == encode(repeat)
    assert {key: sum(row["kind"] == key for row in rows) for key in COUNTS} == COUNTS
    need(digest(trace) == TRACE_PIN, "TRACE_PIN_MISMATCH")
    with tempfile.TemporaryDirectory(prefix="kmm-binding-witness-") as work:
        outcomes = {
            "exact-repeat": "ACCEPT_36",
            **source_controls(model, shell, art, rows, Path(work)),
            **projection_controls(rows, model, shell),
            **pin_controls(src, art, man, pin, recipe, trace),
            **locator_controls(model, Path(work)),
        }
    sealed = read(FIXTURES / "expected.json")
    assert digest(encode(sealed)) == OUTCOME_PIN
    assert outcomes == sealed
    assert (SOURCE.read_bytes(), ARTIFACT.read_bytes(), MANIFEST.read_bytes()) == (src, art, man)
    receipt = {
        "source_sha256": digest(src),
        "schema_sha256": digest(art),
        "manifest_sha256": digest(man),
        "generator_receipt_sha256": digest(receipt_path.read_bytes()),
        "trace_sha256": digest(trace),
        "formatter_version": formatter,
        "recipe": recipe["generatorOptions"],
        "counts": COUNTS,
    }
    assert digest(encode(receipt)) == RECEIPT_PIN
    for name, result in outcomes.items():
        print(name, result)
    print(
        "36/36 derived rows, 17/17 outcomes; trace",
        digest(trace),
        "receipt",
        digest(encode(receipt)),
    )


if __name__ == "__main__":
    main()
