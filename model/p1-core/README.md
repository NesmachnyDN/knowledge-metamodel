# P1.2 draft core candidate

This is a non-normative implementation candidate for [issue #3][slice] at base
`d3e4ee2900066e331db1bda45a22edc19f6502f4`. Requirements: KMM-01/02/03/06 and
KAC-01/02/03/06; IAC-01 informs the fixtures but is not executed. The [core contract][contract]
and the accepted [authoring ADR][adr] delimit the slice.

- `core.yaml` is the only authored structural model. It describes entity/source revisions,
  evidence fragments and claim revisions with claim-relative stance. `core.schema.json` is
  generated JSON Schema 2019-09, formatted by the existing root lock's Prettier; it is not
  independently authored or hand-patched. `reproducibility.json` pins generator options, inputs
  and bytes. The generator treats optionality as omission only (`--no-include-null`); a supplied
  SHA-256 digest must be exactly 64 lowercase hexadecimal characters, with no trailing newline.
- Class, slot and enum-meaning IDs are declared separately from wire names and release identity.
  The `candidate:` prefix is a synthetic review specimen, **not** a production namespace.
  The R6a witness uses the candidate Locator and its enum, not full-core RDF validation. It
  checks that renaming a wire field breaks cross-wire structural acceptance, without changing
  the native RDF triples; changing the semantic ID changes the triples.
- Structural validation does not establish record integrity. The separate pre-projection
  checker tests the designated graph violations after structural validation. History compares
  a candidate against a caller-supplied trusted snapshot, preserving revision bindings across
  entity, source and claim kinds independently of the fragment namespace. Resolution uses only exact bytes
  supplied for the requested revision: no current-revision fallback or file lookup.
  When the original is unavailable, the historical record may remain valid, with no excerpt.
  Digest omission assumes an independently trusted mapping from the exact source revision to
  bytes; it does not authorize reconstruction from current content.
- No normative freeze, package release, SDK, profile, graph service, full RDF or SHACL product
  mapping, consumer dependency, migration execution, lifecycle eligibility or knowledge
  qualification. Applicable endpoint/type constraints beyond the frozen fixture subset remain
  open. No change to the shared IAC contract or existing fixture expectations.

## Local verification

Use Node 22, Python 3.12 and uv 0.12.15. Run the existing `make setup`, `make quick` and
`make accept`. These gates exercise the artifact pins and graph/history/original vectors without
adding dependencies to the normal validation environment.

For generator reproducibility, independent structural-validator parity and the native R6a
witness, use the separate research locks from P0. Prepare a disposable location while
dependency registries are reachable (installation executes no npm lifecycle scripts):

```sh
work=$(mktemp -d)
uv venv --python 3.12 "$work/py"
uv pip sync --require-hashes --python "$work/py/bin/python" docs/discovery/p0/locks/requirements.lock
mkdir "$work/node"
cp docs/discovery/p0/locks/package.json docs/discovery/p0/locks/package-lock.json "$work/node/"
npm --prefix "$work/node" ci --ignore-scripts --no-audit --no-fund
```

With those prepared artifacts, run from the repository root with networking disabled (example
for Linux with unprivileged user/network namespaces):

```sh
unshare -Urn "$work/py/bin/python" tests/check_p1_core_linkml.py
unshare -Urn node tests/check-p1-core-ajv.mjs "$work/node"
```

Expected: identical derived artifact bytes; both validators accept the frozen positive and the
optional-digest control, and each rejects S01–S08 at the intended keyword and path. Ajv leaves
strictness and non-coercion enabled; only the generator's two annotation keywords are registered.
The R6a test distinguishes same-ID renames from the changed-ID control. The default Node tests
also exercise G01–G07, I01–I09, the five positive counterparts, and cross-kind history rebinding.
Both structure validators and the resolver reject the five supplemental malformed digest vectors.
The opt-in external toolchain
checks are not run by the hosted default gate.

The existing P0 locks pin LinkML 1.12.0 (Apache-2.0), LinkML runtime 1.12.1 (CC0-1.0), Python
jsonschema 4.26.0 (MIT) and Ajv 8.20.0 (MIT). This draft does not distribute those toolchains or
copy their files; dependencies retain their own licenses. Review release-artifact rights and
notices before any normative package release.

[slice]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7542051953
[contract]: ../../docs/p1/core-conformance-contract.md
[adr]: ../../docs/adr/0001-metamodel-authoring-and-contracts.md
