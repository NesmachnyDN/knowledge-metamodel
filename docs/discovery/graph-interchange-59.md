# Loss-aware semantic graph interchange discovery — #59

An OKP user viewing **Customer Service → Customer API** should be able to round-trip the supported graph through Markdown without losing the hidden **Customer record** or the service’s `reads` claim. The existing D05 mapping carries both claims. It has no representation for view membership, visibility or layout. A visible-only export can therefore be a useful projection, but it cannot stand in for the source graph.

## Scope and evidence

- Accepted [KMM develop `d160088f2b0cb7fb1155d15e820b93b099588e2b`](https://github.com/NesmachnyDN/knowledge-metamodel/tree/d160088f2b0cb7fb1155d15e820b93b099588e2b) and [shared CAD v4.3 `58bbc5de08b742036d9d1f5e5f46074d96e1e294`](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/58bbc5de08b742036d9d1f5e5f46074d96e1e294/docs/development/CAD.md).
- [#59](https://github.com/NesmachnyDN/knowledge-metamodel/issues/59) covers KMM-02/04/05/06, KAC-02/04/05/06 and IAC-04/05. The [integration contract](../integration/okp-contract.md) assigns supported mapping semantics to KMM and host adaptation, presentation and coordinated writes to OKP.
- Reused targeted evidence SHA-256 `e2c43fc7286a32889b7d22c49cc90d8a3f06facf26093347b9e94e5451606007` (combined receipt `kmm-59-graph-interchange-evidence-20261230.json`). Exact immutable input comparisons:
- Component receipt: `kmm-55-decision-dependencies-evidence-20261230.json`, SHA-256 `1d9ca55015252d8f6bec563775cc5f794436aad497decd189ae9b8eb3ed8c79c`; exact comparison `fa20fef68a9b8f8b4e4efe45c216f9b9c99e0165` → accepted BASE `d160088f2b0cb7fb1155d15e820b93b099588e2b`. Only `docs/discovery/decision-dependencies-55.md`, `docs/discovery/pattern-realization-56.md` changed. All other tracked tree entries (blob and mode), including transitive helpers, tests, fixtures, model/profile resources, dependency manifests and lockfiles, are identical.
- Component receipt: `kmm-57-evidence-structure-evidence-20261230.json`, SHA-256 `00425adb3df84f946482a68053cc66a1fb6bb3bf56eddf2166fa2b42940228ec`; exact comparison `704877f67f0995385c4eaa87e42de88d8f8abc4e` → accepted BASE `d160088f2b0cb7fb1155d15e820b93b099588e2b`. Only `docs/discovery/decision-dependencies-55.md`, `docs/discovery/evidence-structure-57.md`, `docs/discovery/pattern-realization-56.md` changed. All other tracked tree entries (blob and mode), including transitive helpers, tests, fixtures, model/profile resources, dependency manifests and lockfiles, are identical.

### Actual results reused from unchanged targeted checks

| Accepted paths                                                                                                                                               | Observed result                                                                                                                                                                                                                                                                  | Limit                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [tests/p1-package-consumer.test.mjs](../../tests/p1-package-consumer.test.mjs), [tests/p2-architecture-vectors.mjs](../../tests/p2-architecture-vectors.mjs) | 5/5 selected tests passed. Historical and D02 package admission and membership checks passed. Seven D04 graph mutations stopped before history or original resolution.                                                                                                           | The compiler double returns configured verdicts. The membership check compares excerpt results with and without claims. It supplies no evidence of inferred relations or absence. |
| [tests/p1-core-integrity.test.mjs](../../tests/p1-core-integrity.test.mjs), [tests/p2-markdown-mapping.test.mjs](../../tests/p2-markdown-mapping.test.mjs)   | 13/13 passed. Core checks covered graph invariants, history and original resolution. D05 preserved the modified candidate, paired evidence stances and integer value, handled a linked rename, rendered canonical field order and rejected designated malformed or lossy inputs. | The D05 equality test adds a second evidence association and changes a label. Field-order coverage reverses object keys, leaving arrays intact.                                   |

These results were reused without rerunning tests. The selected package checks excluded the directional preview test. The mapping tests exercised the codec directly. No new Ajv, host, general graph round-trip or semantic equivalence result is claimed.

## Frozen synthetic graph G59

Use [tests/fixtures/p2-architecture/candidate.json](../../tests/fixtures/p2-architecture/candidate.json) and [tests/fixtures/p2-architecture/originals.json](../../tests/fixtures/p2-architecture/originals.json) exactly as in `context("d02")` in `tests/p2-architecture-vectors.mjs`. Replace only `candidate_version` with `0.1.0-typed-candidate.2` and `candidate_id` with `urn:kmm:research:typed:candidate:0.1.0-typed-candidate.2`. Keep embedded Core `0.1.0-candidate.1` and all original bytes. Use [profiles/architecture-d02-research/manifest.json](../../profiles/architecture-d02-research/manifest.json) with trusted SHA-256 `fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46`.

**Source graph.** IDs below abbreviate `urn:kmm:example:p2:`. Each logical ID has the corresponding `-r1` revision. Types and predicates use the exact UUIDs in [profiles/architecture-d02-research/profile-base.json](../../profiles/architecture-d02-research/profile-base.json).

| Record                             | Frozen content                                                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `application`, `interface`, `data` | Application “Customer Service”, Interface “Customer API”, DataObject “Customer record”. Application priority is integer `1`. |
| `exposes-r1`                       | `application-r1` → `exposes` → `interface-r1`, supported by `ev-1` at `source-r1` UTF-8 bytes `[0, 53)`.                     |
| `reads-r1`                         | `application-r1` → `reads` → `data-r1`, supported by `ev-2` at `source-r1` UTF-8 bytes `[54, 96)`.                           |

**View membership.** The synthetic `V-api` contains all three entity revisions and both claim revisions. `V-data` contains `application-r1`, `data-r1` and `reads-r1` only. Membership references the source records by revision ID.

**Presentation.** `V-api` hides `data-r1` and `reads-r1`. It places `application-r1` at `(0,0)` and `interface-r1` at `(200,0)`. `V-data` shows every member, placing `application-r1` at `(0,0)` and `data-r1` at `(0,200)`. These view inputs sit outside the candidate. The unknown extension and reordered serialization are independent mutations below.

## Mapping fidelity matrix

| Construct                                  | Package and integrity boundary                                                                                 | D05 Markdown fidelity                                                                                                                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logical and revision IDs, labels, type IDs | Profile declarations constrain types. Trusted history checks known bindings.                                   | Explicit fields survive. Paths and ordinals are transport coordinates. Similar labels establish no equivalence.                                                                       |
| Directed claims and evidence               | Domain, range, references and evidence associations require layered checks. Membership alone creates no claim. | Separate subject and object links preserve direction. Fragment links pair positionally with stances. A bare arrow loses claim identity, revision and evidence.                        |
| Source and property                        | Original resolution needs trusted bytes. Priority belongs to Application.                                      | Carries digest, locator and integer value. Original bytes stay external. D05 requires `sha256` even though [Core JSON Schema](../../model/p1-core/core.schema.json) permits omission. |
| Membership, hiding, layout                 | No view contract in the candidate.                                                                             | Unsupported. Flattening visible members loses hidden records and distinctions between views.                                                                                          |
| Unknown fields and syntax                  | Undeclared meanings have no established mapping.                                                               | Exact field sets reject extensions. Free bodies, YAML aliases, unsafe integers and unsupported text are outside the subset.                                                           |
| Order and pins                             | Manifest and member bytes require exact verification.                                                          | Canonical field rendering, counted collections and contiguous ordinals preserve array order. Reordering pinned package bytes invalidates the digest.                                  |

[tools/p2-markdown-mapping.mjs](../../tools/p2-markdown-mapping.mjs) limits the collection to 256 notes including the bundle, each to 32,768 JavaScript string units, and text fields to 4,096. It checks link target kind, not profile domain or range. Callers must run [package admission](../../tools/p1-typed-core-admission.mjs) separately. [Core integrity](../../tools/p1-core-integrity.mjs) checks candidate records against known history. Omitted prior rows alone do not fail that comparison.

## Expected-only fixtures — unexecuted

Start each case from fresh G59. A supported no-op must recover the entire candidate exactly, including ordered endpoints, IDs, values, evidence and array order. Compare against G59 independently of admission. Every rejection blocks replacement and preserves originals.

| ID      | Input change                                                                                           | Expected disposition and reason                                                                                         |
| ------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| G59-P01 | Encode and decode the full candidate with D02 pin.                                                     | Preserve all ten notes’ records, including hidden `data-r1` and `reads-r1`. Report views outside mapping scope.         |
| G59-P02 | Reverse object key insertion order recursively, then reverse note-map iteration order before decoding. | Preserve candidate and canonical rendered fields. Ordinals recover collection order.                                    |
| G59-P03 | Remove `data-r1` and `reads-r1` from `V-api` membership only.                                          | Preserve source and `V-data`. View removal grants no deletion authority.                                                |
| G59-P04 | Move `interface-r1` to `(400,50)` and display both endpoints as “Customer”.                            | Preserve distinct IDs and both claims. Display aliases establish no semantic equivalence.                               |
| G59-N01 | Add `x_vendor: "blue"` to the `data` entity record.                                                    | Reject with `MAPPING_FIELDS`. Report the unsupported field before any loss.                                             |
| G59-N02 | Export only visible `V-api` entities and claims, recomputing counts.                                   | Reject as a no-op. The source comparison detects missing `data-r1` and `reads-r1` even if remaining references resolve. |
| G59-N03 | Swap subject and object links in `claim-0.md`.                                                         | Reject at admission for wrong domain. Both links still target entities.                                                 |
| G59-N04 | Delete `entity-2.md` while retaining `claim-1.md`.                                                     | Reject dangling link to `data-r1`.                                                                                      |
| G59-N05 | Change `ev-2` stance on `reads-r1` to `contradicts` under the same revision.                           | Reject known-history mutation. A valid stance token cannot authorize rebinding.                                         |
| G59-N06 | Substitute the historical candidate header under D02.                                                  | Reject release coordinates. No implicit upgrade.                                                                        |

## Product disposition under #63

- **REUSE** D05 and layered admission for the supported graph. Future OKP acceptance should recover all three entity revisions and both directed claims, with zero hidden-record deletions and zero accepted-content writes on rejection.
- **GAP** D05 cannot exchange views. Counts and history checks alone cannot prove full retention after a projection.
- **REJECT** visible-only replacement and label-based merging. G59-N02 and G59-P04 expose the respective loss risks.
- **DEFER** implementation until an approved consumer workflow requires view interchange or demonstrates loss through its normal entry point. The current evidence supports documentation only. No implementation issue was opened.

[#53](semantic-compatibility-53.md) owns directional compatibility and IAC-05 preview. [#54](derived-view-54.md) owns completeness and freshness. Visibility establishes neither. Use the [shared oracle](../integration/okp-oracle.json) for applicable IAC-04/05 acceptance. No normative, phase, package, pin or consumer change is proposed. Scope excludes RDF runtime, graph editor and coArchi writer.

## Professional knowledge contribution

Propose a standalone card on hidden records and projection loss, with a source card for the dated revisions and evidence above and a comparison of G59-P03 against G59-N02. Preserve the distinction between observed checks and unexecuted expectations.

Microsoft Ontology Playground is a historical reference in #59 only. No inspection, license determination, adoption or incorporation is claimed. Verify rights before any proposed reuse.

No intake or publication is claimed. The authorized intake owner must verify rights, deduplication, the actual «На разбор» folder, format, atomic handoff and receipt contract before submission. Batch identity, receipt and ingestion outcome remain pending.

Rollback consists of reverting `docs/discovery/graph-interchange-59.md`.
