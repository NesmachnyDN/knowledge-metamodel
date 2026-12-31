"""Offline build check for the exact #61 domain candidate. No runtime imports."""

import importlib
import json
import sys
from hashlib import sha256
from importlib.metadata import version
from pathlib import Path
from typing import Any
from uuid import UUID

from tests.check_composition_61 import CORE, MODEL, PINS, ROOT, TYPED, refuses, require

DOMAIN = ROOT / "profiles/domains-61"
RELEASE = "urn:kmm:domain:architecture:0.1.0-candidate.1"
VERSIONS = {
    "business": "0.1.0-candidate.1",
    "technology": "0.1.0-candidate.1",
    "application": "0.1.0-candidate.1",
}
IMPORTS = {
    "business": [TYPED],
    "technology": [TYPED],
    "application": [TYPED, "business", "technology"],
    TYPED: ["linkml:types", CORE],
    CORE: ["linkml:types"],
    "linkml:types": [],
}
FILES = {
    "business": (
        DOMAIN / "business.yaml",
        "492aa7c639209f3884babf7ade89b2f128dad1066780f0f1939adce16f2fb39c",
    ),
    "technology": (
        DOMAIN / "technology.yaml",
        "9ef287610e07a47add5a41246623787586ddc145bdc7ead91c7ae3e514e8b2d7",
    ),
    "application": (
        DOMAIN / "application.yaml",
        "e75c277996c58fcca1691408c177347fc04ffd2b469b1654b3bb42d2088e2213",
    ),
    TYPED: (MODEL / "typed.yaml", PINS[TYPED]),
    CORE: (ROOT / "model/p1-core/core.yaml", PINS[CORE]),
    "architecture": (
        ROOT / "profiles/architecture/profile-base.json",
        "4f1a1aa57de9b32373e88731015306c4a18ee7f94cd30db8b4fbad8bd0f871ba",
    ),
    "reserved": (
        ROOT / "model/p1-resource-identity/semantic-allocations.json",
        "b52d769b994684424d6be21a2a77ba89f74730658eb9789db67527e6121c45bd",
    ),
    "profile": (
        DOMAIN / "profile.json",
        "3744a53e1436e8b9c779b2f02717bcb080250e90233cbfabbf5fe2541d8fd97e",
    ),
    "schema": (
        MODEL / "synthetic-profile.schema.json",
        "b322b445942c137b624b819f628d153f0baef67b94d21ca28326d6c124439aa3",
    ),
}


def read_inputs() -> dict[str, bytes]:
    raw = {name: path.read_bytes() for name, (path, _) in FILES.items()}
    verify_pins(raw)
    return raw


def verify_pins(raw: dict[str, bytes]) -> None:
    require(raw.keys() == FILES.keys(), "MISSING_DEPENDENCY")
    for name, data in raw.items():
        require(sha256(data).hexdigest() == FILES[name][1], "DIGEST_MISMATCH")


def check_imports(graph: dict[str, list[str]]) -> None:
    require(graph.keys() == IMPORTS.keys(), "MISSING_DEPENDENCY")
    pending = {key: set(deps) for key, deps in graph.items()}
    for key, deps in pending.items():
        require(len(deps) == len(graph[key]), "DUPLICATE_IMPORT")
        require(deps <= graph.keys(), "UNSUPPORTED_IMPORT")
    while pending:
        ready = {key for key, deps in pending.items() if not deps}
        require(bool(ready), "IMPORT_CYCLE")
        pending = {key: deps - ready for key, deps in pending.items() if key not in ready}
    for key, imports in graph.items():
        require(sorted(imports) == sorted(IMPORTS[key]), "IMPORT_DRIFT")


