"""Opt-in #61 build and conformance with the existing locked research tools."""

import importlib
import json
from collections.abc import Callable
from hashlib import sha256
from importlib.metadata import version
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / "tests/fixtures/composition-61"
MODEL = ROOT / "model/p1-typed-core"
TYPED = "../../model/p1-typed-core/typed"
CORE = "../../model/p1-core/core"
PROFILES = {"business": "1.0.0", "application": "1.1.0", "technology": "2.0.0"}
PREFIX = "urn:kmm:research:purchase:"
PINS = {
    "business": "d818c56ae18f77de4b6864e40490df05f1c83b8e73ed2655c16f112b070bdc53",
    "application": "fe3883e0733a6f5c86c66ae93ce6293140ec6424146cea32efa1d1a8e8ac3dbf",
    "technology": "32e573651315582fda729dc853890596b9622047293e38d92f15b18597fac422",
    TYPED: "d66c69565c1285022add2e67bd6905bd534f331360714438c1f07cecd8cedc01",
    CORE: "a61bd04ec8e03d8b551f09c0b03c42d4c51ed9327d6111a9c89d96fead4fca20",
    "linkml:types": "1c79b264397bec0eadb404d22e9b163458f1b889809b3b482ecc39c98743fe00",
}


def require(condition: bool, fault: str) -> None:
    if not condition:
        raise ValueError(fault)


def load(sources: dict[str, bytes]) -> dict[str, Any]:
    require(sources.keys() == PINS.keys(), "MISSING_DEPENDENCY")
    for name, raw in sources.items():
        require(sha256(raw).hexdigest() == PINS[name], "DIGEST_MISMATCH")
    loader = importlib.import_module("linkml_runtime.loaders").yaml_loader
    schema = importlib.import_module("linkml_runtime.linkml_model").SchemaDefinition
    modules = {name: loader.loads(raw.decode(), schema) for name, raw in sources.items()}
    # SchemaView keys relative imports from the composite root, not the typed file.
    modules[TYPED].imports = [
        CORE if key == "../p1-core/core" else key for key in modules[TYPED].imports
    ]
    return modules


def preflight(modules: dict[str, Any]) -> None:
    # Resolve only the fixed local subset before SchemaView can follow imports.
    pending = {key: set(module.imports) for key, module in modules.items()}
    for deps in pending.values():
        require(deps <= modules.keys(), "UNSUPPORTED_IMPORT")
    while pending:
        ready = {key for key, deps in pending.items() if not deps}
        require(bool(ready), "IMPORT_CYCLE")
        pending = {key: deps - ready for key, deps in pending.items() if key not in ready}

    ids: set[str] = set()
    names: set[str] = set()
    for key, release in PROFILES.items():
        module = modules[key]
        require(
            module.id == PREFIX + key + ":" + release and module.version == release,
            "UNSUPPORTED_RELEASE",
        )
        require(TYPED in module.imports, "MISSING_DEPENDENCY")
        for group, field in ((module.classes, "class_uri"), (module.slots, "slot_uri")):
            for name, row in group.items():
                uri = getattr(row, field)
                require(
                    uri and uri.startswith(PREFIX) and uri not in ids and name not in names,
                    "DECLARATION_CONFLICT",
                )
                ids.add(uri)
                names.add(name)


def build(modules: dict[str, Any], order: list[str]) -> bytes:
    preflight(modules)
    require(sorted(order) == sorted(PROFILES), "MISSING_DEPENDENCY")
    schema = importlib.import_module("linkml_runtime.linkml_model").SchemaDefinition
    view = importlib.import_module("linkml_runtime.utils.schemaview").SchemaView(
        schema(name="purchase", id=PREFIX + "composite:1", imports=order)
    )
    view.schema_map.update(modules)
    require(set(view.imports_closure()) == modules.keys() | {"purchase"}, "MISSING_DEPENDENCY")
    view.merge_imports()
    merged = view.schema
    require("Core" in merged.classes and "SyntheticTypedProfile" in merged.classes, "MISSING_CORE")
    validation, security = merged.classes["Validation"], merged.classes["Security"]
    require(validation.title == security.title == "Requirement", "TITLE_DRIFT")
    require(validation.class_uri != security.class_uri, "TYPE_COLLISION")
    classes = {
        name: merged.classes[name].class_uri for key in PROFILES for name in modules[key].classes
    }
    slots = [merged.slots[name] for key in PROFILES for name in modules[key].slots]
    profile = {
        "profile_id": merged.id,
        "types": [{"type_id": uri} for uri in sorted(classes.values())],
        "properties": [],
        "relations": [
            {
                "relation_type_id": slot.slot_uri,
                "domain_type_id": classes[slot.domain],
                "range_type_id": classes[slot.range],
            }
            for slot in sorted(slots, key=lambda row: row.slot_uri)
        ],
    }
    return json.dumps(profile, sort_keys=True, separators=(",", ":")).encode()


