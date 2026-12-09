# P1.6 layered detached Core witness

Synthetic, non-normative validation evidence at KMM develop
`7fa8ac6b17daae8fd944e6d94c757e7ae09486ba`
([post-integration CI](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48366825606)).
The [P1.5 detached reader](../p1-detached-core/README.md) remains structural-only and still refuses
a required unsupported layer. This is a separate optional research entry point, not an update to
that reader or to the shared package contract.

A disposable two-file carrier uses the unchanged Core artifact SHA-256
`3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e` and an illustrative
layer-selection envelope. The runner receives their manifest trust pin separately. Its only
installed handler is the existing repository `tools/p1-core-integrity.mjs`, known SHA-256
`c2a99bea4f0fe4052211730aa4f1c81e3613f2a7a683bd17f74a658784fbb144`. It lives outside the
carrier at a fixed fixture-installed filename; package fields, requests and external trust
records cannot choose a path, executable bytes or a new permitted digest. The runner verifies
the fixed handler bytes before importing that exact buffer. Tests simulate a missing or changed
installation by provisioning only this same filename in disposable test directories.

Previously known history and exact-original bytes are separate trusted synthetic inputs, each
with an external exact pin. Required operations run in order: strict structure,
preprojection link/identity integrity, known-history comparison, then original resolution. A failed
step blocks downstream use. I04 retains valid history and returns no excerpt. I03 against the
already known fragment rejects its changed immutable locator before resolution; the supplemental
first-observation fixture omits that prior fragment and its dependent claims, so the actual
resolver rejects the invalid UTF-8 start.

## Reproduce

Run `make setup`. Prepare the existing P0 hash-locked Node environment as in the
[P1.2 instructions](../../../model/p1-core/README.md#local-verification). With that installed
outside the repository, run from the repository root with networking disabled on Linux:

```sh
unshare -Urn node tests/check_p1_layered_core.mjs "$work/node"
```

Expected: **38/38** sealed outcome, layer-invocation and excerpt traces, including unavailable or
changed handler/history/original contexts with no later invocation or fallback. Input files are
read-only during execution, and a before/after hash inventory and in-memory payload/original-byte checks
must match. The compact sorted-key UTF-8 expectation SHA-256 is
`10071ecba310412e9cf3c3e5278b0f551d97d191679c9a7fcc4bdadfd5f94a5a`.
The optional harness creates and removes temporary fixtures; unchanged `make accept` does not
execute the separately provisioned Ajv proof.

The exact pins represent test trust, not authenticity, author approval or full lineage. This
checks preprojection invariants and designated synthetic originals, not native RDF/SHACL
completeness, production storage, current eligibility or semantic publication. No canonical package
or namespace adoption, consumer integration, tool distribution, migration, IAC/KAC completion
or release.
