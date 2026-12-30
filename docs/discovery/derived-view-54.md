# Derived knowledge view discovery

An architect checking an inventory needs to distinguish “no matching records in the complete inventory” from “the inventory could not establish whether any match.” The fixture comparison returned zero matches for the original selection. The locked Core JSON Schema accepted the same empty representation in all nine cases. A separate synthetic reference oracle distinguished completeness and freshness in all nine. **The oracle illustrates proposed consumer behavior. It is not a KMM implementation.**

## Baseline and evidence

- Accepted [KMM develop `4374693d781a3d75d9fe13d2c14c7a7545869b0c`](https://github.com/NesmachnyDN/knowledge-metamodel/tree/4374693d781a3d75d9fe13d2c14c7a7545869b0c) and [shared CAD v4.3 `9a5f5096e8306ba8050e02cf7a3a573a37117c1f`](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/9a5f5096e8306ba8050e02cf7a3a573a37117c1f/docs/development/CAD.md).
- [#54](https://github.com/NesmachnyDN/knowledge-metamodel/issues/54) covers KMM-01/03/06, KAC-01/03/06 and IAC-04/06. [#63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63) requires a product disposition and an independent assessment of professional knowledge value.
- Observed synthetic probe evidence hash `14f8d2b1606168000379ea786c75360f7f72cc105335d65ce1bf646da2d0d40a`.
- Exact inputs were the [Core JSON Schema](https://github.com/NesmachnyDN/knowledge-metamodel/blob/4374693d781a3d75d9fe13d2c14c7a7545869b0c/model/p1-core/core.schema.json) and [positive fixture](https://github.com/NesmachnyDN/knowledge-metamodel/blob/4374693d781a3d75d9fe13d2c14c7a7545869b0c/tests/fixtures/p1-core/candidate-positive.json). The [locked conformance harness](https://github.com/NesmachnyDN/knowledge-metamodel/blob/4374693d781a3d75d9fe13d2c14c7a7545869b0c/tests/check_p1_core_linkml.py) establishes the Draft 2019-09 validation route.

## Typed inventory and immutable dependencies

The synthetic selection compared `type_id` across the fixture’s three entity revisions. The probe recorded `type=urn:kmm:example:p1:type-none` and **0 matches**. The fixture contains `urn:kmm:example:p1:app-r1` and `urn:kmm:example:p1:app-r2` of type `urn:kmm:example:p1:type-app`, and `urn:kmm:example:p1:api-r1` of type `urn:kmm:example:p1:type-interface`. The selection token is absent from the fixture’s type values. The probe establishes neither a declared profile type for that token nor an inventory of current entities.

The reference oracle’s pinned example used model `0.1.0-candidate.1`, selection `type=urn:kmm:example:p1:type-none`, source `A → A-r1` and claim `c1 → c1-r1`. The corresponding fixture identities are `urn:kmm:example:p1:source-a` → `urn:kmm:example:p1:source-a-r1` and `urn:kmm:example:p1:c1` → `urn:kmm:example:p1:c1-r1`. The claim links `urn:kmm:example:p1:app-r1` to `urn:kmm:example:p1:api-r1` through `urn:kmm:example:p1:exposes`. Its evidence refers to source revision `urn:kmm:example:p1:source-a-r1` at UTF-8 bytes `[0, 27)`.

The fixture also contains `urn:kmm:example:p1:source-b-r1` with the same digest as `urn:kmm:example:p1:source-a-r1` under a distinct logical source. The unrelated change adds `B → B-r2` to the oracle’s current sources while retaining `A → A-r1`. `B-r2` is a synthetic oracle input absent from the fixture.

### Claim-relative evidence observed

| Claim revision             | Fragment                  | Stance        |
| -------------------------- | ------------------------- | ------------- |
| `urn:kmm:example:p1:c1-r1` | `urn:kmm:example:p1:ev-1` | `supports`    |
| `urn:kmm:example:p1:c1-r2` | `urn:kmm:example:p1:ev-2` | `contradicts` |
| `urn:kmm:example:p1:c2-r1` | `urn:kmm:example:p1:ev-2` | `supports`    |

The last two revisions share `urn:kmm:example:p1:app-r2` and `urn:kmm:example:p1:api-r1` as endpoints. Their relations are respectively `urn:kmm:example:p1:exposes` and `urn:kmm:example:p1:does-not-expose`. The same fragment from `urn:kmm:example:p1:source-a-r2` at UTF-8 bytes `[0, 37)` contradicts the first claim and supports the second. Preserve both associations without deciding truth or ranking claims.

## Measured structural validation

Locked `jsonschema` 4.26.0 accepted the positive fixture and accepted `claim_revisions: []`. It rejected undeclared view fields. The closed Core root requires the claim array but sets no minimum length for it. Each included claim requires at least one evidence association.

The validator checked structure only. It did not establish selection membership, inventory completeness, dependency validity, access, truth or qualification.

## Synthetic reference oracle

The oracle assumed an empty result in all nine cases. It did not read the match count or evaluate the selection. The separate fixture comparison measured zero matches only for the original selection. The probe did not reevaluate the changed selection `type=app`.

The oracle returned `UNKNOWN` if either declared scope or observed coverage was `None`, then `PARTIAL` if the two sets differed. For equal sets it compared the current model and selection with the pins and checked the current revision of each pinned source and claim. Any mismatch yielded `STALE`. Otherwise it returned `COMPLETE_EMPTY`. The extra source `B` had no pin to compare.

Each row uses the pinned example above for all current inputs except the substitutions or addition shown. The expected and actual columns report the separate synthetic oracle. The final column reports the locked schema’s actual result for the same empty representation in each case.

| Case                  | Declared scope | Observed coverage | Current inputs                    | Expected         | Actual           | Core structure |
| --------------------- | -------------- | ----------------- | --------------------------------- | ---------------- | ---------------- | -------------- |
| `complete_empty`      | `{A}`          | `{A}`             | All pins                          | `COMPLETE_EMPTY` | `COMPLETE_EMPTY` | Accepted       |
| `incomplete_empty`    | `{A,B}`        | `{A}`             | All pins                          | `PARTIAL`        | `PARTIAL`        | Accepted       |
| `unknown_scope`       | `None`         | `{A}`             | All pins                          | `UNKNOWN`        | `UNKNOWN`        | Accepted       |
| `inaccessible_source` | `{A}`          | `None`            | All pins                          | `UNKNOWN`        | `UNKNOWN`        | Accepted       |
| `changed_source`      | `{A}`          | `{A}`             | Source `A → A-r2`                 | `STALE`          | `STALE`          | Accepted       |
| `changed_model`       | `{A}`          | `{A}`             | Model `other-model`               | `STALE`          | `STALE`          | Accepted       |
| `changed_selection`   | `{A}`          | `{A}`             | Selection `type=app`              | `STALE`          | `STALE`          | Accepted       |
| `changed_claim`       | `{A}`          | `{A}`             | Claim `c1 → c1-r2`                | `STALE`          | `STALE`          | Accepted       |
| `unrelated_change`    | `{A}`          | `{A}`             | Sources `A → A-r1` and `B → B-r2` | `COMPLETE_EMPTY` | `COMPLETE_EMPTY` | Accepted       |

**9 of 9 oracle outcomes matched.** Complete coverage and current dependencies support a scoped finding of zero matching records when the evaluated selection returns zero matches. Proven absence beyond that inventory requires separate evidence. `PARTIAL` means known incomplete coverage. `UNKNOWN` means coverage could not be established. Inaccessibility was a synthetic input with no inference about permissions. `STALE` means the previous result cannot answer the current question. An unrelated change preserves the complete empty result.

## Fit, gaps and ownership

| Concern         | Existing fit                                                                          | Consumer responsibility or gap                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Definition      | Entity revisions carry type IDs.                                                      | Declare scope, eligible revisions and exact selection. Core has no view definition.                                                    |
| Result evidence | Source revisions, fragments, locators and claim-relative stances preserve provenance. | Retain the evaluated inventory and coverage evidence even when zero records match. An empty claim array carries no coverage finding.   |
| Freshness       | Immutable revision references and a model version identify inputs.                    | Compare current dependencies with the recorded pins, preserve historical results and distinguish relevant changes from unrelated ones. |
| Qualification   | Accepted architecture separates coverage, freshness, review and authorization.        | Keep these decisions independent. Portable qualification semantics remain gated at P4.                                                 |

The [Core conformance contract](../p1/core-conformance-contract.md), [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md), [ADR-0002](../adr/0002-stable-semantic-identifiers.md) and [integration contract](../integration/okp-contract.md) establish these boundaries. The [shared IAC oracle](../integration/okp-oracle.json) is separate from this probe.

## Product disposition under #63

- **REUSE** existing typed identities and revision-bound evidence as inputs to a future consumer assessment.
- **GAP** the same structurally valid empty representation admits four distinct outcomes. A consumer needs explicit scope, coverage evidence and dependency comparison.
- **DEFER** implementation until an approved consumer scenario supplies those inputs and applicable package, graph and mapping prerequisites. Revisit portable semantics if a consumer demonstrates a need to exchange the assessment across products. Any material KMM change requires a separate owner-approved contract.
- **REJECT** inferring absence from an empty array or treating structural acceptance as freshness. The nine measured cases demonstrate the ambiguity.

Future consumer acceptance requires **9 of 9** exact outcomes at the consumer’s normal entry point, zero absence findings for partial, unknown or stale results, and preservation of all three claim–fragment stances. The user must be able to distinguish a current scoped zero from uncertainty and outdated results. Record exact package pins and compatibility, verify applicable IAC-04 integrity and mapping obligations, and reserve IAC-06 qualification acceptance for P4.

This is a justified documentation-only finding. No implementation issue was opened. Scope excludes a query engine, materialized view, cache, index and UI. No normative model, package, consumer pin, phase or acceptance change is proposed. **Rollback** by reverting the document change to `docs/discovery/derived-view-54.md`.

## Professional knowledge contribution

Propose a standalone Markdown batch on scoped absence, dependency freshness and claim-relative contradiction, with a source card and comparison of structural validation against the synthetic oracle. Preserve the cited revisions, evidence hash, uncertainty and rights status. [Semantic MediaWiki](https://github.com/SemanticMediaWiki/SemanticMediaWiki/tree/1a7cec6367436009fbef32ee0e2d0471e8674a57) is solely a conceptual citation from #54. Rights were not verified and no artifacts were imported.

**Intake was not performed.** The authorized intake owner must verify the actual «На разбор» folder, format, atomic handoff and receipt contract, deduplicate against existing knowledge and intake, and verify rights before retaining any original attachment. Record batch identity, receipt and subsequent ingestion outcome separately. No submission or publication is claimed.
