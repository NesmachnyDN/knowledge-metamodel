# Purchase request profile composition — KMM #61

[Owner scope](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8249351787) · [Earlier fit/gap](profile-coverage-61.md) · [Frozen cases](../../tests/fixtures/composition-61/expected.md)

KMM-01/02/06, KAC-01/02/06 and IAC-03 research. The dispatcher attested base
`6f85c4c705ed86d84afe3803094216872198401d`, isolated author branch
`research/kmm-61-composition-prototype-20261231`, exclusive KMM-1 reservation,
fresh allowance and gpt-6.2-sol high for the cross-tool identity and validation
work. R2/2 receipt `coordinator-kmm-61-composition-prototype-r2-author-20261231.json`.
R1 ended HOLD with zero edits. Candidate HEAD, usage, cost and delivery timing
belong to the dispatcher receipt. This is DEV/TEST synthetic author evidence.

## What a reviewer can trace

Read the [original](../../tests/fixtures/composition-61/design.txt) alongside
the [records](../../tests/fixtures/composition-61/candidate.json). The paragraph
describes a design. The reviewer can follow validation → Purchase Service →
East cluster and see why encryption affects the purchase process. East is a
target. The paragraph supplies no evidence that the service runs there.

| Module                                                              | Local types            | Explicit claims in the design                                                                                |
| ------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Business 1.0.0](../../profiles/composition-61/business.yaml)       | Process, Validation    | Process requires validation.                                                                                 |
| [Application 1.1.0](../../profiles/composition-61/application.yaml) | Application, Api, Data | Validation is to be implemented by the application. It will expose the API, which will accept purchase data. |
| [Technology 2.0.0](../../profiles/composition-61/technology.yaml)   | Deployment, Security   | The application targets East. The encryption requirement impacts the process.                                |

The application module imports both independent siblings and declares the
cross-domain slots `implementedBy`, `targets` and `impacts`. Each module imports
the same Typed Core, which imports Core. The table groups claims by reviewer
interest. Slot ownership follows the authored module. The three views select
overlapping sets of explicit claims. All three select the same implementation
revision. Six different claims reference one supporting fragment of one source
revision, half-open UTF-8 bytes [0, 258). The trailing newline belongs to the
original digest. A claim's stance describes its evidence association.

A taxonomy groups concepts. Type specialization would require an explicit
subtype rule. The two classes titled Requirement have distinct IDs and no
subtype relation. Import closure determines which declarations are available.
Membership in a view only selects records. A provider role would require
context, and an execution would require its own evidence. The specimen uses
original research URNs under [ADR-0002](../adr/0002-stable-semantic-identifiers.md).

## Build and validate

The [build check](../../tests/check_composition_61.py) verifies the fixed
local bytes before parsing, resolves the typed relative Core import against
the composite root in memory and checks the acyclic subset. It supplies
the six schemas to LinkML SchemaView, checks closure and calls
`merge_imports()`. It projects the seven domain class URIs and six slot URIs
with exact domain and range IDs into one [SyntheticTypedProfile](../../tests/fixtures/composition-61/composite.json).
Titles, imports and module versions remain build metadata. The projection
uses sorted IDs, sorted object keys and compact UTF-8 JSON with no trailing
newline. The check compares the parsed result with the formatted fixture.
The [Node tests](../../tests/composition-61.test.mjs) pin those formatted bytes
and exercise the existing synthetic inlet, then select claims by predicate.

The locked SchemaView probe returned a closure for a two-module cycle.
Two imported classes named Request with different URIs resolved to the second
declaration. A root Request hid both. This motivates checking names and IDs
before flattening and refusing cycles for this subset. The build rejects
all repeated domain declaration IDs, including identical repetitions.
Shared declarations enter once via imports. The graph check detects duplicate
IDs but allowed a second fragment ID for the same locator. The research
projection rejects this alias after inlet acceptance and before returning views.
This extra policy is local to the one extraction context.

The exact historical package selects a single profile. Its own fixture passed
and the purchase candidate returned `TYPE_UNDECLARED` at typed constraints.
A runtime union would require new authority for conflicts, dependency closure
and version selection. The tested build supplies one closed declaration set
to the existing synthetic route. Runtime union, general schema evolution,
subtype reasoning, observation, migration and compatibility inference are
unsupported. The release selector accepts only composite 1 with compatibility
unknown in both directions. The synthetic prior is an exact snapshot for replay
and mutation checks. The original and prior are external test inputs.