def check_identity(profile: dict[str, Any], raw: dict[str, bytes]) -> None:
    require(profile["profile_id"] == RELEASE, "UNSUPPORTED_RELEASE")
    architecture = json.loads(raw["architecture"])
    reserved = {row["reserved_id"] for row in json.loads(raw["reserved"])["allocations"]}
    ids = [row["type_id"] for row in profile["types"]]
    ids.extend(row["relation_type_id"] for row in profile["relations"])
    require(len(ids) == len(set(ids)) and not reserved.intersection(ids), "IDENTITY_CONFLICT")
    for uri in ids:
        value = UUID(uri)
        require(value.version == 4 and value.urn == uri, "INVALID_SEMANTIC_ID")
    require(all(row in profile["types"] for row in architecture["types"]), "TYPE_DRIFT")
    exposes, reads = architecture["relations"]
    require(exposes in profile["relations"], "EXPOSES_DRIFT")
    require(reads["relation_type_id"] not in ids, "READS_ALIAS")
    require(architecture["properties"][0]["property_id"] not in ids, "PROPERTY_ALIAS")


def project(classes: dict[str, str], slots: dict[str, tuple[str, str, str]]) -> bytes:
    profile = {
        "profile_id": RELEASE,
        "types": [{"type_id": uri} for uri in sorted(classes.values())],
        "properties": [],
        "relations": [
            {
                "relation_type_id": uri,
                "domain_type_id": classes[domain],
                "range_type_id": classes[target],
            }
            for uri, domain, target in sorted(slots.values())
        ],
    }
    return json.dumps(profile, sort_keys=True, separators=(",", ":")).encode()


def preflight(raw: dict[str, bytes], order: list[str]) -> bytes:
    verify_pins(raw)
    require(sorted(order) == sorted(VERSIONS), "MISSING_DEPENDENCY")
    yaml = importlib.import_module("yaml")
    modules = {key: yaml.safe_load(raw[key]) for key in IMPORTS if key != "linkml:types"}
    graph = {key: module["imports"] for key, module in modules.items()}
    graph["linkml:types"] = []
    graph[TYPED] = [CORE if key == "../p1-core/core" else key for key in graph[TYPED]]
    if order != list(VERSIONS):
        graph["application"].reverse()
    check_imports(graph)
    classes: dict[str, str] = {}
    slots: dict[str, tuple[str, str, str]] = {}
    names: set[str] = set()
    ids: set[str] = set()
    for key, module in modules.items():
        local_classes = module.get("classes", {})
        local_slots = module.get("slots", {})
        declared = set(local_classes) | set(local_slots)
        require(len(declared) == len(local_classes) + len(local_slots), "DECLARATION_CONFLICT")
        require(not names.intersection(declared), "DECLARATION_CONFLICT")
        names.update(declared)
        if key in VERSIONS:
            release = VERSIONS[key]
            require(
                module["name"] == key
                and module["version"] == release
                and module["id"] == f"urn:kmm:domain:{key}:{release}",
                "UNSUPPORTED_RELEASE",
            )
            classes.update({name: row["class_uri"] for name, row in local_classes.items()})
            slots.update(
                {
                    name: (row["slot_uri"], row["domain"], row["range"])
                    for name, row in local_slots.items()
                }
            )
    for uri in [*classes.values(), *(slot[0] for slot in slots.values())]:
        require(bool(uri) and uri not in ids, "IDENTITY_CONFLICT")
        ids.add(uri)
    require(
        all(domain in classes and target in classes for _, domain, target in slots.values()),
        "UNKNOWN_ENDPOINT",
    )
    return project(classes, slots)


