# Architecture — discovery baseline and accepted boundaries

[ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md) records accepted P0 authoring and validation decisions. The following candidate wording preserves the discovery basis; it does not qualify remaining proposed technology or release artifacts.

Separate universal semantics, domain profiles and format mappings. Reuse existing language/tooling: evaluate LinkML, Typed Graph Schema and JSON Schema; use SKOS, Dublin Core and PROV-O mappings where sufficient; ArchiMate as a domain reference subject to rights. No redundant normative representation, custom DSL, RDF service or code generation machinery without demonstrated need.

```mermaid
flowchart TD
    S[Existing standards] --> C[Core knowledge semantics]
    C --> P[Domain profiles]
    P --> M[Format mappings]
    M --> V[Validated release artifacts]
    V --> A[Consumers including OKP]
```

Core: entity identity, properties, typed relations, claims, evidence/source revision, aspects, coverage, maturity, lifecycle, review and classification. Start with a small enterprise/solution architecture profile. Distinguish L1 registration, L2 scoped readiness, L3 independently qualified scope; coverage, confidence, freshness, expert approval and risk are separate. Do not infer full coverage or authorization. Model maturity applies to exact scope/version. Preserve stable identifiers and immutable release pins; explicit compatibility and migration, no implicit latest. Model version, profile version, application version and knowledge revision are distinct. One authored model, derived schemas/docs where supported. LinkML Map or other existing transformation tooling is a candidate. Actual format and language require reviewed P0 PoC.

The [KMM–OKP integration contract](../integration/okp-contract.md) specifies producer/consumer ownership, local package boundary and synchronized milestones. OKP is the first reference consumer, not a normative dependency.
