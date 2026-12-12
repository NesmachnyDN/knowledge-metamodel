# P1.11a — Explicit semantic identity authoring revision

Research-only versioned LinkML source, under
[ADR-0002](../../docs/adr/0002-stable-semantic-identifiers.md) and
[the bounded decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7645295356).
The original typed-candidate.1 and its qualified resources/packages are frozen.

The single new [typed source](typed.yaml) assigns all 26 previously reserved
UUIDs to their exact reviewed declaration anchors: 7 classes, 18 attributes
and the integer enum meaning. No identifiers were reallocated. A declaration
anchor describes authoring provenance, not equivalence to a historical
implicit URI; no alias, crosswalk, exact mapping, migration or compatibility
is declared. The existing Core import retains its 36 explicit historical
class/slot/meaning IDs. TypedEmbeddedCore inherits Core.core_version rather
than allocating another meaning. The two candidate discriminator enum values
are release metadata, not domain enum meanings.

The new research release discriminator is 0.1.0-typed-candidate.2. The
embedded Core wire version remains 0.1.0-candidate.1. Two thin wrappers
provide distinct technical resource identities at 0.1.0-resource-candidate.2.
Each wire field and constraint other than the two top-level typed release
discriminators is unchanged by construction. The Profile instance release is unchanged. P1.11a did not itself change
package admission; P1.11b below adds exact file admission only.
The separate revision does not supersede admitted packages or change OKP.

Normal make accept verifies the exact source transformation, frozen
reservation/source pins and both wrapper identities with the already locked
development YAML reader. The native opt-in experiment reuses existing
LinkML generation and Python structural-vector checks:

```sh
"$work/py/bin/python" -m tests.check_p1_explicit_identities "$work/explicit"
```

It checks the actual class/induced-slot/enum URI bindings in both wrappers,
all inherited Core identities, repeat generation and full structural shapes
apart from release discriminators and schema metadata, nine fixed outcomes
and reciprocal old/new structural rejection. No generated schema was committed
or adopted by the original authoring step. LinkML, JSON Schema and the independently
reviewed actual hosted envelope remain the qualification route. No external
ontology, new dependency, normative release, consumer acceptance or IAC
closure. BFO-aligned, not BFO-dependent.

## P1.11b — retained package, exact file admission

[Bounded decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7645641981).
The [native author run](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48936672347)
resolved 26/26 explicit identities and 36/36 historical Core identities and
the inherited slot, and passed nine structural and two reciprocal release
refusal checks. The [retention run](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48937979687)
regenerated the exact same raw schema bytes and produced deterministic
lossless Prettier 3.10.1 normalization. Only two bounded public synthetic
schema resources were transferred after successful completion and cleanup.
The original Apache-2.0 KMM declarations and qualified historical structural
shapes are the source; LinkML 1.12.0 and runtime 1.12.1 are the same locked
generator/runtime. No third-party library source or binary is retained.

| Resource               | Raw SHA-256                                                        | Retained SHA-256                                                   |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| typed-core.json        | `123d508dd62610634ae1c9f4c15c649038baa18eb710910bbaf5bf1ac064a38c` | `4d363d9d934473dc587feb6c0a9324221324effb68f69e8b8b276c05cf534830` |
| synthetic-profile.json | `f7c59ee2299f6861da59b8c46b09f4c18e6bf21580788aff63a92c6a6dc3ccf9` | `97edb90b04dad94add15cb4c0b003ac09616680f32be78442de44a2177438039` |

The [manifest](manifest.json) pins the same Core and Profile series, new
Core release and two new resource IDs, and the unchanged base Profile release.
The separately trusted manifest pin is
`c269c20bb47c5ddde2dedb3bff8e8ff28b338ccdb72c46b0fa7ed6ea6760cfc0`.
Both compatibility directions remain unknown. No historical equivalence or
automatic conversion is implied.

Assemble the four flat transport files in an owned temporary directory
using manifest.json and both schemas from this directory and the **existing**
[profile-base.json](../p1-resource-identity/profile-base.json). Its exact bytes
are intentionally not duplicated in this directory. The caller supplies
that directory and trusted manifest pin to the existing Python
`tools.p1_package_admission.admit` function. It returns all three pinned
byte strings or refuses; it does not parse or validate instances. Use the
existing POSIX parent-path trust and size requirements. Old exact package
pins remain admitted. Cross-version schema substitutions, a different Profile
instance, wrong or unsupported manifest pins all refuse.

P1.11c extends the same JS byte admission allowlist to this manifest without
another validator. The historical P1.10a receipt authority remains unchanged;
the [versioned receipt witness](../../tests/fixtures/p1-typed-receipt/README.md)
binds the updated handler and separately provisioned synthetic histories to
the two selected package versions. The same profile instance does not imply
that trusted history is compatible across releases. Normal unit checks use
the compiler double; actual Ajv qualification of the new package is separate.
No normative release, detached acceptance or P1/IAC exit.
