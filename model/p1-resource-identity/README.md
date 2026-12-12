# P1.8 resource identity candidate

Non-normative author reconstruction for [execution contract][contract] and
[checkpoint][checkpoint]. The two thin LinkML wrappers import the unchanged
typed source. Distinct resource IDs identify technical representations, not
Core/Profile releases or semantic element identities. The wrapper version
does not change the embedded Core version or candidate/profile wire values.

The binding fixture explicitly records a stable test series, release, version,
and resource for the typed Core and two releases of the synthetic Profile.
Existing exact profile pins and historical declarations remain unchanged.
The historical Profile schema only constrains the profile ID structurally
(nonempty string); release admission is a separate binding check, not a
claim that structural validation authenticates a profile. No package trust,
compatibility, distribution, new normative namespace or implicit URI rebinding
is implied. The [accepted semantic ID strategy][adr] now selects UUID v4 URNs.
The [26 reserved allocations](semantic-allocations.json) are pending independent
review; none is active in the historical typed source or an implicit URI alias.

## Qualification

Use existing normal engineering gates. Only in a separately authorized bounded
research envelope, use the existing P0 hash-locked toolchain and repository
formatter; no new dependencies or manual generated-schema edits.

```sh
"$work/py/bin/python" tests/check_p1_resource_identity.py "$work/resources"
node tests/check_p1_resource_registry.mjs "$work/node" "$work/resources"
node tests/check_p1_typed_core.mjs "$work/node"
```

The Python check generates each root twice in separate generator invocations,
compares full shapes except top-level resource ID/title/version, validates
the fixed vectors and emits the qualified bytes to a fresh directory. Ajv
2019 independently runs those vectors in one strict registry and rejects a
duplicate resource ID. Historical checks retain the frozen pins. Wrong
candidate and embedded version are structural rejects; wrong Profile release
binding is distinct. Record exact lock versions, input/output digests, case
results and authorized environment. The default hosted gate does not run
these opt-in scripts. No result or independent acceptance is asserted here.

[contract]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7615412631
[checkpoint]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7615535737
[adr]: ../../docs/adr/0002-stable-semantic-identifiers.md

## P1.9a: exact-byte package admission

The [delegated contract](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7642070448)
and [P1.8 qualification receipt](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7640895488)
pin a single research-only package containing the two qualified JSON Schema
2019-09 resources and one exact base Profile instance. The frozen
[manifest](manifest.json) is a supported byte serialization, not a normative
release or a trust source. Compatibility in either direction is unknown;
the manifest declares the structural layer, not successful validation.

The operator supplies the independently trusted manifest SHA-256 to
`tools.p1_package_admission.admit(package, trusted_manifest_sha256)`.
There is no default trust pin or latest selection. The admission mechanism
reads only four flat files in a caller-controlled local package directory:
`manifest.json`, `typed-core.json`, `synthetic-profile.json`, and
`profile-base.json`. It checks the external pin and supported manifest
digest before reading members, then checks each member against its qualified
digest. The immutable result contains only the three admitted byte strings,
never a partial result. POSIX no-follow directory-relative opens, regular
file checks and bounded reads (64 KiB manifest, 1 MiB per member) apply;
the caller must trust the parent path and its ancestors. Extra entries are
not consumed. This is not a general untrusted archive loader.

P1.8 deleted its generated files on completion. The two schemas must be
regenerated without edits in a separately reviewed bounded hosted
qualification/retention run and match the exact pinned digests. The existing
base Profile fixture can be copied without modification. Do not substitute
historical same-shaped schemas or synthetic test markers for either
qualified schema. The unit suite proves the admission mechanism with
explicit synthetic byte specimens and verifies refusal of unsupported
bytes under the public policy; it does not prove a successful complete
package yet. Actual structure compilation, graph/history/evidence
validation, detached consumer qualification, publisher authenticity,
distribution and KAC/IAC/P1 acceptance remain separate.