def build(raw: dict[str, bytes], order: list[str]) -> bytes:
    expected = preflight(raw, order)
    runtime = Path(importlib.import_module("linkml_runtime").__path__[0])
    types = (runtime / "linkml_model/model/schema/types.yaml").read_bytes()
    require(sha256(types).hexdigest() == PINS["linkml:types"], "DIGEST_MISMATCH")
    loader = importlib.import_module("linkml_runtime.loaders").yaml_loader
    schema = importlib.import_module("linkml_runtime.linkml_model").SchemaDefinition
    modules = {
        key: loader.loads((types if key == "linkml:types" else raw[key]).decode(), schema)
        for key in IMPORTS
    }
    modules[TYPED].imports = [
        CORE if key == "../p1-core/core" else key for key in modules[TYPED].imports
    ]
    if order != list(VERSIONS):
        modules["application"].imports.reverse()
    check_imports({key: list(module.imports) for key, module in modules.items()})
    view = importlib.import_module("linkml_runtime.utils.schemaview").SchemaView(
        schema(name="domains", id=RELEASE, imports=order)
    )
    view.schema_map.update(modules)
    require(set(view.imports_closure()) == modules.keys() | {"domains"}, "MISSING_DEPENDENCY")
    view.merge_imports()
    merged = view.schema
    require({"Core", "SyntheticTypedProfile"} <= merged.classes.keys(), "MISSING_CORE")
    classes = {
        name: merged.classes[name].class_uri for key in order for name in modules[key].classes
    }
    slots = {
        name: (slot.slot_uri, slot.domain, slot.range)
        for key in order
        for name in modules[key].slots
        for slot in [merged.slots[name]]
    }
    actual = project(classes, slots)
    require(actual == expected, "MERGE_DRIFT")
    return actual


def negative_cases(raw: dict[str, bytes], profile: dict[str, Any]) -> None:
    refuses("DIGEST_MISMATCH", lambda: verify_pins({**raw, "technology": raw["technology"] + b" "}))
    refuses(
        "MISSING_DEPENDENCY",
        lambda: verify_pins({key: data for key, data in raw.items() if key != CORE}),
    )
    refuses("UNSUPPORTED_IMPORT", lambda: check_imports({**IMPORTS, "business": ["latest"]}))
    refuses("IMPORT_CYCLE", lambda: check_imports({**IMPORTS, "business": [TYPED, "application"]}))
    refuses("IMPORT_DRIFT", lambda: check_imports({**IMPORTS, "application": [TYPED, "business"]}))
    refuses("DUPLICATE_IMPORT", lambda: check_imports({**IMPORTS, "technology": [TYPED, TYPED]}))
    refuses("UNSUPPORTED_RELEASE", lambda: check_identity({**profile, "profile_id": "latest"}, raw))
    exposes = json.loads(raw["architecture"])["relations"][0]
    changed = [
        {**row, "range_type_id": exposes["domain_type_id"]} if row == exposes else row
        for row in profile["relations"]
    ]
    refuses("EXPOSES_DRIFT", lambda: check_identity({**profile, "relations": changed}, raw))
    refuses(
        "IDENTITY_CONFLICT",
        lambda: check_identity({**profile, "relations": [*profile["relations"], exposes]}, raw),
    )
    refuses(
        "IDENTITY_CONFLICT",
        lambda: check_identity(
            {
                **profile,
                "types": [
                    *profile["types"],
                    {"type_id": profile["relations"][0]["relation_type_id"]},
                ],
            },
            raw,
        ),
    )


def main() -> None:
    raw = read_inputs()
    profile = json.loads(raw["profile"])
    check_identity(profile, raw)
    canonical = json.dumps(profile, sort_keys=True, separators=(",", ":")).encode()
    require(
        sha256(canonical).hexdigest()
        == "584592a71ba50baa9f3e90ad8a5e474ce3363bf83029e1db578c42eb8fd330d9",
        "BUILD_DRIFT",
    )
    validator = importlib.import_module("jsonschema").Draft201909Validator
    validator(json.loads(raw["schema"])).validate(profile)
    negative_cases(raw, profile)
    for order in (list(VERSIONS), list(reversed(VERSIONS))):
        require(preflight(raw, order) == canonical, "BUILD_DRIFT")
    print("Draft 2019-09, shared identities, canonical projection and import refusals passed")
    if sys.argv[1:] == ["--preflight"]:
        return
    require(not sys.argv[1:], "UNSUPPORTED_MODE")
    require(
        [version(key) for key in ("linkml", "linkml-runtime", "jsonschema")]
        == ["1.12.0", "1.12.1", "4.26.0"],
        "TOOL_VERSION",
    )
    for order in (list(VERSIONS), list(reversed(VERSIONS))):
        require(build(raw, order) == canonical, "BUILD_DRIFT")
    print("Locked LinkML composition verified", RELEASE)


if __name__ == "__main__":
    main()
