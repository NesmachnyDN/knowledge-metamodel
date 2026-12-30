# Reference architecture pattern realization discovery — #56

An OKP reviewer examining a document-processing design needs to distinguish what the reference pattern requires, what the design proposes and what someone observed. The existing architecture profile can record two concrete, evidence-backed relationships in this example. The reviewer must read the source text to determine whether the design fits the pattern and whether an exception applies.

## Scope and evidence baseline

This synthetic discovery addresses KMM-01/02/03, KAC-01/02/03 and IAC-03 under [#56](https://github.com/NesmachnyDN/knowledge-metamodel/issues/56) and the product and professional knowledge decisions in [#63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63).

- Accepted KMM develop `05048e5ce1d3536e8a99123a32075d0d1a2bbe17` supplies the [SPEC](../product/SPEC.md), [ROADMAP](../product/ROADMAP.md), [architecture](../architecture/ARCHITECTURE.md), [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md), [ADR-0002](../adr/0002-stable-semantic-identifiers.md) and [OKP contract](../integration/okp-contract.md). Relative paths below refer to that tree.
- Shared [CAD v4.3](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e/docs/development/CAD.md) at `75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e` and [KMM SDD](../development/SDD.md) govern delivery. Active reservations, actionable [#3](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3) work and ready product or IAC prerequisites take priority in the independent KMM lane.
- Discovery evidence SHA-256 `2286dbc9d0586658f1cf3eacfd3362c20d7b25e05e3858bf69967dd40df65124`. The prior targeted test receipt has a separate digest below.

The example is original synthetic text. The ROADMAP’s archived architecture-assistant references motivate separating intent, observation and inference. ArchiMate remains a conceptual reference subject to rights under [REUSE.md](REUSE.md) and ADR-0001. No external vocabulary, diagram, architecture pack or archived private material is reused.

## Synthetic sources and fit

Each row gives a logical source ID, immutable revision and section locator followed by the complete synthetic statement for that section. These are discovery references. A serialized evidence fragment would require a UTF-8 byte range resolved against exact original bytes.

| Source        | Revision | Section | Statement                                                                                                                                                            |
| ------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pattern`     | `p1`     | P1      | Document intake pattern version 1.0 applies to submitted documents. Every submission requires text extraction so reviewers can search its contents.                  |
| `pattern`     | `p1`     | P2      | Language detection is optional. It can help route multilingual submissions.                                                                                          |
| `pattern`     | `p1`     | P3      | Every processing step must keep document text out of diagnostic logs. A documented exception may permit text for a named step and batch only.                        |
| `design`      | `d1`     | D1      | For batch B7, propose a local parser for text extraction because the submissions contain embedded text. Omit language detection because the batch uses one language. |
| `design`      | `d1`     | D2      | The parser and preview application should log document identifiers only. Both can produce previews.                                                                  |
| `decision`    | `e1`     | E1      | Permit the preview application to log one text sample for B7 during diagnosis of a rendering fault.                                                                  |
| `observation` | `o1`     | O1      | During B7, deployed application Parser-2 exposed the Intake API and read the Submitted Document. Its extraction output contained the submitted paragraph.            |
| `observation` | `o1`     | O2      | The preview application logged one text sample during B7 diagnosis. Parser-2 logged the submitted paragraph during B7 extraction.                                    |
| `observation` | `o1`     | O3      | A preview was produced by “the processor”. The observation gives no component identifier or supplier.                                                                |

**Fit.** P1 and D1 establish a candidate design for the required capability. O1 supports extraction by Parser-2 for the observed submission only. P2 and D1 justify omitting the optional capability. P3 applies across both applications. E1 covers the preview sample in O2. The parser’s logged paragraph falls outside that exception and demonstrates a scoped nonconformance. O3 leaves the preview producer unresolved.

## Frozen expectations for #56

These cases are expected-only review criteria. The negative column identifies conclusions to reject, including conclusions that the available evidence cannot settle.

| Case  | Evidence     | Expected positive reading                         | Reject                                                              |
| ----- | ------------ | ------------------------------------------------- | ------------------------------------------------------------------- |
| 56-01 | P1, O1       | Keep pattern 1.0 and Parser-2 distinct            | Treat the pattern as a deployed instance or Parser-2 as the pattern |
| 56-02 | D1 alone     | Extraction is proposed                            | Report deployment or execution                                      |
| 56-03 | P1, O1       | Extraction observed for one submission            | Assert coverage of every submission                                 |
| 56-04 | P2, D1       | Optional capability deliberately omitted          | Report nonconformance                                               |
| 56-05 | P3, E1, O2   | Preview sample falls within the B7 exception      | Extend the exception to Parser-2 or another batch                   |
| 56-06 | P3, E1, O2   | Parser logging violates the applicable constraint | Treat the exception as blanket compliance                           |
| 56-07 | P3, D2 alone | Actual logging remains unknown                    | Infer compliance or violation from the plan                         |
| 56-08 | D2, O3       | Leave both preview candidates unresolved          | Select a component by label or inferred topology                    |
| 56-09 | D1, O1, O3   | Supplier remains unknown                          | Infer a vendor or product from parser behavior                      |

## Existing representation and limits

The [core schema](../../model/p1-core/core.schema.json) and [core conformance contract](../p1/core-conformance-contract.md) separate `EntityRevision`, `SourceRevision`, `EvidenceFragment` and `ClaimRevision`. A claim binds exact subject and object revisions, a declared relation ID and evidence associations. `supports` and `contradicts` express stance relative to that claim. The [core fixture](../../tests/fixtures/p1-core/candidate-positive.json) demonstrates revision and stance separation.

The [architecture profile](../../profiles/architecture/README.md), [declarations](../../profiles/architecture/profile-base.json) and [candidate fixture](../../tests/fixtures/p2-architecture/candidate.json) support the following mapping of O1.

| Existing declaration | Synthetic use                                                                    |
| -------------------- | -------------------------------------------------------------------------------- |
| `Application`        | Parser-2 as a deployable application                                             |
| `Interface`          | Intake API as an explicit boundary                                               |
| `DataObject`         | Submitted Document as a logical data subject                                     |
| `exposes`            | Parser-2 to Intake API, supported by O1                                          |
| `reads`              | Parser-2 to Submitted Document, supported by O1                                  |
| `priority`           | Application-only integer ordering. It cannot express requiredness or compliance. |

The two claims can cite the same O1 fragment independently. Type membership supplies neither claim. Reading a document alone establishes neither extraction nor logging behavior. The profile lacks a typed pattern or capability and a way to express the fit assessment, prescription versus observation, applicability or exception scope. The source text preserves those distinctions for human review. Using `exposes` or `reads` to encode realization would change their meanings.

## Reused test evidence

The tested sources, fixtures, model and dependencies were unchanged from `fa20fef68a9b8f8b4e4efe45c216f9b9c99e0165` at the accepted base. The reused targeted receipt SHA-256 is `1d9ca55015252d8f6bec563775cc5f794436aad497decd189ae9b8eb3ed8c79c`.

[Package consumer tests](../../tests/p1-package-consumer.test.mjs) and [architecture vectors](../../tests/p2-architecture-vectors.mjs) recorded **5 passed, 0 failed** with a compiler double.

- Historical and D02 each exercised 17 package and layered admission outcomes and a separate membership check. Removing all claims preserved excerpt resolution without generating relationships.
- Seven D04 cases using D02 rejected graph defects before history or original resolution, including duplicate identities, unbound references and an empty range.

The [historical manifest](../../profiles/architecture/manifest.json) and [D02 manifest](../../profiles/architecture-d02-research/manifest.json) identify distinct research packages. Compatibility remains unknown in both directions. The receipt establishes neither actual Ajv behavior nor pattern semantic validation. The matrix was not executed or added to the [shared oracle](../integration/okp-oracle.json).

## Product disposition under #63

- **REUSE** the existing typed claims and source evidence for O1. Follow [#23](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23) on referent, record, prescription and execution distinctions.
- **GAP** A reviewer cannot filter the current typed records for applicable exceptions or distinguish proposed extraction from observed extraction. Coordinate scoped findings and evidence coverage with [#37](https://github.com/NesmachnyDN/knowledge-metamodel/issues/37).
- **DEFER** new types, profile extensions and plugin work until an OKP pilot demonstrates a review task that source navigation cannot satisfy. Revisit through the existing owners with measured failures and a bounded contract. Material normative work requires owner approval and remains on hold pending that decision.
- **REJECT** vendor inference, recommendations, catalogs, blueprint generation and automatic architecture assembly. The sources establish neither supplier identity nor a complete design. Reconsider supplier attribution only with explicit evidence and a consumer requirement.

A future OKP reviewer should be able to resolve all nine cases from the displayed evidence, identify the single parser violation and retain the unresolved preview attribution. Acceptance would require **9/9 expected readings**, exact source revision and excerpt navigation for every cited observation, and zero unsupported positive conclusions. This is a proposed consumer criterion, not a measured plugin result or additional P1 gate.

Before OKP P2 semantic implementation, the [integration contract](../integration/okp-contract.md#phase-dependencies-and-shared-acceptance) requires the actual pinned KMM package, offline IAC-03 parity and rejection cases, IAC-04 graph and mapping proof and IAC-05 read-only preview. Scoped qualification belongs to P4 and IAC-06. The synthetic gap alone justifies no implementation issue or phase acceptance.

## Professional knowledge and rollback

The reusable lesson is how to review a pattern against a design without confusing an approved exception with compliance. The source comparison and nine cases provide material for standalone knowledge and source cards. Separate intake remains pending verification of deduplication, provenance and rights, the authorized «На разбор» folder, format, atomic handoff and receipt contract. The knowledge intake owner should retry after verification. No batch submission, receipt or publication is claimed.

Scope is `docs/discovery/pattern-realization-56.md` only. No normative schema, model, package, consumer pin, engine, phase or PROD change. Roll back by reverting this document.
