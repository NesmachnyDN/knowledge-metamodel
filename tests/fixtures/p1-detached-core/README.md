# P1.5 detached Core-only witness

Non-normative validation evidence at KMM develop
`15496594173706da27c3124f5cb264fabd9175cd` ([post-integration CI](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48364387142)).
This uses the existing generated [P1.2 Core](../../../model/p1-core) and
[provisional P1.3 envelope and trust fixture](../p1-local-pin/README.md) byte-for-byte; it does not
select a canonical identity, package format, namespace or profile.

The optional experiment assembles the same two-file carrier twice and verifies that both and the
detached copy contain identical manifest and schema bytes. The exact manifest pin is passed by a
separate test authority, never packaged. Checks consume variants of the copied carrier from a fresh
temporary directory without importing producer code. Admission failures preserve the inherited
read/consume boundaries. Both consumers reject unsupported graph-required or import closure rather
than claiming that successful structural validation is semantic admission.

- Core schema SHA-256: `3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e`.
- Provisional manifest SHA-256: `dc3e8db66e355971ea89f7e60fb50202fea39800b4367fc0abf12e10e22f3169`.
- The frozen matrix in `expected.json` reuses 22 admission/layer/schema rows and 15 structural/digest
  rows. Its compact sorted-key UTF-8 JSON SHA-256 is
  `f8b028c3c25834f8017b90314b93483e08e750b8ba9d4178d2e9c606e884122d`.
  Each row records expected verdict, member read attempts, payload validation attempts, and
  the designated validation keyword/path where applicable.

## Reproduce

Run `make setup`. Prepare the existing P0 hash-locked Python and Node environments
outside the repository as in the [P1.2 instructions](../../../model/p1-core/README.md#local-verification).
Do not distribute those tools or put them in the two-file carrier.

From the repository root, with the locked tools provisioned, run on Linux with networking disabled:

```sh
unshare -Urn .venv/bin/python -m tests.check_p1_detached_core "$work/py/bin/python" "$work/node"
```

Expected: identical two-file carriers, **37/37** outcomes from Python jsonschema 4.26.0 and
**37/37** independently from strict, non-coercing Ajv 8.20.0. Python uses isolated mode without
site-packages, with a temporary allowlist from the already installed lock. The launcher checks
that producer modules and LinkML are not importable there. Ajv only registers the two LinkML
metadata keywords. No runtime, dependencies or caches are added to the repository; the temporary
work area is removed on exit. This optional witness is separate from unchanged `make accept`.
No graph/history/original-layer validation, consumer integration, IAC/KAC completion, shipping
package, migration or release is claimed.
