# ADR-0001 — Authoring, validation and portable contracts

Status: Accepted (P0 complete). [Owner decision D-01–D-11](https://github.com/NesmachnyDN/knowledge-metamodel/pull/2#issuecomment-7538478726); [post-merge alignment and CI](https://github.com/NesmachnyDN/knowledge-metamodel/pull/2#issuecomment-7538520927). The proposal wording below preserves the reviewed P0 decision basis; actual model/package conformance remains due. Issue [#1](https://github.com/NesmachnyDN/knowledge-metamodel/issues/1). Evidence: [P0 comparative research](../discovery/p0/README.md), [R1–R6 remediation and proposed KAC-01–06 contract](../discovery/p0/remediation.md).

## Context and decision proposal

KMM needs one authoritative, open, platform-neutral, versioned semantic model. Distinguish authoring, structural validation, graph constraints, and semantic qualification. Recommend LinkML as the authoritative structural modeling language, not the sole semantic authority, over raw JSON Schema or note-native TGS. This remains conditional on explicit owner approval, review of evidence, generator loss and rights/security disposition. Publish pinned derived JSON Schema and only necessary additional standard graph constraints; use SHACL Core first, SPARQL where necessary. Use native LinkML RDF for the qualified subset with explicit class/slot identities and reference mapping; SHACL Core for supplemental graph constraints, SPARQL only for needed cross-record joins. Check revision-node identifier uniqueness before graph projection; do not silently substitute the historical experimental projection. One authoritative owner per invariant. Do not prescribe an RDF service, application-specific DSL, knowledge storage, or a required Markdown representation. Use LinkML Map as a candidate for bounded explicit migrations. TGS is an optional format mapping, not a semantic authority. Retain direct JSON Schema as a fallback if LinkML complexity outweighs practical benefit.

## Consequences and limits

- Author core and independently versioned composed profiles (not inherited enum extension), retain stable semantic identifiers independent of serialization or release URIs; exact immutable revision, profile, import, root-class, dialect and digest pins. Do not use implicit latest. Derive representation artifacts from the same source, not a parallel normative schema.
- Structural validation is not graph integrity or independent knowledge qualification. Entity and claim identities/revisions, source identity/revision/locator, reusable evidence and claim-relative stance, scoped maturity, coverage, confidence, freshness, lifecycle and review actor/type/independence/outcome/time remain separate. Historical validity is distinct from current eligibility. No inferred truth, coverage or permission. Preserve conflicting evidence.
- Generated JSON Schema is 2019-09 in the tested generator; do not relabel it as 2020-12. Generated TypeScript widens enum values; generated Python coerces values and accepts invalid patterns and dangling references. Python jsonschema and Ajv independently validate exact local JSON Schema bytes; generated types are advisory only. Generated RDF/SHACL must be qualified; no hidden handwritten replacement.
- LinkML Map may be used only with verified exact source/target pins and digests, validated source, isolated transformation, validated target, publication only on success and preserved original/recovery; strict transform exit zero can still produce invalid output; no implicit migration or unrestricted evaluation. No product dependency or implementation is approved by this proposal. Research/build toolchain is not distributed or required at runtime; unresolved license/provenance findings remain non-adopted. Review rights of actual released artifacts.

## Coordinated consumer contract

The [KMM–OKP integration contract](../integration/okp-contract.md) defines semantic ownership, source/evidence identity, immutable local packages and IAC-01–06. KMM P1/P2 deliver the first actual local contract and bounded consumer/preview evidence before OKP P2 semantic implementation. OKP P1 lexical search does not require KMM runtime. Cross-project alignment review applies to shared boundary changes; no duplicate normative schema or mandatory graph service. The detailed integration contract remains proposed with this ADR; actual integration conformance is not yet demonstrated.

## Alternatives and reuse

Raw JSON Schema is a simpler independently usable control; graph and semantic constraints need separate treatment. TGS demonstrates a restricted typed Markdown subset but passes dangling links and duplicate IDs; combined pre-export syntax, identity, link and semantic-equality checks are required, and current CLI output version differs from input specification. SHACL provides graph validation but not an application data contract alone. Map PROV-O, SKOS and DCMI Terms where sufficient; inspect Biolink and OpenMetadata for model maintenance; ArchiMate is conceptual reference only pending rights. No imported private code, custom DSL, universal ontology, or mandatory service.

## Proposed acceptance contract before P1

The detailed, measurable KAC-01–06 matrix in [remediation](../discovery/p0/remediation.md#kac-0106-proposed-acceptance-contract) is the decision candidate; historical evidence is not product acceptance.

1. Confirm exact semantic identity/claim/scope/version invariants by independent subject review; distinguish proposed semantics from accepted.
2. Confirm one authoritative source, deterministic derivations, explicit loss matrix and required graph constraints. Fix or explicitly delimit RDF/SHACL projection and generated type limitations.
3. Approve local release bundle contract: immutable pins and digest manifest, no mandatory remote resolution, Python and TypeScript runtime parity, positive and negative tests.
4. Approve supported Markdown mapping and failure modes; demonstrate controlled incompatible version migration with source/target validation, no-write preview and recoverable original.
5. Verify exact source and dependency licenses/advisories, quality gates and independent exact-HEAD review. Obtain explicit owner acceptance of ADR and phase contract. No P1 or merge before authorization.

Supersession: none. This is a decision proposal, not authority to change product semantics.
