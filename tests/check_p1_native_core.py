"""One exact nonnormative admitted Core → private native RDF handoff."""

import argparse
import hashlib
import importlib
import json
import os
import subprocess
import sys
import tempfile
from collections import Counter
from importlib.metadata import version
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
AUTH = HERE / "fixtures/p1-layered-core/authority-pins.json"
MODEL = ROOT / "model/p1-core/core.yaml"
SCHEMA = MODEL.with_suffix(".schema.json")
SAMPLE = HERE / "fixtures/p1-core/candidate-positive.json"
ORIGINALS = SAMPLE.with_name("originals.json")
ORACLE = HERE / "fixtures/p1-native-core/expected.json"
P = "urn:kmm:research:element:"
PINS = {
    MODEL: "a61bd04ec8e03d8b551f09c0b03c42d4c51ed9327d6111a9c89d96fead4fca20",
    SAMPLE: "7cda152a99f520b3b0f7d848d8a343eed6d171537c64befd8ef378cdfb109e9f",
    AUTH: "3ba5a885de2f5f49501c2956cc9aa54317b6af859490d6ebfc4131eb9c8a426f",
    ORIGINALS: "51cb96fc4dd9c0ff28fa98c4114a24d999823c412a8147ca7d4e6eb31734e6ed",
    ORACLE: "707c1ff0f385e30fdb3027a228edca466b9caad20c8b7960bb731a32a6706137",
}


