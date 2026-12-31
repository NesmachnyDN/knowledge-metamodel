# Documentation and repository navigation

KMM is an independent, platform-neutral knowledge metamodel. P0 is complete;
P1 Core remains open, with retained non-normative candidate packages and
conformance evidence. OKP is a reference consumer, not a normative dependency.

| Area                | Canonical documents                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product             | [SPEC](product/SPEC.md), [ROADMAP](product/ROADMAP.md), [ACCEPTANCE](product/ACCEPTANCE.md)                                                       |
| Architecture        | [Architecture](architecture/ARCHITECTURE.md), [ADRs](adr/README.md)                                                                               |
| Discovery and reuse | [Reuse catalog](discovery/REUSE.md), [P0 research and exact reproducers](discovery/p0/README.md)                                                  |
| Integration         | [KMM–OKP contract](integration/okp-contract.md), [frozen synthetic oracle](integration/okp-oracle.json)                                           |
| P1                  | [Core conformance contract](p1/core-conformance-contract.md), [semantic identity strategy evidence](p1/semantic-id-strategy-evidence.md)          |
| Engineering         | [AGENTS](../AGENTS.md), [SDD](development/SDD.md), [quality standards](development/CODE_QUALITY_STANDARDS.md), [contributing](../CONTRIBUTING.md) |

## Repository ownership

[Executable profile composition research (#61)](discovery/composition-61.md)

- [model/](../model/README.md): authored structural models, derived schemas
  and exact-pinned candidate resources. Preserve established package paths.
- [profiles/](../profiles/README.md): independently versioned domain profile
  candidates; no parallel copy of core schemas.
- `tools/`: reusable model conformance, admission, integrity and preview
  tooling. `scripts/`: repository engineering and quality automation.
- [tests/](../tests/README.md): deterministic unit/conformance tests,
  frozen fixture authorities and opt-in reproduction/consumer scripts.
- `docs/`: requirements, decisions, contracts and historical evidence.
  P0 inputs/locks/protocol and shared integration contract/oracle retain
  their established paths; historical exact-commit links remain historical.

Requirements and accepted ADRs govern implementation; a historical candidate
description or successful witness does not itself establish new authority.
The [roadmap](product/ROADMAP.md#deferred-artifact-locations) records future
example, mapping and migration scope without README-only placeholder trees.
