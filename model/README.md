# Model source and retained candidate resources

[ADR-0001](../docs/adr/0001-metamodel-authoring-and-contracts.md) selects the
authoring and validation approach. This directory owns the authored LinkML
source and derived, exact-pinned candidate resources, not parallel normative
schemas. No normative release is implied by candidate qualification.

| Directory                                                  | Responsibility                                                          |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| [p1-core](p1-core/README.md)                               | Historical authored Core and generated structural schema                |
| [p1-typed-core](p1-typed-core/README.md)                   | Typed Core and synthetic profile candidate                              |
| [p1-resource-identity](p1-resource-identity/README.md)     | Versioned technical resource IDs, retained package and binding evidence |
| [p1-explicit-identities](p1-explicit-identities/README.md) | Later explicit semantic-ID source and retained candidate package        |

The phase-labelled directories are established compatibility coordinates:
LinkML imports, schema/manifest hashes, consumer scripts and historical
reproduction depend on them. Do not rename or regenerate them during
documentation reorganization. Domain-specific candidates are in
[profiles/](../profiles/README.md). Actual normative version changes,
mappings and migrations require a separately reviewed compatibility contract.

## Earlier conformance and qualification references

See the [non-normative P1.2 core candidate](p1-core/README.md) for the authored
model, reproducibility receipt and local conformance checks.

See the [non-normative P1.3 local pin witness](../tests/fixtures/p1-local-pin/README.md)
for verified local admission and diagnostic examples; it is not a package specification.

See the [non-normative semantic ID strategy evidence](../docs/p1/semantic-id-strategy-evidence.md)
for the offline comparison; no canonical namespace is selected there.

See the [non-normative P1.4 registry and preview witness](../tests/fixtures/p1-registry-preview/README.md)
for exact-pinned synthetic examples and read-only split preview checks.

See the [non-normative P1.5 detached Core witness](../tests/fixtures/p1-detached-core/README.md)
for independent offline consumers of identical provisional bytes.

See the [non-normative P1.6 detached layered witness](../tests/fixtures/p1-layered-core/README.md)
for ordered structure, preprojection, trusted history and original-resolution checks.

See the [non-normative P1.7 derived binding witness](../tests/fixtures/p1-core-binding/README.md)
for traceable authored IDs and actual generated wire locations.

See the [non-normative local Core development candidate](../tests/fixtures/p1-local-dev-candidate/README.md)
for one offline local assembly and admission entry.

See the [optional native Core graph handoff](../tests/fixtures/p1-native-core/README.md)
for exact admission and native RDF representation checks on the same local sample.

See the [synthetic typed Core candidate](p1-typed-core/README.md) for the separate
typed root and independently pinned synthetic declarations.
