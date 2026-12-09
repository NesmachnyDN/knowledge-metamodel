# P1.7 derived provisional Core binding witness

Synthetic validation evidence at KMM develop
`6c2328079304702d8b926e8460b44f88cdf6107c`
([post-integration CI](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48369298788)).
The exact [authored Core](../../../model/p1-core) remains the sole source. The witness derives
**36** rows from 7 explicit class IDs, 26 class-scoped slot IDs and 3 enum meanings, expanding
only explicitly declared local CURIEs. No default ID, real namespace or independent registry
authority is introduced. The registry-local P1.4 fixture IDs are not data for this witness.

Each derived row identifies the authored declaration, expanded provisional ID, owner (where
applicable), wire value and actual JSON Schema pointer(s). Repeated slot labels are scoped by
their declaring class; a Core root mirror gives an additional location, not another identity.
Enum array indices are locators, not meaning IDs. The source and generated artifact, generation
recipe and already pinned exploratory manifest are verified independently. The repeated generation
uses unchanged source and must match exactly the existing schema, not a second schema source.

| Existing input or derived receipt | SHA-256                                                            |
| --------------------------------- | ------------------------------------------------------------------ |
| Authored Core                     | `a61bd04ec8e03d8b551f09c0b03c42d4c51ed9327d6111a9c89d96fead4fca20` |
| Exact generated Core              | `3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e` |
| Existing provisional manifest     | `dc3e8db66e355971ea89f7e60fb50202fea39800b4367fc0abf12e10e22f3169` |
| Compact sorted-key derived trace  | `8cde618da8a8636fa58f4d1851c0ca7c0922f65fb1361be33c461ac0b2c2e52c` |

The 17 sealed conditions in `expected.json` include missing IDs, duplicate expanded IDs via a
prefix alias, same-wire semantic rebound, wrong owner/pointer/enum/root projection and mismatched
source/artifact/manifest/trace pins. Same-wire rebound can leave byte-identical JSON Schema;
the trace distinguishes identity from structure. The existing actual isolated Locator R6a helper
demonstrates preserved RDF and changed pointer under same-ID rename, rejection of the opposite
wire spelling, and changed RDF under semantic rebound. That evidence is not full-Core RDF,
compatibility or migration acceptance.

## Reproduce

Run `make setup`. Prepare the existing P0 hash-locked Python tooling on a separate local path
as in the [P1.2 instructions](../../../model/p1-core/README.md#local-verification). Then from
the repository root run, with networking disabled on Linux:

```sh
unshare -Urn "$work/py/bin/python" -m tests.check_p1_core_binding
```

Expected: **36/36** derived rows and **17/17** named outcomes, with the exact trace SHA above.
The optional verifier creates only temporary files; it emits a derived trace digest, does not
publish a table as a new authority or rewrite the Core, and is separate from unchanged
`make accept`. No dependency/gate changes, normative IDs/custody, canonical package format,
consumer adoption, distribution, IAC/KAC completion or release.
