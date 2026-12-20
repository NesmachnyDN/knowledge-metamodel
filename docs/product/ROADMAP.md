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
external consumer acceptance and phase closure remain outstanding. Nonblocking
KMM expansion is paused while the practical OKP Basic Search pilot is prioritized.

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

After eligible P1 closure and the practical OKP Basic Search pilot, evaluate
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

## Coordinated delivery with OKP

Follow the [KMM–OKP integration contract](../integration/okp-contract.md) and its IAC milestones. P1 supplies core identity/revision/evidence and the first minimal local package; P2 supplies the actual profile, graph constraints, supported mapping and minimal offline consumer/preview proof **before OKP P2 semantic implementation**. This pulls forward only the required subset of P3/P5, not full later phases. P4 qualification semantics precede OKP P4 evolution. OKP P1 lexical search remains independent of KMM runtime; coordinate interfaces, not lockstep release schedules.
