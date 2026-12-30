# Semantic compatibility discovery — KMM #53

The existing checks detected a removed enum value, a newly required field, a missing historical ID and a changed declared meaning under the same ID. They also rejected a preview with reversed pins. Both endpoint orders passed structural validation. A metadata rename preserved identity in both directions. Neither result establishes that the assertions are equivalent or that a deprecated alias remains usable.

## Scope and evidence

[Issue #53](https://github.com/NesmachnyDN/knowledge-metamodel/issues/53) covers KMM-01/02/05/06, KAC-01/02/05/06 and IAC-03/05. [Issue #63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63) requires separate product and professional knowledge dispositions.

- Accepted KMM develop [`4fde875450372a209fe99f307791cc63630a8823`](https://github.com/NesmachnyDN/knowledge-metamodel/tree/4fde875450372a209fe99f307791cc63630a8823).
- Shared [CAD v4.3](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/9a5f5096e8306ba8050e02cf7a3a573a37117c1f/docs/development/CAD.md) at `9a5f5096e8306ba8050e02cf7a3a573a37117c1f`.
- Observed probe evidence hash `2b84474725bb045de77c3ed8b1f2b1d220576d6db681cf427815309ddf3b6092`.

The read-only experiment used a frozen synthetic two-version LinkML vocabulary. The new version added optional `note`, removed a legacy enum value and made `target` required. The probe used the existing generator and JSON Schema validator with LinkML `1.12.0` and jsonschema `4.26.0`. The synthetic string fields had no direction-specific semantic predicate or alias lifecycle.

The accepted repository artifacts distinguish three sources of evidence.

- The [Core LinkML source](../../model/p1-core/core.yaml), [derived JSON Schema](../../model/p1-core/core.schema.json) and [conformance harness](../../tests/check_p1_core_linkml.py) define the actual Core candidate and its generator and validation checks. The [typed-core expected outcomes](../../tests/fixtures/p1-typed-core/expected.json) include undeclared terms, wrong relation domains and ranges, and unavailable profile bytes. These are separate from the synthetic vocabulary and its measured results.
- The existing [registry preview tool](../../tools/p1_registry_preview.py) compares declared symbol bindings and history. Its `preview` function verifies directional SHA-256 pins for source, target and original bytes before parsing. The [pinned retirement and split fixture](../../tests/fixtures/p1-registry-preview/README.md) and [expected outcomes](../../tests/fixtures/p1-registry-preview/expected.json) describe the bounded witness.
- [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md) separates structural, graph and semantic checks. [ADR-0002](../adr/0002-stable-semantic-identifiers.md) distinguishes stable identity from wire spelling and requires fresh IDs for changed meanings. The [KMM–OKP contract](../integration/okp-contract.md) specifies package admission and directional compatibility. The probe exercised preview pins, leaving full manifest and import-closure verification unmeasured.

## Compatibility matrix

**Forward (old → new)** means checking an old-version record against the new schema or comparing the old registry as source with the new registry as target. **Reverse (new → old)** exchanges those roles. For structural cases, the probe validated the same payload against both schemas. A payload rejected by its source is a negative control, not a valid migration input.

Each cell gives the expected check followed by the actual observation. Expectations describe the bounded rules under examination. The [existing preview expectations](../../tests/fixtures/p1-registry-preview/expected.json) cover the corresponding pinned fixture cases.

| Change or failure                                 | Forward expected → actual                                                                                | Reverse expected → actual                                                                                                           | Consequence                                                                                                                          |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| New optional slot                                 | Common record accepted and fresh slot ID allowed → common record passed both schemas, `STABLE_ID`        | Record with `note` rejected by old schema and new ID missing from old history → old rejected, new accepted, `MISSING_HISTORICAL_ID` | An old reader cannot accept the tested extension. A record omitting `note` can still pass both.                                      |
| Removed term without tombstone                    | Legacy value rejected and missing history detected → old accepted, new rejected, `MISSING_HISTORICAL_ID` | Old schema accepts the legacy value and old registry contains all new IDs → old accepted, new rejected, `STABLE_ID`                 | The legacy record is invalid as a reverse source. Reverse registry success gives no mapping for the removed term.                    |
| Changed endpoint direction                        | Both string orders structurally valid, no equivalence established → `A→B` and `B→A` passed both schemas  | Same expectation → both orders passed both schemas                                                                                  | Swapping endpoints changes the assertion. The probe cannot determine whether either direction satisfies a particular relation rule.  |
| Deprecated alias represented by a spelling change | Metadata rename keeps ID → `STABLE_ID`                                                                   | Metadata rename keeps ID → `STABLE_ID`                                                                                              | Governed deprecation, continued acceptance of the old spelling and expiry are unknown.                                               |
| Reused ID with changed declared meaning           | Reject changed immutable binding → `CHANGED_IMMUTABLE_BINDING`                                           | Reject changed immutable binding → `CHANGED_IMMUTABLE_BINDING`                                                                      | The tool detects a changed declaration. It cannot establish meaning equivalence or detect an undeclared change in usage.             |
| Tightened cardinality                             | Missing `target` rejected → old accepted, new rejected                                                   | Old schema accepts omission → old accepted, new rejected                                                                            | The omission is invalid as a reverse source. The observed failure concerns required presence only.                                   |
| Unknown governed term                             | Reject unknown enum value → both schemas rejected                                                        | Reject unknown enum value → both schemas rejected                                                                                   | The unknown value is invalid at either source. Separately, an unsupported split choice returned the expected `UNKNOWN_SPLIT_TARGET`. |
| Unavailable registry                              | Block preview when required bytes fail pin verification → `PIN_MISMATCH`                                 | Expect the same block for unavailable bytes → reverse availability case unreported                                                  | The reported failure establishes a pin check. Live registry availability policy and recovery remain unknown.                         |

The unchanged common payload passed both schemas. In the existing pinned retirement and split fixture, forward comparison returned `STABLE_ID` and reverse comparison returned `MISSING_HISTORICAL_ID`. The forward snapshot retained the retired ID and added successors that the reverse target lacked. Exact forward preview returned the expected `PREVIEW_ONLY`. Reversing the snapshots with the original directional pins returned the expected `PIN_MISMATCH`.

The registry comparison checks history relative to the supplied source. The preview additionally binds the particular source, target and original record. Neither check establishes general semantic conservativity. The synthetic direction and alias gaps do not establish defects in the actual typed Core.

## Product disposition and proposed OKP acceptance

**REUSE** the existing conformance harness, registry comparison and pinned preview. **ADAPT** the interpretation of their results for the existing OKP compatibility work. A user needs to distinguish an invalid record, a missing historical identity, an unsupported direction and a preview that still requires review. The evidence supports a qualification recommendation without a separate implementation issue or model change.

**REJECT** automatic equivalence based on structural success or `STABLE_ID`. **DEFER** additional direction or alias rules until an actual profile and supported mapping expose a concrete case that existing typed checks cannot resolve. Coordinate identity and Core evidence with [#3](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3) and relation meaning with [#23](https://github.com/NesmachnyDN/knowledge-metamodel/issues/23).

In the [existing OKP scenarios](../integration/okp-oracle.json), a user searches for `API` and opens the source excerpt “Demo application exposes API.” During a read-only upgrade preview, the user needs to know whether the application remains the subject and the API remains the object. A structurally valid reversal could otherwise misrepresent what the source says.

Proposed acceptance in the existing OKP TEST integration, pending actual candidate artifacts and applicable approval:

- Under IAC-03, verify the exact local manifest, members, imports, root and dialect offline. Require Python and OKP validator agreement with every applicable fixed expected outcome.
- Under IAC-05, show the selected direction and outcome for the valid forward preview. Verify preserved IDs and byte-identical originals. Reject every applicable wrong-direction, invalid-source, invalid-target and identity-mutation case with zero accepted-content writes.
- Under IAC-04, reject wrong typed endpoints at the designated layer. Where both orders are structurally valid, require the supported mapping to preserve the ordered assertion. Report unresolved equivalence as unknown.
- For package failures, preserve the authorized lexical result from IAC-02-02, including source `urn:kmm:integration:demo-source`, revision `r1` and byte range `[0, 29)`.

These are proposed consumer observations. The probe did not exercise the plugin or establish IAC acceptance. The [roadmap](../product/ROADMAP.md) reserves normative implementation for the applicable phases, with only the required P3/P5 subset pulled forward before OKP P2 semantic implementation. No new model, dependency, gate, package, oracle, consumer pin or implementation is introduced. No external donor material was used.

## Professional knowledge contribution

Suggested standalone card **Why stable IDs and valid records can still hide a reversed assertion**. Pair the two endpoint orders with the metadata rename and the asymmetric retirement example. Include a source card for the exact revisions, probe versions and evidence hash above, with the synthetic scope and unresolved rights recorded explicitly.

Separate intake under the [#63 knowledge decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035) was not performed. Deduplication, rights verification, folder and handoff verification, submission and receipt remain pending. No PROD access or publication occurred.

Rollback consists of reverting this document.
