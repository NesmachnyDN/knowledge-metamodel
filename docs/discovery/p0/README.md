# P0 discovery — comparative evidence (non-normative)

Status: proposed, not released, not product implementation. Issue [#1](https://github.com/NesmachnyDN/knowledge-metamodel/issues/1). Base: 2ce0a8ae532bdef5ec172d6bc7883ac79a59d77d. KMM-01–06 / KAC-01–06. Profile DOCS_ONLY. All inputs are synthetic original Apache-2.0 research examples; no private artifacts, legacy code, or product dependencies.

## Remediation status

The original evidence below is historical. See [R1–R6 remediation](remediation.md) and [bounded reproduction](remediation-protocol.md) for updated fixed 15-case oracle, native RDF constraints, scoped qualification semantics, mapping/migration safety, local package manifests and independent license/advisory findings. Author evidence is not independent closure; ADR remains Proposed and phase HOLD.

## Decision evidence

The common bundle has Application, Interface, Capability, typed exposes/supports claims, two evidence items with contradictory stances, a source revision, and separate coverage, confidence, freshness, maturity, lifecycle and review. Assessment revision equality to bundle revision and the L3 review marker are probe assumptions, not normative qualification policy.

Environment: Python 3.12.3, Node 22.23.2, uv 0.12.15. Repository baseline make setup and make quick passed. Experimental environment is separate. Exact research dependency locks are retained under locks; no KMM dependency or gate change. LinkML 1.12.0, runtime 1.12.1, Map 0.6.2, RDFLib 7.6.0, pySHACL 0.30.1, jsonschema 4.26.0, referencing 0.37.0, PyYAML 6.0.3, TGS CLI 0.35.0, Ajv 8.20.0, TypeScript 5.8.3.

| Test                                                                   | LinkML CLI and generated JSON Schema | Supplemental graph checks                                      |
| ---------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------- |
| Valid                                                                  | Accept                               | Accept                                                         |
| Missing label, wrong datatype, enum, empty evidence, wrong profile pin | Reject                               | Not applicable                                                 |
| Duplicate ID, cross-kind collision                                     | Accept                               | Pre-projection uniqueness rejects; RDF may collapse duplicates |
| Dangling or wrong-type target                                          | Accept                               | SHACL rejects                                                  |
| Missing evidence or source revision mismatch                           | Accept                               | SHACL rejects                                                  |
| Stale assessment or L3 without independent review marker               | Accept                               | SHACL rejects synthetic invariant                              |

All 14 structural outcomes agree in Python and Ajv, using identical generated schema bytes, SHA-256 509dd4258e6baaaf6ae534b630bf417a92bb5967bf62bca93b0e0dcdc7c094ac. Both runtimes and pySHACL ran in an unprivileged Linux network namespace (unshare -Urn) after provisioning. Generated JSON Schema uses draft 2019-09, unlike the earlier direct 2020-12 control. Ajv strict mode explicitly registers only the two annotation keywords version and metamodel_version. Generated Python, TypeScript and SHACL were emitted, not accepted as complete. Generated TypeScript compiles, but ArchitectureEntity.kind is string and accepts Unknown at compile time. Native LinkML RDF conversion failed for unprefixed instance IDs (Unknown CURIE prefix @base); passing @base as CLI prefix also failed NCName validation. Generated SHACL is unqualified; tested supplemental shapes use explicit RDF projection. This is not a decision to implement a general graph converter.

## Profile and migration

The architecture schema imports a separately versioned core. An enum-inheriting local extension was schema-valid but failed validation of inherited enum values; a separate local collection and class composing the architecture schema succeeded without changing core or architecture. Original profile rejects the extension. Both incompatible directions of v1 and v2 reject. LinkML Map strict validate-spec and forward/reverse map-data succeeded inside isolated network namespaces; no unrestricted evaluation. Rename kind to category, update profile pin, validate target and inverse, preserve all original IDs and compare recovered complete JSON to original. Original input checksum unchanged. Actual immutable product release and transactional failure recovery remain unqualified.

## Typed Markdown

TGS CLI 0.35.0 accepts TGS 0.7 input, exports SHACL with TGS 0.8 header. Valid architecture notes, required inherited label and wrong target type were tested; strict validator returned 0 for dangling link and duplicate explicit ID. This is consistent with the TGS documentation's gradual typing semantics, not sufficient for KMM release validation. Full bundle represented as 11 schema/data notes with first-class claims (ExposesClaim/SupportsClaim), ten native typed links, independent ID, profile pins and evidence metadata. Strict validation and official OKF export ran without network, no findings; the limited experiment decoder recovered exactly equal JSON and revalidated it. This proves supported synthetic subset only, not a general Markdown parser, full TGS conformance or all note transformations.

## Dependency and rights review

Direct installed metadata/license files: LinkML and Map Apache-2.0, runtime CC0-1.0, RDFLib BSD-3-Clause, pySHACL Apache-2.0, jsonschema, referencing, PyYAML, TGS CLI and Ajv MIT; TypeScript Apache-2.0. TGS spec text CC BY 4.0, schema/examples MIT per public specification. Initial RDFLib 7.5.0 resolution failed (LinkML requires >=7.6.0); corrected and hash locked. uv pip check: 110 packages compatible. Initial Ajv 8.17.1 reported GHSA-2g4f-4pwh-qvx6; upgraded to 8.20.0 and repeated all 14 cases offline successfully; npm audit reported 0 vulnerabilities. This does not imply absence of vulnerabilities. Python transitive metadata includes copyleft, unknown licenses, and license-file-only records; Python advisory and detailed transitive license review remain required before adoption/distribution. No dependency source or installed libraries distributed. Research locks are not runtime requirements.

## Remaining acceptance

| Criterion | Evidence                                                                       | Residual                                                                               |
| --------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| KAC-01    | LinkML, JSON Schema, TGS, pySHACL tests                                        | Formal full constraint coverage and generated SHACL loss assessment                    |
| KAC-02    | Separate version pins and composed local profile                               | Final identity convention and release package contract                                 |
| KAC-03    | Source revision, stance, scoped assessment and negative structural/graph cases | Independent subject review, exact scope/claim revision semantics and reviewer identity |
| KAC-04    | Full synthetic native Markdown round-trip                                      | Mapping boundary/rename/failure tests, supported syntax contract                       |
| KAC-05    | Strict forward/reverse standard migration, incompatible versions               | Immutable release package, preview/no-write and recovery acceptance                    |
| KAC-06    | Python/Ajv 14-case parity, identical SHA, OS isolation                         | Generated type fidelity and release-consumer contract review                           |

Verdict HOLD pending independent review, accepted ADR and approved acceptance contract. No P1 implementation or merge. Recommended architecture: [proposed ADR](../../adr/0001-metamodel-authoring-and-contracts.md). Reproduction steps and source snippets: [protocol](protocol.md). Earlier direct JSON Schema 2020-12 control and further raw evidence are recorded in issue #1.

## Public references

- [LinkML 1.12.0](https://pypi.org/project/linkml/1.12.0/), [generators](https://linkml.io/linkml/generators/), [JSON Schema generator limitations](https://linkml.io/linkml/generators/json-schema.html), [LinkML Map 0.6.2](https://pypi.org/project/linkml-map/0.6.2/).
- [Typed Graph Schema 0.7](https://typedgraph.org/spec/tgs/v0.7/), [CLI documentation](https://typedgraph.org/docs.html), [gradual typing and license](https://typedgraph.org/blog-typed-graph-schema.html).
- [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/json-schema-core), [Ajv](https://ajv.js.org/json-schema.html), [SHACL](https://www.w3.org/TR/shacl/), [pySHACL 0.30.1](https://pypi.org/project/pyshacl/0.30.1/).
- [PROV-O](https://www.w3.org/TR/prov-o/), [SKOS](https://www.w3.org/TR/skos-reference/), [DCMI Terms](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/), [Biolink model](https://biolink.github.io/biolink-model/), [OpenMetadata](https://docs.open-metadata.org/v1.12.x/api-reference/main-concepts/metadata-standard).
