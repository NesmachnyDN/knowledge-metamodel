# Heterogeneous evidence discovery — KMM #57

[Issue #57](https://github.com/NesmachnyDN/knowledge-metamodel/issues/57) addresses KMM-01/03/04/06, KAC-01/03/04/06 and IAC-01/04/06. [Issue #63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63) governs product disposition and the separate professional knowledge assessment.

- Accepted KMM `develop` at `704877f67f0995385c4eaa87e42de88d8f8abc4e`
- [Shared CAD v4.3](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e/docs/development/CAD.md) at `75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e`

**Finding.** Existing claim revisions can reference several fragments with different stances. The supported D05 note mapping preserves those associations. The evidence examined leaves open whether a consumer can recover the row and header context needed to interpret a cell, or locate a native figure. Losing either can change what a reviewer can conclude.

## Invented source section

The logical source is _Dispatch service deployment report_. The following section belongs to revision R1. The labels in the matrix are reading aids, with no assigned source coordinates.

### Production routing

Dispatch reads the Order record. Dispatch exposes the Tracking API in production. The table records interfaces exposed by each application in the indicated environment.

| Application | Production   | Staging      |
| ----------- | ------------ | ------------ |
| Dispatch    | Tracking API | Tracking API |
| Returns     | —            | Tracking API |

_Figure 1. Production routes at the same deployment snapshot as the table. A crossed arrow marks a disabled route._

The diagram shows a crossed arrow from Dispatch to the Tracking API and an ordinary arrow from Dispatch to the Order record.

In R2 the report says Dispatch no longer exposes the Tracking API in production. The Dispatch production cell becomes `—`, and the crossed arrow remains. The staging entry is unchanged.

## Frozen expected outcomes

These are **design expectations** for independent cases. The section and matrix were neither implemented nor executed. Assume exact entity revisions for each assertion and, where stated, resolvable fragments from the indicated original revision. The production context comes from the source. The existing relation alone carries no environment field.

| Case                       | Assertion and evidence                                                                                                                                  | Claim-relative stance                                                                  | Reviewed scope and coverage                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Single fragment            | R1 Dispatch reads Order record. Use the first sentence alone.                                                                                           | Sentence supports `reads`.                                                             | Unreviewed. Coverage unknown.                                                                              |
| Multiple fragments         | R1 Dispatch exposes Tracking API in production. Retain the table explanation, `Production` header, `Dispatch` row label and intersecting cell together. | The set supports `exposes` in context. The cell alone is insufficient.                 | Unreviewed. No staging coverage inferred.                                                                  |
| Ambiguous row or header    | Only `Tracking API` survives, or the row or column association is lost. The same text occurs three times.                                               | Unknown. Withhold the production assertion and report the missing context.             | No coverage credited.                                                                                      |
| Figure conflicts with text | R1 production exposure. Retain the second sentence and the caption with the diagram description.                                                        | Sentence supports. Caption and crossed arrow together contradict. Preserve both sides. | Conflict unresolved. No qualification inferred.                                                            |
| Locator unavailable        | R1 production evidence remains referenced, but the original revision is missing.                                                                        | Retain recorded stances. Resolution is unavailable, with no excerpt or substitute.     | Historical review remains recorded. Current evidence verification is blocked.                              |
| Changed revision           | R2 production exposure. Bind the new sentence and changed table context to R2. Preserve R1 separately.                                                  | R2 sentence contradicts exposure. The dash alone has no defined meaning.               | R1 review does not qualify R2. No stale current result.                                                    |
| Partial review             | A reviewer accepts only R1 Dispatch reading the Order record against the first sentence.                                                                | Support applies to that claim revision. Exposure evidence keeps its own stances.       | Coverage extends only to the reviewed reading claim. Production exposure and staging remain outside scope. |

The diagram description is invented prose. Its interpretation illustrates the conflict a reviewer would face. Native image evidence and its coordinates remain **UNKNOWN**.

## Existing KMM evidence

[ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md) separates structural validation, graph integrity and qualification. [ADR-0002](../adr/0002-stable-semantic-identifiers.md) separates normative semantic identities from knowledge records. The [core candidate schema](../../model/p1-core/core.schema.json) distinguishes logical source and revision, fragment and locator, claim and revision, and each fragment’s stance on that claim. It requires at least one association and permits `supports` and `contradicts`. It has no grouping rule for jointly necessary fragments, table semantics or reviewed scope.

The [P1 positive fixture](../../tests/fixtures/p1-core/candidate-positive.json) and [originals](../../tests/fixtures/p1-core/originals.json) show two revisions of source A and an independent source B with bytes identical to A’s first revision. `ev-2` contradicts `c1-r2` and supports `c2-r1`. The [architecture candidate](../../tests/fixtures/p2-architecture/candidate.json) instead has two supported claims with one fragment each. The [profile](../../profiles/architecture/README.md) defines `exposes` and `reads` and requires explicit claims for those relations.

The [integration contract](../integration/okp-contract.md) and [shared oracle](../integration/okp-oracle.json) supply the expected boundaries for revision changes and unavailable originals (IAC-01-04–06), extraction versus coverage (IAC-02-03) and stance reuse, changed review bindings and unsupported L3 (IAC-06-01–03). These are predeclared expectations. The [P1 conformance contract](../p1/core-conformance-contract.md) explicitly omits qualification and review from the initial witness.

### Measured checks

Supplied test evidence SHA-256 `00425adb3df84f946482a68053cc66a1fb6bb3bf56eddf2166fa2b42940228ec`. Node v22.23.2 TAP reported **13 passed, 0 failed, 0 skipped** across the two files below.

- [P1 integrity tests](../../tests/p1-core-integrity.test.mjs) exercised the [integrity tool](../../tools/p1-core-integrity.mjs). The base graph had no findings and each integrity mutation produced its designated finding. Known-history mutations and cross-kind reuse of a removed revision ID failed. Fresh identities passed. All three original fragments and the exact-end control resolved. Resolution negatives returned `REJECT` with null excerpt except I04, which returned `UNAVAILABLE` with null excerpt and preserved history. The resolver retained the BOM, rejected fallback to another source and malformed present digests, and allowed digest omission.
- [D05 mapping tests](../../tests/p2-markdown-mapping.test.mjs) exercised the [Properties mapping](../../tools/p2-markdown-mapping.mjs) with the [D02 manifest](../../profiles/architecture-d02-research/manifest.json). The test changed the fixture to typed candidate `.2`, changed a label and added the second fragment as contradicting the first claim. Ten notes decoded to the exact candidate without input mutation and re-encoded identically. `claim-0.md` paired `fragment-0` and `fragment-1` in order with `supports` and `contradicts`. The integer remained `1`. Renaming with updated links preserved IDs. Field order was canonical and distinct properties round-tripped.
- D05 rejected a missing stance partner, duplicate references, identities, ordinals and property pairs, ordinal gaps, missing notes, wrong or dangling links, malformed syntax, extra fields, unsupported body text, invalid values, ambiguous or invalid paths, size violations and wrong pins or versions. U+FFFE and U+FFFF and mismatched release coordinates failed in both directions. The mapping requires the source digest field even though the P1 resolver permits omission.

D05 preserves supplied references and stance pairs. It cannot establish that the supplied set retained every necessary header or that a stance is justified. Its closed note fields exclude review scope and native layout. Report missing context explicitly before relying on semantic equality.

## Format limits and product disposition

The core candidate supports `utf8-byte-range` with half-open offsets into exact original bytes. The shared fixture specifies Markdown byte ranges. Actual coordinates for this invented section are **UNKNOWN**. DOCX structural paths and cell ranges, PDF pages and geometry or text selectors, and figure regions are **UNKNOWN** here. No arbitrary DOCX, PDF, figure or Markdown-body round trip was demonstrated.

- **REUSE.** Under [OKP #138](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/138), a reviewer opening a production exposure claim should reach the canonical evidence for the exact source revision and extraction profile/options. Reuse fragment references across retrieval and review. Keep durable decisions separate from rebuildable search data.
- **GAP.** The packet supplies no OKP result showing that the reviewer can recover all four table components or see explicit loss when one is missing. Missing consumer inputs include qualified format locators, the pinned adapter’s evidence associations and review display, and actual publication outcomes.
- **DEFER.** Revisit under #138 when OKP supplies those inputs and the applicable P2 prerequisites are met. Coordinate extraction lineage with [#34](https://github.com/NesmachnyDN/knowledge-metamodel/issues/34) and scoped review with [#36](https://github.com/NesmachnyDN/knowledge-metamodel/issues/36). P2 depends on P1 and pinned IAC-03/04/05 evidence. Scoped qualification depends on P4 and IAC-06.
- **REJECT.** A parallel store, extra extractor or new locator would add complexity without demonstrated necessity. Revisit only if a qualified consumer case shows canonical evidence cannot preserve required context and a separately approved contract addresses that loss.

**Consumer acceptance target.** In authorized offline acceptance, match all seven rows for applicable supported inputs. Show every required fragment and both conflict stances, report each missing context or unavailable original explicitly, and produce zero fabricated excerpts, stale current hits or qualifications outside reviewed scope. Unsupported cases remain blocked. Track any demonstrated consumer defect through #138 and Product Alignment. No implementation acceptance is claimed.

## Professional knowledge and delivery boundary

The reusable lesson is how a repeated cell value loses meaning when its header or row disappears, and how a caption changes the interpretation of a diagram. This warrants a standalone comparison and source card under the [#63 knowledge decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035). The example is original synthetic text with no external binary attachment.

Intake was not performed. The authorized intake owner must verify `На разбор`, format, atomic handoff, receipt and rights, then deduplicate before submission. No batch receipt or ingestion outcome is available.

This discovery changes no normative schema, model, package, consumer pin, engine or phase. Rollback consists of reverting `docs/discovery/evidence-structure-57.md`.
