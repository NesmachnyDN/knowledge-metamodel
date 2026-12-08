# ADR-0001 — Authoring, validation and portable contracts

Status: Proposed (P0; not accepted). Issue [#1](https://github.com/NesmachnyDN/knowledge-metamodel/issues/1). Evidence: [P0 comparative research](../discovery/p0/README.md).

## Context and decision proposal

KMM needs one authoritative, open, platform-neutral, versioned semantic model. Distinguish authoring, structural validation, graph constraints, and semantic qualification. Prefer LinkML as canonical authoring candidate over raw JSON Schema or note-native TGS, conditional on review of evidence and acceptable generator loss, dependency licensing and security. Publish pinned derived JSON Schema and only necessary additional standard graph constraints; use SHACL Core first, SPARQL where necessary. Check identifier uniqueness before graph projection. Do not prescribe an RDF service, application-specific DSL, knowledge storage, or a required Markdown representation. Use LinkML Map as a candidate for bounded explicit migrations. TGS is an optional format mapping, not a semantic authority. Retain direct JSON Schema as a fallback if LinkML complexity outweighs practical benefit.

## Consequences and limits

- Author core and independent profiles, retain stable semantic identifiers and explicit model/profile/knowledge revisions. Do not use implicit latest. Derive representation artifacts from the same source, not a parallel normative schema.
- Structural validation is not graph integrity or independent knowledge qualification. Evidence, assertions, source revision, scope, coverage, confidence, freshness, human review and independent review remain separate. No inferred truth, coverage or permission. Preserve conflicting evidence.
- Generated JSON Schema is 2019-09 in the tested generator; do not relabel it as 2020-12. Generated TypeScript widens enum values; do not claim type safety without runtime checks. Generated RDF/SHACL must be qualified; no hidden handwritten replacement.
- LinkML Map may be used only with explicit source/target pins, verified preview and recovery; no implicit migration or unrestricted evaluation. No product dependency or implementation is approved by this proposal.

## Alternatives and reuse

Raw JSON Schema is a simpler independently usable control; graph and semantic constraints need separate treatment. TGS demonstrates native typed Markdown but passes dangling links and duplicate IDs, and current CLI output version differs from input specification. SHACL provides graph validation but not an application data contract alone. Map PROV-O, SKOS and DCMI Terms where sufficient; inspect Biolink and OpenMetadata for model maintenance; ArchiMate is conceptual reference only pending rights. No imported private code, custom DSL, universal ontology, or mandatory service.

## Proposed acceptance contract before P1

1. Confirm exact semantic identity/claim/scope/version invariants by independent subject review; distinguish proposed semantics from accepted.
2. Confirm one authoritative source, deterministic derivations, explicit loss matrix and required graph constraints. Fix or explicitly delimit RDF/SHACL projection and generated type limitations.
3. Approve local release bundle contract: immutable pins and digest manifest, no mandatory remote resolution, Python and TypeScript runtime parity, positive and negative tests.
4. Approve supported Markdown mapping and failure modes; demonstrate controlled incompatible version migration with source/target validation, no-write preview and recoverable original.
5. Verify exact source and dependency licenses/advisories, quality gates and independent exact-HEAD review. Obtain explicit owner acceptance of ADR and phase contract. No P1 or merge before authorization.

Supersession: none. This is a decision proposal, not authority to change product semantics.
