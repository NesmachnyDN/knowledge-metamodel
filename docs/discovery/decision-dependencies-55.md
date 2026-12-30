# Architecture decision dependency discovery — #55

The existing core can preserve a directed, revision-bound claim and its evidence. The architecture profile can express what an application exposes or reads. It cannot distinguish an advisory influence from a mandatory prerequisite between decisions, or say which decision replaces another in a particular context. An OKP reader can inspect the original rationale, but a portable typed query cannot reliably answer why a proposed design is blocked.

## Scope and baseline

[Issue #55](https://github.com/NesmachnyDN/knowledge-metamodel/issues/55) covers KMM-01/02/03, KAC-01/02/03 and IAC-03/06. [Issue #63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63) requires separate product and professional knowledge dispositions.

- Accepted KMM `develop` at `fa20fef68a9b8f8b4e4efe45c216f9b9c99e0165`. Paths below are relative to that revision. [Product specification](../product/SPEC.md) · [Roadmap](../product/ROADMAP.md) · [Acceptance](../product/ACCEPTANCE.md)
- Shared CAD v4.3 at `75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e`. The independent KMM lane gives priority to active reservations, actionable #3 remediation and approved ready product or IAC prerequisites. [Shared CAD](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/75aeec6ab2265b413862f1d3c7f0ff5b21d0d46e/docs/development/CAD.md) · [KMM delivery policy](../development/SDD.md)
- ADR-0001 separates structure, graph integrity and qualification. ADR-0002 separates stable semantic declarations from knowledge records and release identities. [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md) · [ADR-0002](../adr/0002-stable-semantic-identifiers.md)

## Synthetic scenario

A customer service serves an internal support console and an external partner portal. Two decisions concern the same customer record. The identifiers below are fixture shorthand, independent of titles and filenames.

**A@1** selects a live lookup through the Customer API for both audiences. It rejects a nightly export because corrections could take a day to appear. The internal console still needs immediate corrections.

**B@1** selects a cached partner view to reduce repeated API calls. It explicitly supersedes A@1 **for partner reads only**. A@1’s freshness rationale influences B@1’s proposed refresh interval. That influence is advisory. B@1 also requires the live lookup defined by A@1 to remain available for partner cache misses. The replacement concerns the default read path, while the prerequisite concerns fallback.

The open question is which authority can approve serving a cached record after a customer withdraws consent. B@1 explicitly requires an authorized answer before cached partner reads can be adopted. The synthetic review record says the authority is unresolved. The fallback is available in the baseline. Only the consent condition blocks adoption in this scenario.

The decision note is logical source `S`, with immutable source revision `S@1`. Its passages `F1` and `F2` record A’s rationale and B’s conditions. A separate review source `R@1` supplies `F3` for the unresolved authority. Each fragment denotes a locator in its own exact source revision. The decisions are referents, and `A@1` and `B@1` identify their knowledge revisions. A claim revision such as `C@1` records the assertion that B@1 requires A@1’s fallback, with `F2` supporting that assertion. The note, decision, assertion and evidence have distinct identities. These are conceptual inputs for the matrix, with no fabricated byte offsets or serialized profile declarations.

## Frozen expected-only matrix

Each row starts from the baseline independently. Arrows run from the decision being explained to the decision it references. Positive cases preserve an explicit distinction. Negative cases identify an invalid binding, unsupported inference or scoped obstacle. These are discovery expectations, not executed tests or additions to the shared oracle.

| Case              | Positive expectation                                                                                                                                | Negative expectation                                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Direction      | B@1 requires A@1 for partner cache misses.                                                                                                          | Reversing the endpoints cannot answer what B@1 requires. A@1 has no stated requirement for B@1.                                                                |
| D2 Context        | B@1 replaces A@1 for default partner reads.                                                                                                         | Internal reads retain A@1. Partner supersession cannot retire the internal path or fallback.                                                                   |
| D3 Revision       | Rename the note and add A@2 with a revised lookup. `C@1` still targets A@1 and `F2` still resolves against `S@1`.                                   | Substituting A@2 or newer source bytes silently changes the binding. A changed assertion or evidence set needs a new claim revision.                           |
| D4 Supersession   | Preserve both explicit relations between B@1 and A@1 with their respective scopes.                                                                  | Remove the supersession statement and replacement becomes unknown. The prerequisite alone cannot establish replacement.                                        |
| D5 Influence      | With consent resolved and fallback available, an unsettled refresh suggestion adds no mandatory obstacle.                                           | Removing the advisory influence cannot clear an unsatisfied mandatory condition.                                                                               |
| D6 Prerequisite   | With authorized consent guidance and available fallback, both stated conditions are met.                                                            | With consent resolved but fallback explicitly unavailable, partner adoption is blocked by B@1’s fallback condition alone.                                      |
| D7 Cycle          | Add a reciprocal advisory reference from A@1 to B@1 about partner traffic. Preserve both influences without inferring blockage.                     | If each decision instead requires prior adoption of the other in the same scope, flag an unsatisfiable ordering under that explicit condition.                 |
| D8 Self-reference | B@2 may explicitly supersede B@1 under the same logical decision ID.                                                                                | B@1 requiring its own prior adoption is circular. A same-revision supersession cannot identify a predecessor.                                                  |
| D9 Evidence       | With `F2` and its original available, show the exact supporting passage.                                                                            | A dangling fragment reference fails integrity. Missing original bytes leave the excerpt unavailable. Neither establishes that the prerequisite is false.       |
| D10 Authority     | `F3` supports reporting an open question and B@1’s explicit consent condition explains the scoped block.                                            | A named author or connected review record cannot establish authority. Without the explicit condition, unresolved authority alone supplies no adoption verdict. |
| D11 Conflict      | A separate source claiming live-only partner reads remain mandatory can contradict B@1’s replacement claim. Preserve both stances and their scopes. | A newer timestamp or additional supporting edges cannot settle the conflict or establish approval.                                                             |
| D12 Alternative   | Show the nightly export as rejected with its freshness rationale.                                                                                   | Its mention cannot establish deployment, a third decision or a prerequisite.                                                                                   |

## Existing representation and limits

The [core schema](../../model/p1-core/core.schema.json) provides `EntityRevision`, `SourceRevision`, `EvidenceFragment`, `ClaimRevision` and `EvidenceAssociation`. A claim binds subject and object revision IDs, a relation type ID and at least one evidence association with `supports` or `contradicts` stance. The [core fixture](../../tests/fixtures/p1-core/candidate-positive.json) reuses one fragment with opposite stances across claims. The [core conformance contract](../p1/core-conformance-contract.md) separates reference integrity, trusted history and original resolution.

The [architecture declaration](../../profiles/architecture/profile-base.json) and [D02 declaration](../../profiles/architecture-d02-research/profile-base.json) provide `Application`, `Interface` and `DataObject`, with `exposes` directed from Application to Interface and `reads` from Application to DataObject. `priority` is an integer ordering property on Application. The [architecture fixture](../../tests/fixtures/p2-architecture/candidate.json) demonstrates both relations with separate evidence. Membership alone establishes neither relation. [Profile meanings and limits](../../profiles/architecture/README.md)

The smallest demonstrated gap is a portable way to identify decision revisions as endpoints and distinguish **which relation applies in which context**, including the condition that makes a prerequisite mandatory. The same ordered pair in D4 carries different meanings. Neither `priority` nor an evidence stance supplies that distinction. Rationale, rejection and the open question remain readable in source passages. The scenario establishes no need for separate typed objects for each.

[#23](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23) owns the descriptive versus prescriptive distinction. B@1’s fallback requirement does not establish observed API availability. [#37](https://github.com/NesmachnyDN/knowledge-metamodel/issues/37) owns the conformance chain from requirement and decision through check specification, observation, finding and evidence. #55 stops at the meaning of the dependency.

## Measured evidence

The supplied Node `v22.23.2` TAP run at the accepted base reported **5 tests, 5 passed, 0 failed, 0 skipped**. Evidence SHA-256 `1d9ca55015252d8f6bec563775cc5f794436aad497decd189ae9b8eb3ed8c79c`.

```sh
node --experimental-strip-types --test --test-reporter=tap \
  '--test-name-pattern=architecture exact package|type membership does not require|D04 D02 graph gate' \
  tests/p1-package-consumer.test.mjs
```

The [test entry point](../../tests/p1-package-consumer.test.mjs) uses a compiler double. The [vectors](../../tests/p2-architecture-vectors.mjs) exercised 17 architecture outcomes per historical and D02 variant, plus membership checks with claims removed. Excerpt resolution remained unchanged. Seven D04 mutations produced `CORE_GRAPH_REJECT` before history or original resolution, including dangling evidence references and duplicate identities. These results establish layer behavior only. The run used neither Ajv nor a decision oracle. Graph integrity supplies no truth, authority or blockage verdict.

## Product disposition under #63

- **REUSE** exact revision references, typed endpoints, claim-relative evidence and original navigation. OKP owns source reconciliation and locator resolution.
- **GAP** the current profile cannot answer the partner-specific dependency question through typed relations.
- **DEFER** profile expansion until P1 exit, a demonstrated OKP need and a separately approved P2/P4 contract. Revisit when a consumer needs to distinguish D4–D6 across notes without rereading each passage. This discovery alone warrants no implementation issue or dispatch.
- **REJECT** deriving adoption status from topology, encoding decisions as applications or using `priority` as a blocker. These approaches lose the distinctions in D2, D4 and D10.

A future OKP acceptance check would let a reader inspect B@1 for partner reads, see one advisory influence and two mandatory conditions, identify consent as the sole baseline obstacle, and open the exact supporting passages. Switching to internal reads must show A@1 without the partner obstacle. Require all applicable matrix outcomes, including unavailable evidence and unresolved authority, with zero invented approvals.

[IAC-03](../integration/okp-contract.md#phase-dependencies-and-shared-acceptance) requires actual pinned package bytes, offline resolution and independent Python/OKP fixed-vector parity before OKP P2 semantic implementation. IAC-06 requires scoped qualification and history outcomes with independent subject review and separate authorization in P4. The [shared oracle](../integration/okp-oracle.json) remains the integration authority. Baseline lexical search is independent.

## Professional knowledge and rollback

The reusable lesson is that one decision can replace a default path while retaining it as a fallback. A standalone knowledge card could pair that example with the direction and scope matrix and a source card documenting the evidence limits.

Separate [knowledge intake](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035) was not performed. The authorized intake owner must verify the «На разбор» folder, format, atomic handoff and receipt contract, then deduplicate and check rights before submission. No batch, receipt or publication is claimed.

Scope is `docs/discovery/decision-dependencies-55.md` only. No donor reuse, normative schema, model, package, consumer pin, engine, phase, workflow, task or permission change, or PROD activity. Rollback is by reverting this document.
