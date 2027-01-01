# Roadmap

| Phase                   | Result                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 Discovery            | Evaluate LinkML, TGS and JSON Schema on a small synthetic profile; inspect existing standards, conformance, cross-card constraints and licenses |
| P1 Core                 | Minimal stable entity/property/relation/evidence schema, local versioned release                                                                |
| P2 Architecture profile | Realistic synthetic types, mappings and conformance; supports OKP document-to-knowledge                                                         |
| P3 Interoperability     | Generated or standard machine-readable artifacts, consumer compatibility, exact pins                                                            |
| P4 Maturity             | Scoped evidence, quality dimensions, lifecycle and transition criteria                                                                          |
| P5 Migration            | Version compatibility, explicit transformation preview and rollback, independent qualification                                                  |
| P6 Release              | Public documented stable release and examples                                                                                                   |

No broad ontology construction before the first useful profile. Start from domain concepts and reviewed requirements, not a legacy application DSL. Use reviewed execution issues and ADRs for concrete decisions. Basic search is not blocked by KMM development.

P0 is complete under [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md).
P1 candidate artifacts and conformance witnesses are retained; independent
external consumer acceptance and phase closure remain outstanding. Under the
[2026-12-30 owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-8215885167), KMM retains one independent engineering slot while OKP is busy or blocked. Prefer ready KMM product and IAC prerequisites; if none is ready, existing approved independent discovery may proceed without normative changes or an implied phase acceptance. Only actual dependencies constrain the affected scope.

