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
discriminators is unchanged by construction. The Profile instance release
and package admission policies are unchanged; no new package is supported.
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
and reciprocal old/new structural rejection. No generated schema is committed
or adopted by this authoring step. LinkML, JSON Schema and the independently
reviewed actual hosted envelope remain the qualification route. No external
ontology, new dependency, normative release, consumer acceptance or IAC
closure. BFO-aligned, not BFO-dependent.