def refuses(fault: str, action: Callable[[], object]) -> None:
    try:
        action()
    except ValueError as error:
        if str(error) == fault:
            return
        raise
    raise AssertionError(fault)


def negatives(raw: dict[str, bytes]) -> None:
    refuses(
        "MISSING_DEPENDENCY", lambda: load({k: v for k, v in raw.items() if k != "application"})
    )
    refuses("DIGEST_MISMATCH", lambda: load({**raw, "application": raw["application"] + b" "}))
    modules = load(raw)
    modules["application"].version = "latest"
    refuses("UNSUPPORTED_RELEASE", lambda: preflight(modules))
    modules = load(raw)
    modules["business"].imports.append("application")
    refuses("IMPORT_CYCLE", lambda: preflight(modules))
    modules["business"].imports[-1] = "https://example.invalid"
    refuses("UNSUPPORTED_IMPORT", lambda: preflight(modules))
    modules = load(raw)
    slot = modules["application"].slots["implementedBy"]
    slot.slot_uri = modules["business"].slots["requires"].slot_uri
    slot.domain, slot.range = "Validation", "Process"
    refuses("DECLARATION_CONFLICT", lambda: preflight(modules))
    print("N1 conflict, N2 missing/digest, N4 cycle/external, N8 latest refused")


def inputs() -> dict[str, bytes]:
    runtime = Path(importlib.import_module("linkml_runtime").__path__[0])
    paths = {key: ROOT / "profiles/composition-61" / f"{key}.yaml" for key in PROFILES}
    paths.update(
        {
            TYPED: MODEL / "typed.yaml",
            CORE: ROOT / "model/p1-core/core.yaml",
            "linkml:types": runtime / "linkml_model/model/schema/types.yaml",
        }
    )
    return {key: path.read_bytes() for key, path in paths.items()}


def main() -> None:
    versions = {key: version(key) for key in ("linkml", "linkml-runtime", "jsonschema")}
    require(list(versions.values()) == ["1.12.0", "1.12.1", "4.26.0"], "TOOL_VERSION")
    raw = inputs()
    negatives(raw)
    profile = build(load(raw), list(PROFILES))
    reordered = load(raw)
    reordered["application"].imports.reverse()
    require(profile == build(reordered, list(reversed(PROFILES))), "ORDER_DEPENDENT")
    print(versions, "P2", sha256(profile).hexdigest(), "P3 distinct Requirement types")
    require(
        sha256(profile).hexdigest()
        == "117e6e3a03c5b03892712219f4808300cb015b832b37a7bae1845dfd4d37c4b6",
        "COMPOSITE_PIN",
    )
    require(
        json.loads(profile) == json.loads((FIXTURES / "composite.json").read_bytes()), "BUILD_DRIFT"
    )
    validator = importlib.import_module("jsonschema").Draft201909Validator
    for name, data in (
        ("synthetic-profile", profile),
        ("typed-candidate", (FIXTURES / "candidate.json").read_bytes()),
    ):
        schema = json.loads((MODEL / f"{name}.schema.json").read_bytes())
        validator.check_schema(schema)
        check = validator(schema)
        row = json.loads(data)
        check.validate(row)
        del row[schema["required"][0]]
        require(not check.is_valid(row), "STRUCTURE_ACCEPTED")
    print("Draft 2019-09: both roots valid, missing required fields rejected")


if __name__ == "__main__":
    main()
