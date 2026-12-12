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

## P1.9b: retained complete research package

The [one-off hosted qualification](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48920317314)
regenerated both schemas twice using the unchanged P0 locks and exact
P1.9a target `b94e34b284e62cf144d4f9f2e24493e0504993ed`. Both output digests
match the previously qualified P1.8 values. Python and Ajv independently
executed all nine fixed structural vectors per runtime; the strict registry
also refused duplicate resource IDs. Actual complete three-member admission,
effective bounded offline verification and owned scratch cleanup passed.
The [disposition and receipt](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7642565121)
record the exact workflow and scope. No manual schema edits: the retained
bytes were reconstructed from the bounded run output and rechecked against
both fixed SHA-256 values and the historical shapes. The packaged
`profile-base.json` is a byte-for-byte derived transport copy of the
historical pinned fixture, not a second authored profile. Historical files
and pins remain unchanged.

Use the directory containing this README as the complete synthetic local
package, with an explicit caller-supplied trusted pin (example for the
known public research specimen, not an issuer or custody claim):

```sh
python3 - <<PYTHON
from pathlib import Path
from tools.p1_package_admission import admit

package = admit(
    Path("model/p1-resource-identity"),
    "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57",
)
print(len(package.typed_core), len(package.synthetic_profile), len(package.profile_base))
PYTHON
```

The normal unit suite now exercises actual complete package admission and
the immutable historical shape/profile bindings, as well as the earlier
synthetic low-level mechanism and refusal controls. The generated JSON
Schemas are derived research artifacts from the original Apache-2.0 KMM
sources via LinkML 1.12.0; no downloaded library source or binaries are
distributed. This is not a normative release. Consumer integration with
the admitted resources, graph/history/evidence validation, detached
consumer qualification, issuer authentication and KAC/IAC/P1 acceptance
remain separate.

## P1.9c: in-memory consumer integration

The Node research inlet in tools/p1-typed-core-admission.mjs now has a
separate configurePackageAdmission(Ajv, bytes, trustedManifestPin, trusted)
entry point. Supply the manifest and three exact Buffer snapshots as
manifest, typedCore, syntheticProfile and profileBase. The caller owns
bounded disk reads; the earlier Python inlet is the qualified local file
admission boundary, and this API never reads paths supplied by the caller.
It verifies the explicit manifest pin and a fixed supported manifest before
consuming members, then snapshots and verifies every member before
creating a strict Ajv registry with the two distinct resource IDs.
The caller supplies separately trusted prior history and original bytes;
there is no profile override or fallback to historical schemas.
The existing layered validator remains the only graph/history/evidence
implementation. It returns the actual schema and profile pins on success.

The normal unit suite uses an explicit compiler double for ordering,
refusal, immutable snapshot and layer regression checks, not a real schema
compiler. The existing opt-in locked Ajv command in model/p1-typed-core/README.md
also checks parity with the retained package for 18 applicable outcomes
(including the embedded release refusal). The [P1.9c one-off hosted run](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48928747401)
passed all 24 historical outcomes and 18 retained-package parity outcomes on
actual Ajv 8.20.0, with owned scratch removed. No detached consumer or
production trust claim follows from that run. The separate P2a architecture
profile has its own supported manifest and qualification scope.