## Executed evidence

From the repository root, `$py` denotes the supplied locked validator Python
and `$node_lock` the supplied locked Node directory. Commands run offline.

```sh
"$py" tests/check_composition_61.py
node tests/composition-61.test.mjs "$node_lock"
node tests/check_p2_architecture.mjs "$node_lock"
node --experimental-strip-types --test --experimental-test-coverage --test-coverage-lines=85 --test-coverage-functions=85 --test-coverage-branches=75
```

Python 3.12.3, LinkML 1.12.0, linkml-runtime 1.12.1, jsonschema 4.26.0,
Node 22.23.2 and Ajv 8.20.0. Python Draft 2019-09 accepted both roots and
rejected missing required fields in each. Four Node subtests passed with the
real validator. The normal Node run exercises the fixture, graph, history,
projection and original checks. Its aggregate coverage was 93.85% lines,
98.01% branches and 96.73% functions. The existing locked architecture
regression passed 38/38 architecture, 7/7 graph, 2/2 mapping and 22/22 preview
outcomes plus membership and reciprocal structural refusal.

| Case | Expected and observed                                                                                                                                                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1   | ACCEPT_EXCERPT, six exact triples, one source, one fragment, one shared implementation revision in three views.                                                                                                                           |
| P2   | Identical canonical bytes and digest after reversing root inputs and application imports.                                                                                                                                                 |
| P3   | Both Requirement titles retained in the merge, distinct IDs accepted in the candidate.                                                                                                                                                    |
| N1   | DECLARATION_CONFLICT on one slot ID with reversed endpoints before merge.                                                                                                                                                                 |
| N2   | MISSING_DEPENDENCY for absent application, DIGEST_MISMATCH for one appended byte.                                                                                                                                                         |
| N3   | TYPE_UNDECLARED at typed constraints, CORE_GRAPH_REJECT at graph, RELATION_DOMAIN at typed constraints, TYPED_STRUCTURE_REJECT at structure.                                                                                              |
| N4   | IMPORT_CYCLE and UNSUPPORTED_IMPORT before traversal.                                                                                                                                                                                     |
| N5   | ACCEPT_EXCERPT, zero claims in every view.                                                                                                                                                                                                |
| N6   | Target alone accepted with only the target claim in application and technology. RELATION_UNDECLARED for observed placement.                                                                                                               |
| N7   | CORE_GRAPH_REJECT for each duplicate, EVIDENCE_ALIAS at projection for a fresh ID on the same locator, CORE_HISTORY_REJECT for changed locator.                                                                                           |
| N8   | CORE_HISTORY_REJECT for changed stance, UNSUPPORTED_RELEASE for latest, UNSUPPORTED_COMPATIBILITY for claimed compatibility, EMBEDDED_CORE_VERSION_UNSUPPORTED for latest Core. Prior and historical package snapshot comparisons passed. |

The expected cases were recorded before implementation, SHA-256
`3cbb9ddfcbafb8c6a51aac15a7204bd9fd32da52dca58d3720cba2b7a72dca87`.
Prettier aligned table whitespace only. The semantic checks use explicit
expected triples and the original paragraph independently of the generated
declarations. Independent subject and full-diff review remain due.

