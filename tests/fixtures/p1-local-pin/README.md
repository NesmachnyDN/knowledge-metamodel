# Synthetic P1.3 local pin witness

This is a non-normative KAC-06 qualification witness at KMM develop
`287118a56857e18129b3550e308271b7dc1ba1b0`. It reuses the bounded P1.2 schema from
[model/p1-core](../../../model/p1-core), the frozen P1.2 positive fixture, and existing
[hash-locked P0](../../../docs/discovery/p0/locks) jsonschema 4.26.0 where actual schema
validation is needed. It neither creates a package format nor modifies the
[shared integration contract](../../../docs/integration/okp-contract.md).

`trusted-pin.json` stands in for a trust source independent of the package: it is not read from
the package directory. The supplied manifest must match that exact SHA-256 before any member read.
Required pins cover the synthetic identity and exact candidate release, JSON Schema 2019-09,
explicit Core root, the declared single relative member and its digest, an empty runtime import
closure and the structural-only validation layer. The build-time LinkML import is not a consumer
runtime import. Unsupported layers and import closure fail closed rather than fall back to structure
only. Only direct references to existing named definitions inside the verified member are admitted;
external references and nested resource identities are refused. Unknown compatibility is not compatibility, and integrity is not origin authentication.

The witness opens only its fixed relative member after admission, passes the same verified bytes to
JSON decoding, and invokes the validator only after identity, dialect and the complete generated root assertion projection agree. Only the known
envelope and annotation keys are excluded from that comparison. The locked meta-schema
check runs before payload consumption and reports a stable error for invalid schema. Its filesystem
scope is a temporary synthetic package under caller control, not a general untrusted filesystem
loader. No external lookup, public vocabulary, production integration, profile/graph/mapping
verification, package publication, normative freeze, KAC/IAC acceptance, or release is claimed.

## Run

From the repository root, `make setup`, `make quick` and `make accept` retain the unchanged gates.
The default test measures admission traces with the existing standard library, not product schema
validation. For the actual local entry point, provision the unchanged P0 Python toolchain as
documented in [the P1.2 reproduction instructions](../../../model/p1-core/README.md#local-verification).
With that toolchain already mounted locally, run offline on Linux:

```sh
PYTHONPATH=. unshare -Urn "$work/py/bin/python" tests/test_p1_local_pin.py --locked-jsonschema
```

The expected result is 17/17 outcomes in `expected.json`, including an admitted but structurally
rejected payload and zero member-read or zero validator-consumption events where required. The
positive uses actual existing schema bytes; the malformed controls use named synthetic variations only.
Five supplemental schema controls reject well-pinned data for root assertion drift, invalid
meta-schema shape, missing local definition, or a nested resource identity before payload consumption.

The [P1.2 architect disposition](https://github.com/NesmachnyDN/knowledge-metamodel/pull/6#issuecomment-7557990122) keeps the candidate namespace and this proof provisional.
