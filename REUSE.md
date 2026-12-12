# Reuse catalog

| Candidate                        | Study                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| LinkML                           | Existing modeling language, generators and validation      |
| Biolink Model                    | Versioned domain model, stable identifiers and deprecation |
| Typed Graph Schema               | Typed Markdown graph and Obsidian mapping                  |
| JSON Schema / SHACL              | Structure and graph constraints                            |
| LinkML Map                       | Declarative migrations                                     |
| SKOS / Dublin Core / PROV-O      | Taxonomy, metadata, provenance semantics                   |
| ArchiMate                        | Architecture concepts, rights and mapping                  |
| OpenMetadata                     | Modular entity and relation schemas                        |
| Rubric / Fileclass / Breadcrumbs | Practical note validation, migration and typed links       |

Each adoption records exact source/version, licenses, fit and limitations. Existing owner-controlled semantic models are reference inputs, not an accepted DSL or loader. Retain useful concepts, evidence, scoped maturity, compatibility invariants and test scenarios; do not import private material or historical repository content. New project with clean history. No generated artifacts until authoritative schema/toolchain is chosen.

## Ontology alignment

**BFO-aligned, not BFO-dependent.** The
[bounded desk-research receipt](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23#issuecomment-7643047122)
and subsequent predesign in [issue #23](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23)
are design references. Use original KMM meanings, stable local IDs (ADR-0002),
LinkML/JSON Schema and existing integrity checks. No external ontology,
reasoner, IRI resolution, mandatory mapping or copied axioms are required.

| Reference and inspected release                                                                                                                                  | Disposition for KMM                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| [BFO 2020, pinned TTL](https://github.com/BFO-ontology/BFO-2020/blob/bd1fb61c5fa4e358fc9690f0d214b1ac63fae594/21838-2/owl/bfo-core.ttl); upstream CC BY 4.0      | Separate persisting referents from executions, content from carrier. Do not equate KMM revisions with BFO categories.             |
| [CCO v2.2, Information Entity](https://github.com/CommonCoreOntology/CommonCoreOntologies/blob/v2.2/src/cco-modules/InformationEntityOntology.ttl); BSD-3-Clause | Separate descriptive, prescriptive and designative content; do not impose disjointness on compound documents or KMM record kinds. |
| [IAO v2026-03-30](https://github.com/information-artifact-ontology/IAO/blob/v2026-03-30/iao.owl); CC BY 4.0                                                      | Aboutness is not evidence stance, factual truth or locator resolution.                                                            |
| [IOF Release_202603 Core](https://github.com/iofoundry/ontology/blob/Release_202603/core/Core.rdf); MIT                                                          | Separate plan from execution, role from bearer; defer capability/function equivalence.                                            |
| [RO v2026-09-04](https://github.com/oborel/obo-relations/blob/v2026-09-04/core.obo); CC0                                                                         | Endpoint, direction and temporal scope matter; no generic parthood closure or automatic realization.                              |
| [OBO principles](https://obofoundry.org/principles/fp-000-summary.html); living guidance                                                                         | Adopt definition, scope, version and stewardship discipline through ADR-0002; no OBO membership/PURL requirement.                 |

These source-level license declarations and provenance are recorded in the
research receipt, not redistribution clearance. No external term mapping has
passed exact-equivalence admission. All mappings remain absent by default;
do not infer equivalence from similar labels. No external artifacts included.

P2a applies the separation of referent, record, evidence and claimed relation:
Interface and DataObject membership do not prove exposes or reads. Further
P2 design follows the existing S1-S8 predesign: distinguish an actual-state
assertion from a requirement about a specific Application/Interface pair,
preserve contradictory claims and original evidence; do not infer actual
exposure from a prescription. Defer new types, cardinality design, mapping
and preview implementation until applicable P1 exit and a reviewed bounded
contract; Q1-Q11 remain research questions, not executed conformance tests.
The shared IAC contract/oracle stays unchanged; OKP lexical search remains
independent. No ontology conformance or phase acceptance is claimed.
