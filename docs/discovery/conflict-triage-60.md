# Predicate-aware conflict triage discovery — KMM #60

An OKP reviewer comparing two deployment notes needs to know whether they disagree about the same running service, describe different deployments, or report the same incident independently. KMM can preserve the claims and their evidence. The inspected constraints cannot determine which interpretation applies.

## Scope and baseline

[Issue #60](https://github.com/NesmachnyDN/knowledge-metamodel/issues/60) covers KMM-01/03/05, KAC-01/03/05 and IAC-06. The accepted baseline is KMM `develop` at `3f3ba63842ab05972e0bbb1683900a396eb43ba0` and [shared CAD v4.3 at `58bbc5de08b742036d9d1f5e5f46074d96e1e294`](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/58bbc5de08b742036d9d1f5e5f46074d96e1e294/docs/development/CAD.md).

The 2026-12-30 owner direction admits bounded synthetic discovery in the independent KMM lane. P1 remains open. Before dispatch, reconcile active ownership, actionable [#3](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3) work and ready product or IAC prerequisites, then refresh `develop`, applicable ADRs, scope and reuse rights. This document draws on the supplied baseline and original synthetic text. No private donor material or external artifact is incorporated. [Roadmap](../product/ROADMAP.md) · [Delivery policy](../development/SDD.md) · [Reuse catalog](REUSE.md)

## Synthetic deployment log

A team investigates restarts of the fictional Relay service during one UTC shift on 2026-12-30. Relay and Relay-2 are distinct logical services. East and West are distinct endpoints. For this scenario only, each service has at most one **active primary** per environment at any instant. It may have several **enabled routes** simultaneously. A **planned primary** expresses intent. These descriptions are local assumptions for review.

Each row below is an independent comparison. The two inputs are exact report fragments. For case `Tnn`, the left and right reports belong to independent logical sources `Tnn-A` and `Tnn-B`, each at revision 1, with distinct fragments and claim revisions. Each original consists solely of the corresponding cell text in UTF-8, excluding Markdown delimiters and trailing newline. The fragment spans `[0, byte length)` of that original. T09 is an explicit exception to both the source-identity and revision defaults: the left report is T09-A revision 1 and the right report is T09-A revision 2, from the same source. Their fragments and claim revisions remain distinct.

Times are UTC. State assertions apply throughout the indicated half-open validity interval. Event times identify reported instants. Each fragment supports its own assertion. Preserve the exact source revision, locator, claim revision and recorded stance even when another report challenges it.

## Frozen expected outcomes

**Unexecuted discovery cases.** These expectations await independent subject review. They are outside the shared oracle.

| ID  | Left report                                     | Right report                                                                   | Expected disposition and reason                                                                                                                              |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T01 | `Relay prod active primary East [09:00,11:00)`  | `Relay prod active primary West [10:00,12:00)`                                 | **Unresolved contradiction** on `[10:00,11:00)`. The same service and environment cannot have both primaries then. Neither report has established authority. |
| T02 | `Relay prod active primary East [09:00,10:00)`  | `Relay prod active primary West [10:00,12:00)`                                 | **Disjoint validity**. East ends before the first instant covered by West. No simultaneous conflict.                                                         |
| T03 | `Relay prod enabled route East [09:00,11:00)`   | `Relay prod enabled route West [10:00,12:00)`                                  | **Compatible**. The multivalued property permits both routes during the overlap.                                                                             |
| T04 | `Relay prod active primary East [09:00,11:00)`  | `Relay test active primary West [10:00,12:00)`                                 | **Distinct contexts**. Each environment has its own primary.                                                                                                 |
| T05 | `Relay prod active primary East [09:00,11:00)`  | `Relay-2 prod active primary West [10:00,12:00)`                               | **Distinct subjects**. The rule applies separately to each service.                                                                                          |
| T06 | `Relay prod active primary East [09:00,11:00)`  | `Relay prod planned primary West [10:00,12:00)`                                | **Different meanings**. A plan for West can coexist with observed operation on East.                                                                         |
| T07 | `Relay prod restart R17 at 10:15`               | `Relay prod restart R17 at 10:15`                                              | **Two reports of one occurrence**. Both independently cite R17, an occurrence ID assigned by the same shift register. Retain both sources and claims.        |
| T08 | `Relay prod restart R17 at 10:15`               | `Relay prod restart R18 at 10:45`                                              | **Separate occurrences**. The register assigns distinct IDs despite the shared restart topic.                                                                |
| T09 | `Relay prod active primary East [09:00,11:00)`  | `Correction to T09-A revision 1: Relay prod active primary West [09:00,11:00)` | **Explicit correction**. The author identifies the earlier assertion and exact scope. Preserve both revisions and show the correction for review.            |
| T10 | `Relay prod active primary East [09:00,11:00)`  | `Relay active primary West [10:00,12:00)`                                      | **Unknown**. The second environment is missing.                                                                                                              |
| T11 | `Relay prod preferred route East [09:00,11:00)` | `Relay prod preferred route West [10:00,12:00)`                                | **Unknown**. No rule establishes whether preferences are exclusive.                                                                                          |
| T12 | `Relay prod restart at 10:15`                   | `Relay prod restart at 10:15`                                                  | **Unknown occurrence identity**. Matching wording and minute precision cannot distinguish one restart from two.                                              |

For T09 the right report is `T09-A` source revision 2 and revises the same logical claim. Use distinct claim revisions T09-C1 (East) and T09-C2 (West). The first source fragment supports C1; the new fragment supports C2 and challenges the earlier East assertion in meaning. No recorded contradicts association is added to immutable C1. If recording that challenge, create a fresh East claim revision T09-C3 with the original fragment as supports and the new fragment as contradicts, leaving C1 and C2 and their associations intact. This is a separate historical evaluation, not automatic current selection. The correction establishes what the author revised; it grants no automatic latest-wins selection, event coreference or truth.

Logical identity tracks a service, source or claim across revisions. An immutable revision fixes particular content and bindings. An occurrence identifies something that happened. T07 and T12 demonstrate why even identical bytes cannot establish occurrence identity.

Overlap alone is insufficient. A contradiction requires matching subject, predicate, semantics and context, shared validity and incompatible assertions under a known rule. Missing context or predicate rules yield **unknown**. Missing data supplies no negative fact. Unknown is a triage outcome outside the existing stance enum.

## Existing constraints and measured evidence

[ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md) separates structure, integrity and qualification. [ADR-0002](../adr/0002-stable-semantic-identifiers.md) separates semantic declarations from record identities.

- [Core LinkML](../../model/p1-core/core.yaml) and [derived schema](../../model/p1-core/core.schema.json) bind `ClaimRevision` to exact entity endpoints, a relation type and at least one evidence association. The closed representation permits `supports` and `contradicts`. It has no validity interval, environment, correction link or occurrence binding. Locator offsets describe bytes. A scalar object per claim imposes no exclusivity across claims.
- [Core integrity](../../tools/p1-core-integrity.mjs) checks uniqueness, references, duplicate associations and nonempty ranges in `graphFindings`. `preservesKnownHistory` checks surviving bindings against trusted prior records. Omission establishes no withdrawal. `resolveOriginal` uses supplied revision bytes and checks a digest when present. Missing bytes yield no excerpt. These checks protect record integrity across the matrix without classifying conflicts.
- [D05 mapping](../../tools/p2-markdown-mapping.mjs) pairs fragments and stances by position. `uniqueProperties` rejects repeated entity-revision/property pairs regardless of value or ordinal. That restriction cannot distinguish T01 from T03 or accommodate T02’s time scopes. D05 maps integer properties and requires source digests. Its closed fields provide no contextual comparison.

### Reused targeted results

**Measured evidence (existing checks only):** kmm-57-evidence-structure-evidence-20261230.json, SHA-256 `00425adb3df84f946482a68053cc66a1fb6bb3bf56eddf2166fa2b42940228ec`, run on `704877f67f0995385c4eaa87e42de88d8f8abc4e`: 13 PASS, 0 FAIL, core integrity and Markdown mapping. Combined task evidence receipt `kmm-60-conflict-triage-evidence-20261230.json`, SHA-256 `d6308a7a28c353f83282dc56e9fb7ed75f5dc2ffb249b5696a95b2fb781bbd5e`. Exact whole-tree comparison through `3f3ba63842ab05972e0bbb1683900a396eb43ba0` changes only: `docs/discovery/decision-dependencies-55.md`, `docs/discovery/evidence-structure-57.md`, `docs/discovery/graph-interchange-59.md`, `docs/discovery/pattern-realization-56.md`. Every other tracked blob/mode entry is identical (including transitive test inputs, fixtures, model, tools and dependency locks). The conflict cases below are expected-only; these measured checks do not execute or qualify classification.

The supplied TAP results cover six [core integrity checks](../../tests/p1-core-integrity.test.mjs) and seven [Markdown mapping checks](../../tests/p2-markdown-mapping.test.mjs). All 13 passed. The input comparison found only four discovery documents added since the recorded run. Results were reused without rerunning. The checks exercised history mutations, exact original resolution, stance pairing, duplicate property rejection and pinned mapping. None executed T01–T12 or evaluated predicate, time, environment or event semantics.

## Product disposition under #63

- **REUSE** exact revision navigation and claim-relative evidence. The [core fixture](../../tests/fixtures/p1-core/candidate-positive.json) already uses `ev-2` with opposite stances on different claims. Require both passages and their distinct bindings in T01, T07 and T09.
- **GAP** a reviewer cannot recover the comparison rule from the inspected records alone. Revisit when an approved OKP workflow demonstrates one false conflict in T02–T06 or one missed conflict in T01 using its actual pinned inputs.
- **DEFER** implementation until that evidence and applicable prerequisites exist. Extend the existing consumer issue for a display-only gap. A portable semantic gap requires a separate owner-approved contract, compatibility assessment and independent regression review. Hold any such proposal pending approval.
- **REJECT** automatic equivalence, latest-wins and merging. T09 and T12 show the history and identity losses. Scope excludes clustering, inference services, new normative predicates or fields, runtime and oracle changes.

Future consumer acceptance requires all 12 dispositions and reasons, exact evidence navigation, zero false contradictions, zero silent merges and zero lost revisions. Independent review of the matrix remains pending. No implementation issue or acceptance is claimed.

[#31](https://github.com/NesmachnyDN/knowledge-metamodel/issues/31) owns grounding, [#57](evidence-structure-57.md) evidence structure and [#36](https://github.com/NesmachnyDN/knowledge-metamodel/issues/36) lifecycle and maturity. #60 owns contextual conflict classification. KMM-05 concerns model compatibility. Existing pins stand. [IAC-06](../integration/okp-contract.md#phase-dependencies-and-shared-acceptance) remains unaccepted. Track any linked delivery through [#63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63), Product Alignment and consumer acceptance.

## Professional knowledge and delivery

The comparison of T01–T04 and T07–T12 warrants standalone cards on scoped disagreement and occurrence identity, with a source card documenting the dated synthetic scenario, provenance and uncertainty. No external binary accompanies it.

[Knowledge intake](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035) remains pending. The authorized intake owner must verify rights, deduplication, the actual «На разбор» folder, format, atomic handoff and receipt contract before submission. Record batch identity, receipt and subsequent ingestion separately. No submission or publication is claimed.

Any PR requires `make quick`, hosted `make accept`, independent exact-base/HEAD full-diff review, protected expected-HEAD merge, post-merge CI, Product Alignment and Workspace Closure. Rollback consists of reverting `docs/discovery/conflict-triage-60.md`.
