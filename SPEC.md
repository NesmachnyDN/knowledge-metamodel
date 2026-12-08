# Product specification — proposed discovery baseline

| ID     | Capability                                                     | Acceptance                                                                                                                                             |
| ------ | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| KMM-01 | Platform-neutral entity, type, property and relation contracts | KAC-01: typed examples and invalid cases validated by an existing standard toolchain                                                                   |
| KMM-02 | Independent versioned profiles                                 | KAC-02: small architecture profile composes with core, stable semantic identities, pinned release and explicit compatibility                           |
| KMM-03 | Evidence and scoped maturity                                   | KAC-03: provenance, source revision, exact scope, coverage, L1/L2/L3 and independent versus human review represented without conflation                |
| KMM-04 | Format mapping                                                 | KAC-04: round-trip supported knowledge in Markdown/Obsidian without losing identity and relation semantics                                             |
| KMM-05 | Version lifecycle                                              | KAC-05: immutable releases, deprecation, compatibility test and previewable migration between two versions                                             |
| KMM-06 | Consumer interoperability                                      | KAC-06: locally pinned machine-readable schema and generated/validated Python and TypeScript representations where needed, no mandatory online service |

No new modeling language by default. No dependency on an existing ingestion runtime. Public profiles are generic; local extensions and actual knowledge remain outside this repository. Domain criteria are semantic, not permission rules. A qualification claim is not established by structural validation alone.
