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