| Input or output                     | SHA-256                                                          |
| ----------------------------------- | ---------------------------------------------------------------- |
| Business                            | d818c56ae18f77de4b6864e40490df05f1c83b8e73ed2655c16f112b070bdc53 |
| Application                         | fe3883e0733a6f5c86c66ae93ce6293140ec6424146cea32efa1d1a8e8ac3dbf |
| Technology                          | 32e573651315582fda729dc853890596b9622047293e38d92f15b18597fac422 |
| Typed Core YAML                     | d66c69565c1285022add2e67bd6905bd534f331360714438c1f07cecd8cedc01 |
| Core YAML                           | a61bd04ec8e03d8b551f09c0b03c42d4c51ed9327d6111a9c89d96fead4fca20 |
| linkml:types                        | 1c79b264397bec0eadb404d22e9b163458f1b889809b3b482ecc39c98743fe00 |
| Synthetic profile schema            | b322b445942c137b624b819f628d153f0baef67b94d21ca28326d6c124439aa3 |
| Typed candidate schema              | 151b2a83c33c20155b62b22bf190c00b638503037580064ddd3ce9a96112f1ec |
| Original                            | bb475d8919b5cbaec70a6c84e5276c7471203e82f22d5f4aff060acc8cb57b2f |
| Candidate and prior                 | bf3b685a9b38aeec0d517f4562147fbef8bb7325bcd2f2abc1ef8703a6cd8e00 |
| Canonical build                     | 117e6e3a03c5b03892712219f4808300cb015b832b37a7bae1845dfd4d37c4b6 |
| Formatted composite admitted by Ajv | f23d5b3731a0b769872e92df22166a60b7398509b55fbfb6dcdc0c653535ba73 |
| Historical architecture manifest    | 5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8 |

The historical manifest binds all three member digests. The Node test pins
the historical candidate and originals separately. A digest checks integrity
within the supplied authority.

## Reuse and rights

Original synthetic work uses the repository Apache-2.0 license. Installed
metadata confirmed LinkML Apache-2.0, runtime CC0-1.0, jsonschema and Ajv MIT.
The [P0 record](p0/README.md) retains the transitive review limitations.
[LinkML imports](https://linkml.io/linkml/schemas/imports.html) and
[SchemaView](https://linkml.io/linkml/developers/schemaview.html) explain the
mechanism. The locked versions above determine executable behavior.

The [owner preflight](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8249451873)
supplies conceptual comparisons. [FIBO](https://spec.edmcouncil.org/fibo/ontology)
organizes domains, subdomains and modules. [OWL 2, second edition §3.4](https://www.w3.org/TR/2012/REC-owl2-syntax-20121211/#Imports)
motivates version discipline. [SKOS 2009 §10](https://www.w3.org/TR/2009/REC-skos-reference-20090818/#mapping)
distinguishes mappings from record identity. [OBO principle 7](https://obofoundry.org/principles/fp-007-relations.html)
motivates shared predicates. [ArchiMate](https://www.opengroup.org/archimate-forum)
offers a conceptual comparison for business, application and technology views.
The live references have no verified release pin or redistribution clearance
in this offline run. No external vocabulary, diagrams, axioms or mappings are
included. [#23 alignment](REUSE.md#ontology-alignment) informs the distinction
between a prescribed design and an observed activity.

## Product disposition under #63

- **REUSE** the exact Core and typed inlet. At eligible #3 consumer validation,
  require unchanged IDs and evidence for supported claims and zero inferred
  links from membership.
- **ADAPT** the build-time approach only if an accepted P2 query needs multiple
  independently governed profiles. Require equal digests on reordering, exact
  closure, conflict refusal and a single canonical locator per extraction context.
- **GAP** the historical profile cannot answer the validation-to-placement
  question. If source-linked review proves insufficient, propose within the
  existing P2 scope a pinned declaration set for the three cross-domain
  predicates, separate target and observation identities and an explicit
  locator uniqueness rule. Hold this contract for separate owner approval.
  Require both trace paths and zero observed placements from targets.
- **DEFER** roles, executions and migration until a consumer case needs them
  and applicable version and preview evidence is available.
- **REJECT** label merging, wholesale packs and implicit runtime union.
  Revisit runtime composition only if a fixed build fails a reviewed consumer
  case with independently pinned inputs and explicit conflict rules.

The reusable knowledge is the distinction between shared evidence, shared
claims and shared declarations. The separate #63 intake owner must deduplicate
against the earlier comparison and verify source rights, folder, format and
atomic receipt before handoff. Intake remains blocked on those checks.

P1 and external #3 acceptance remain open. IAC-03 package parity and denial,
IAC-04 graph and mapping, and IAC-05 preview remain prerequisites for OKP P2.
No normative change or consumer repin follows. After independent exact-diff
review, gates, protected delivery, post-CI, Product Alignment and Workspace
Closure, select the first ready KMM product or IAC prerequisite, then approved
independent research if blocked. Roll back by reverting the isolated specimen,
fixtures, tests, report and index entry.