For every covered current and future research issue, record the prospective product disposition under [ENG-RESEARCH-VALUE-01 (#63)](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63). Independently assess professional knowledge contribution for substantive discovery, including valuable retrospective results, under the [owner knowledge-contribution decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035). Use existing bounded issues and consumer acceptance for actual product improvements; no implied normative change, phase completion or forced adoption. A separate verified intake process owns knowledge delivery; it must not block an independent eligible engineering task unless a real prerequisite exists.

## Architecture subdomains (P2 direction, #61)

Under [#61](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61)
(KMM/KAC-01, 02, 03, 06), extend the [domain candidate](../../profiles/domains-61/README.md)
one reviewed question at a time. PRs #77–79 qualify composition, scoped
evidence and keyed selection in synthetic examples. [PR #80](https://github.com/NesmachnyDN/knowledge-metamodel/pull/80)
verified the Architecture parent view as the union of explicitly selected
children in tests. Next, exercise these planned
subdomains on one synthetic document registration case:

- **Information security** (cross-cutting under Architecture): trace an
  encryption requirement to the affected process. Require independent
  evidence before claiming that a control operates.
- **Integration** (under Application): trace the application to its
  interface and accepted document. Keep the caller unknown unless a
  source identifies it.
- **Infrastructure** (under Technology): trace the application to its
  target cluster. A deployment observation needs separate evidence.
  Preserve the design if observed placement differs.

For each step freeze expected IDs for individual and combined selections.
Require the same results in any order, one reference per canonical revision,
only evidence reachable from selected claims, and distinct source revisions
even for identical text. Reject unknown or duplicate selections. Empty
claims yield no links. Grouping neither implies type inheritance nor changes
declaration ownership. Reuse existing types first and record gaps under
[#63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63).

Independent KMM research may proceed while OKP is busy. Keep P1 unchanged.
New normative semantics require a separate approved contract. Installed
consumer adoption remains subject to [#3](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3)
and [IAC-03–05](../integration/okp-contract.md#phase-dependencies-and-shared-acceptance).

## Deferred artifact locations

- Synthetic valid/invalid examples currently live with conformance fixtures in
  `tests/fixtures/`. Publish standalone examples when the applicable release
  contract is accepted.
- Versioned format mappings belong to the approved mapping slice; Obsidian
  Markdown/Properties is the first candidate. Keep core platform-neutral.
- Explicit version-to-version transformations, previews, compatibility and
  recovery belong to the approved migration slice. Prefer existing tooling.
  A read-only preview is not a migration apply or recovery guarantee.

Create `examples/`, `mappings/` and `migrations/` only when actual artifacts
justify them. Do not create empty directory trees or change existing package
paths to anticipate future releases.

## Deferred agent-skill reference discovery

After eligible P1 closure, evaluate
[Graphify](https://github.com/Graphify-Labs/graphify) and
[Understand Anything](https://github.com/KnowifyLab/Understand-Anything) during
P2 as extraction provenance references. Compare explicit and inferred relations
against existing KMM identity, typed relation, claim evidence/stance and source
revision semantics. Coordinate with [KMM #34](https://github.com/NesmachnyDN/knowledge-metamodel/issues/34),
[#23](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23),
[#31](https://github.com/NesmachnyDN/knowledge-metamodel/issues/31) and
[OKP #123](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/123).
No inferred claim is automatically accepted. No external graph schema or runtime
is adopted, and no new P1/P2 gate is introduced. Preserve the minimal architecture
profile and IAC prerequisites below.

Later, in P4 when a concrete accepted consumer requirement exists, research
procedure, plan and execution distinctions using the
[Agent Skills specification](https://agentskills.io/home),
[Anthropic Skills](https://github.com/anthropics/skills) and
[Matt Pocock Skills](https://github.com/mattpocock/skills) solely as procedural
knowledge references. Any normative addition requires a separate approved
contract. Shared engineering practices are tracked in
[OKP #126](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/126).

## Deferred proof-oriented knowledge discovery (P2–P4)

- P2/P4 — [#85](https://github.com/NesmachnyDN/knowledge-metamodel/issues/85): assess portable derivation evidence, exact premise/rule provenance and answer/abstention semantics against existing claim/evidence, #34/#54/#58/#60. Use one synthetic architecture question; reuse existing model, no mandatory Prolog or new proof ontology. Coordinate [OKP #283](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/283) P3 conditional read-only answer pilot.
- P3/P4 — [#5](https://github.com/NesmachnyDN/knowledge-metamodel/issues/5) and [OKP #6](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/6): qualify federated provider identity/provenance, scope and conflict/absence with two offline synthetic providers; Agent Knowledge Protocol is a reference, no network/mandatory external service; authority/access stays consumer-owned.
- P2 — [OKP #284](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/284): optional explainable ordered phrase matching for source-grounded intake diagnostics. Consumer owns algorithm; KMM changes only if demonstrated portable gap. No clinical dictionaries, auto-approval or new type by default.
- Nistor's [v1 research](https://www.alphaxiv.org/abs/2612.towards-fully-symbolic-knowledge-representation-and-reasoning-with-llms), [OpenAristotle](https://open-aristotle.com/), [AKP](https://agent-knowledge-protocol.com/) and [Kolonin/Arinicheva v3](https://arxiv.org/abs/2511.05969) are bounded references only. Compare against current capabilities and measure supported answers, abstention, original locator fidelity, cost, error and coverage. Respect #63 product/knowledge disposition and IAC prerequisites; P1/lexical search and existing priority unchanged.

## Archived architecture-assistant semantic references

Owner-approved discovery (2026-12-29, [#41](https://github.com/NesmachnyDN/knowledge-metamodel/issues/41)); coordinate with
[OKP #234](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/234). The independent KMM specification, stable semantic
IDs, accepted ADRs, actual package pins and IAC milestones remain
authoritative. The archived private source is a reference for semantic
invariants and negative cases, not a normative schema, DSL or migration
source. No application database, seed pack, proprietary vocabulary or
runtime code is imported. No extra prerequisite to P1 closure or P2
minimal profile is introduced.

| Eligible phase / existing owner | Reference patterns and bounded next evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P2 — #23/#31/#34                | Review separation of referent, mention/alias, candidate claim, reviewed canonical assertion and derived projection; distinguish descriptive observation from desired state, requirement and inference. Compare existing KMM identity, typed endpoints, evidence stance/revision and source locators on synthetic conflicting, ambiguous and unsupported examples; no new type without demonstrated requirement and reviewed contract.                                                                      |
| P2/P4 — #34/#37                 | Assess traceability among architecture objects, rules, decisions, observations and findings. An absent relation or missing evidence is a diagnostic/unknown, not a negative fact. Preserve evidence ownership and original source for derived graph edges; test explicit vs inferred claims, contradiction and ambiguous identity. Normative constraint/observation/conformance semantics remain KMM-owned; rule execution, ranking, UI, authorization and publication implementation stay with consumers. |
| P3/P5 — KMM-05/06, IAC-03/04/05 | Reference immutable version fingerprints, compatibility and source/profile identity. Compare current local package, stable IDs, graph validation and supported mapping before any new mechanism; demonstrate exact pins, incompatible direction rejection and read-only preview; no implicit upgrade, historical seed import, external service or bespoke loader. Full migration/recovery remains P5.                                                                                                      |
| P4 — #36/#37, IAC-06            | Assess context-specific attribute applicability, source authority, conflict/supersession, review scope and maturity/coverage independently. Retain prior accepted evidence and revision history; test stale source, contradiction, superseded claim, scoped requalification and independent vs human review. Keep permission policy, workflow and physical stores outside metamodel; not an authorization to add fields or transitions.                                                                    |
| Deferred — #5, P4–P6            | Treat architecture blueprint, decision collaboration, enterprise roles and procedural/agent patterns only as future consumer-driven references; reject legacy application/platform configuration and dependency updates as normative requirements. No wholesale import of the donor's formal model or domain classifications.                                                                                                                                                                              |

At eligible intake inspect the exact archived revision and provenance
record kept privately; compare current KMM semantics before proposing
a change, and use only synthetic examples. Any normative change requires
a separate owner-approved contract, conformance cases, version/compatibility
decision, independent review and coordinated IAC assessment.

## Incremental agent engineering efficiency

[ENG-SCOPE-COST-01](https://github.com/NesmachnyDN/knowledge-metamodel/issues/50) coordinates with [the counterpart issue](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/248). Owner-approved 2026-12-29; not a new product phase or runtime dependency.

1. Adopt the [minimal sufficient change policy](../development/SDD.md#minimal-sufficient-change) in existing engineering documentation and PR scope receipts.
2. On eligible new tasks, pilot explicit non-goals, rollback and requirement/change/test/outcome trace with existing scoped role packets and independent review. Keep in-flight work and current priority unchanged.
3. Establish measured baseline and assess existing receipt/dashboard coverage before incremental improvements, with unknown metrics disclosed. Compare equivalent accepted results; no speculative architecture simplification.
4. Only after evidence, qualify necessary pipeline changes separately, using existing orchestration, tests and rollback; no new gate, service or persistent data store.

## Coordinated delivery with OKP

Follow the [KMM–OKP integration contract](../integration/okp-contract.md) and its IAC milestones. P1 supplies core identity/revision/evidence and the first minimal local package; P2 supplies the actual profile, graph constraints, supported mapping and minimal offline consumer/preview proof **before OKP P2 semantic implementation**. This pulls forward only the required subset of P3/P5, not full later phases. P4 qualification semantics precede OKP P4 evolution. OKP P1 lexical search remains independent of KMM runtime; coordinate interfaces, not lockstep release schedules.

### P2 domain selection for the OKP consumer

A reviewer should be able to trace the same implementation claim to its
original passage from Business, Application or Technology. Reuse the
[synthetic example](../../profiles/domains-61/README.md) from PRs #77–79
under the [#63 decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8259767455).
The test holds the selection rules. The composite profile alone cannot
supply them to an installed consumer.

- [#61](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61) owns the proposed
  versioned mapping from module IDs to explicit relation IDs (KMM/KAC-01,
  02, 03, 06). Keep declaration ownership separate from view membership.
  Any normative format or compatibility change needs separate approval.
- Reuse [#54](https://github.com/NesmachnyDN/knowledge-metamodel/issues/54) to distinguish
  proven absence from incomplete or unknown coverage. Verify all seven
  nonempty selections against the [frozen IDs](../../tests/domain-61.test.mjs).
  Preserve exact revisions and shared evidence in any order. Reject invalid
  selections and broken links. A design target cannot prove deployment.
- Defer installed adoption to [#3](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3)
  and the existing pre-P2 IAC-03/04/05 checks. Record actual consumer results
  in [OKP #147](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/147).
  Keep P1, current pins and independent research unchanged.