def hash_bytes(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def require(condition: bool, diagnostic: str) -> None:
    if not condition:
        raise ValueError(diagnostic)


def exact(path: Path, expected: str) -> bytes:
    require(path.is_file() and not path.is_symlink(), f"missing regular pinned input: {path.name}")
    raw = path.read_bytes()
    require(hash_bytes(raw) == expected, f"pinned input digest mismatch: {path.name}")
    return raw


class GraphView:
    """Observe exact scalar values in native RDF; never create a substitute projection."""

    def __init__(self, graph: Any, rdf: Any, prefix: str):
        self.graph = graph
        self.rdf = rdf
        self.prefix = prefix

    def class_nodes(self, class_id: int) -> set[Any]:
        return set(
            self.graph.subjects(self.rdf.RDF.type, self.rdf.URIRef(f"{P}class-{class_id:02}"))
        )

    def objects(self, node: Any, slot: int) -> set[Any]:
        return set(self.graph.objects(node, self.rdf.URIRef(f"{P}slot-{slot:02}")))

    def single(self, node: Any, slot: int) -> Any:
        values = self.objects(node, slot)
        require(len(values) == 1, f"unexpected cardinality in slot {slot}")
        return next(iter(values))

    def string(self, node: Any, slot: int, *, identifier: bool = True) -> str:
        value = self.single(node, slot)
        require(
            isinstance(value, self.rdf.Literal)
            and value.datatype in (None, self.rdf.XSD.string)
            and value.language is None,
            f"not an exact string literal in slot {slot}",
        )
        text = str(value)
        if identifier:
            require(text.startswith(self.prefix), f"unexpected identifier literal in slot {slot}")
            return text.removeprefix(self.prefix)
        return text

    def integer(self, node: Any, slot: int) -> int:
        value = self.single(node, slot)
        require(
            isinstance(value, self.rdf.Literal) and value.datatype == self.rdf.XSD.integer,
            f"not an integer literal in slot {slot}",
        )
        return int(value)

    def meaning(self, node: Any, slot: int) -> str:
        value = self.single(node, slot)
        require(
            isinstance(value, self.rdf.URIRef) and str(value).startswith(P),
            f"not a meaning URI in slot {slot}",
        )
        return str(value).removeprefix(P)

    def index(self, nodes: set[Any], slot: int) -> dict[str, Any]:
        result = {self.string(node, slot): node for node in nodes}
        require(len(result) == len(nodes), f"nonunique revision or fragment index at slot {slot}")
        return result

    def joined(self, index: dict[str, Any], node: Any, slot: int, key_slot: int) -> str:
        key = self.string(node, slot)
        require(key in index, f"cannot join reference at slot {slot}")
        return self.string(index[key], key_slot)


def observe(graph: Any, rdf: Any, expectation: dict[str, Any]) -> None:
    view = GraphView(graph, rdf, expectation["identifiers"])
    require(len(graph) == expectation["triples"], "unexpected native triple count")
    classes = [view.class_nodes(i) for i in range(1, 8)]
    counts = expectation["classCounts"]
    require([len(nodes) for nodes in classes] == counts, "unexpected native class inventory")
    require(
        len(set.union(*classes)) == sum(counts)
        and all(isinstance(node, rdf.BNode) for node in set.union(*classes)),
        "unexpected native record identity",
    )
    root = next(iter(classes[0]))
    require(view.string(root, 1, identifier=False) == expectation["coreVersion"], "Core version")
    for slot, ci in ((2, 1), (3, 2), (4, 3), (5, 5)):
        require(
            view.objects(root, slot) == classes[ci], f"unexpected root membership in slot {slot}"
        )
    entities = view.index(classes[1], 7)
    sources = view.index(classes[2], 11)
    fragments = view.index(classes[3], 13)
    observed: dict[str, list[tuple[str | int, ...]]] = {
        "entities": [
            (view.string(n, 6), key, view.string(n, 8), view.string(n, 9, identifier=False))
            for key, n in entities.items()
        ],
        "sources": [
            (view.string(n, 10), key, view.string(n, 12, identifier=False))
            for key, n in sources.items()
        ],
        "fragments": [],
        "claims": [],
    }
    locators, associations = set(), set()
    for key, node in fragments.items():
        locator = view.single(node, 15)
        locators.add(locator)
        observed["fragments"].append(
            (
                key,
                view.joined(sources, node, 14, 11),
                view.meaning(locator, 16),
                view.integer(locator, 17),
                view.integer(locator, 18),
            )
        )
    for node in classes[5]:
        association = view.single(node, 24)
        associations.add(association)
        observed["claims"].append(
            (
                view.string(node, 19),
                view.string(node, 20),
                view.joined(entities, node, 21, 7),
                view.string(node, 22),
                view.joined(entities, node, 23, 7),
                view.joined(fragments, association, 25, 13),
                view.meaning(association, 26),
            )
        )
    require(locators == classes[4] and associations == classes[6], "native child membership")
    for kind, rows in observed.items():
        require(Counter(rows) == Counter(map(tuple, expectation[kind])), f"native {kind} changed")
    a, b = sources["source-a-r1"], sources["source-b-r1"]
    require(
        a != b
        and view.string(a, 10) != view.string(b, 10)
        and view.string(a, 12, identifier=False) == view.string(b, 12, identifier=False),
        "independent identical-digest source identity lost",
    )


def handoff(node_lock: Path) -> dict[str, Any]:
    snapshot = {path: exact(path, digest) for path, digest in PINS.items()}
    expected = json.loads(snapshot[ORACLE])
    exact(SCHEMA, expected["admission"]["core_sha256"])
    require(version("linkml") == "1.12.0" and version("rdflib") == "7.6.0", "prepare P0 lock")
    env = {
        key: value for key, value in os.environ.items() if key not in {"NODE_OPTIONS", "NODE_PATH"}
    }
    run = subprocess.run(
        ["node", str(HERE / "check_p1_layered_core.mjs"), str(node_lock), "--admit-sample"],
        cwd=ROOT,
        env=env,
        check=True,
        capture_output=True,
        timeout=30,
    )
    admission = json.loads(run.stdout)
    require(admission == expected["admission"], "exact layered admission or provenance changed")
    rdf = importlib.import_module("rdflib")
    isomorphic = importlib.import_module("rdflib.compare").isomorphic
    converter = Path(sys.executable).parent / "linkml-convert"
    with tempfile.TemporaryDirectory(prefix="kmm-native-handoff-") as directory:
        graphs = []
        graph_digests = []
        for i in range(2):
            work = Path(directory) / str(i)
            work.mkdir(mode=0o700)
            source, request, output = (
                work / name for name in ("core.yaml", "sample.json", "core.ttl")
            )
            for path, original in ((source, MODEL), (request, SAMPLE)):
                path.write_bytes(snapshot[original])
                path.chmod(0o400)
            native = subprocess.run(
                [
                    str(converter),
                    "-s",
                    str(source),
                    "-C",
                    "Core",
                    "-t",
                    "ttl",
                    "-o",
                    str(output),
                    str(request),
                ],
                cwd=work,
                check=True,
                capture_output=True,
                timeout=30,
            )
            require(not (native.stdout or native.stderr), "native converter diagnostics")
            graph_bytes = output.read_bytes()
            graph = rdf.Graph().parse(data=graph_bytes.decode("utf-8"), format="turtle")
            observe(graph, rdf, expected)
            graphs.append(graph)
            graph_digests.append(hash_bytes(graph_bytes))
            exact(source, PINS[MODEL])
            exact(request, PINS[SAMPLE])
        require(isomorphic(*graphs), "independent graphs are not isomorphic")
    for path, digest in PINS.items():
        exact(path, digest)
    exact(SCHEMA, expected["admission"]["core_sha256"])
    return {
        "scope": admission["scope"],
        "admission": admission,
        "sample_sha256": PINS[SAMPLE],
        "linkml_sha256": PINS[MODEL],
        "authority_sha256": PINS[AUTH],
        "originals_sha256": PINS[ORIGINALS],
        "expected_native_sha256": PINS[ORACLE],
        "source_revision": expected["identifiers"] + expected["sources"][0][1],
        "source_original_sha256": expected["sources"][0][2],
        "locator": {"kind": "utf8-byte-range", "start": 0, "end": 27},
        "graph_sha256_observed": graph_digests,
        "graph_isomorphic": True,
        "triples_per_graph": expected["triples"],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("locked_node_directory", type=Path)
    print(
        json.dumps(handoff(parser.parse_args().locked_node_directory.resolve()), ensure_ascii=False)
    )
