# Architecture domains 0.1.0-candidate.1

[Owner decision #61](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8253255063) · [#76 prototype](../../docs/discovery/composition-61.md) · [ADR-0002](../../docs/adr/0002-stable-semantic-identifiers.md)

KMM-01/02/03/06, KAC-01/02/03/06. This DEV/TEST candidate lets a reviewer
trace the purchase validation requirement through the service to its intended
deployment and the encryption requirement back to the process. The
[original paragraph](../../tests/fixtures/composition-61/design.txt) is a
design. East's actual deployment status is unknown.

## Domain hierarchy and ownership

Architecture groups three domains. Each branch groups its local concepts.
This taxonomy organizes the model. The seven types are peers with no
specialization or inherited endpoint rules. Validation and Security describe
different requirements. The table gives the exact module ownership and the
separate claim selections for this example.

| Domain                          | Types                              | Owned relations                                   | View selection                           |
| ------------------------------- | ---------------------------------- | ------------------------------------------------- | ---------------------------------------- |
| [Business](business.yaml)       | Process, Validation                | requires                                          | requires, implementedBy, impacts         |
| [Application](application.yaml) | Application, Interface, DataObject | implementedBy, exposes, accepts, targets, impacts | implementedBy, exposes, accepts, targets |
| [Technology](technology.yaml)   | DeploymentTarget, Security         | None                                              | implementedBy, targets, impacts          |

All modules import the frozen Typed Core. Application also imports Business
and Technology to name both ends of cross-domain relations. A view follows
explicit claims to their exact entity revisions. It follows each claim's evidence
associations to the exact fragments and their source revisions. Neither imports nor membership create claims.

[Architecture](../architecture/README.md) supplies the canonical Application,
Interface, DataObject and exposes identities. The Request API is an interaction
boundary and purchase data a logical subject. The proposed exposure has the
same endpoints and meaning as exposes within the design. The paragraph gives
no evidence of current exposure. An API accepting input differs from an
application reading data. reads and priority are outside this subset. The
cluster is a DeploymentTarget. An observed deployment would need a separate
predicate and evidence.

The nine remaining class and relation identities are fresh lowercase UUIDv4
URNs allocated once in the LinkML declarations. The #76 research URNs remain
specific to that prototype. Similar names confer no identity mapping.
Unknown meanings require review. Changed meanings require a new identity.
The synthetic case uses fresh entity and claim records and reuses the
unchanged source, revision, original and locator from #76.

## Closed composition

The [build check](../../tests/check_domain_61.py) binds each module by its
own release and SHA-256, with the [#76 Core and linkml:types pins](../../tests/check_composition_61.py).
It verifies bytes before parsing, checks the exact acyclic import graph and
rejects repeated names or IDs, cross-kind collisions and unresolved endpoints.
The locked LinkML merge must agree with the preflight projection. Reversing
module and application import order must produce identical compact UTF-8 JSON
with sorted keys and declarations ordered by identity. The canonical SHA-256
is `584592a71ba50baa9f3e90ad8a5e474ce3363bf83029e1db578c42eb8fd330d9`.

The [formatted profile](profile.json) is the sole runtime input for this
candidate alongside the existing TypedCoreCandidate and SyntheticTypedProfile
Draft 2019-09 schemas. Its pin is
`3744a53e1436e8b9c779b2f02717bcb080250e90233cbfabbf5fe2541d8fd97e`.
Selection requires the exact profile ID and unknown-not-claimed in both
directions. The synthetic inlet validates structure, graph, typed endpoints,
history and original resolution. The [case](../../tests/domain-61.test.mjs)
then refuses logical cross-kind collisions and a second fragment ID for the
same revision, locator kind and coordinates before returning views. This
uniqueness rule applies to one extraction context. A different source with
identical bytes retains its own identity.

## Scoped evidence for checkout

The [next #61 decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8254981959)
extends the #77 witness for KMM-03 and KAC-03. The purchase paragraph gave
every claim the same evidence, so returning the whole bundle looked correct.
In the independent checkout design, a Business reviewer can trace validation
to Loan Service without seeing the API or West target passages. The same
implementation claim and fragment appear in all three views. West remains
a proposed target with unknown deployment status.

The [frozen expectations](../../tests/domain-61.test.mjs) specify exact IDs.
The plan and archive share first-revision bytes but have distinct source
identities. The implementation points to plan-r1 even when plan-r2 is present.
The archive and policy both support the requirement. The API claims share
one passage. Each view returns canonical record references once, ordered by
revision or fragment ID. Reversing the four input collections preserves the
result. With no claims, each requested view returns four empty collections.

| View        | Claims | Entities | Fragments | Source revisions               |
| ----------- | ------ | -------- | --------- | ------------------------------ |
| Business    | 3      | 4        | 4         | archive-r1, plan-r1, policy-r1 |
| Application | 4      | 5        | 3         | plan-r1, plan-r2               |
| Technology  | 3      | 5        | 3         | plan-r1, plan-r2, policy-r1    |

For #63, **ADAPT** the existing Apache-2.0 test projection and **REUSE**
the pinned declarations, Core graph checks and synthetic admission. The
original projection returned six Business fragments instead of four.
Require the exact sets above, shared object identity, all six resolved
excerpts and refusal of dangling references. Missing plan-r1 bytes must
yield no excerpt even with the archive and plan-r2 available. Admission
resolves one requested fragment at a time. The projection scopes references
and grants no access or qualification.

**DEFER** consumer adoption until the installed #3 consumer can demonstrate
the same scoped references under its exact pin and applicable IAC checks.
The candidate retains its existing compatibility status. Keep #61 and #63
open for actual acceptance. To roll back this increment, restore this README
and the domain test to the #77 base.

## Selecting a checkout view by module ID

The [#61 continuation](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8259307397)
adapts the Apache-2.0 #78 test projection for KMM-03/KAC-03 and KMM-06.
A reviewer can request Business alone with
`views(checkout.bundle, ["urn:kmm:domain:business:0.1.0-candidate.1"])`.
The test uses the exact IDs declared in the three linked modules above.
One projection returns a map keyed by the requested IDs in sorted order.
The table's claim selections apply to explicit relation IDs in the same
validated bundle. A shared implementation retains its claim revision, endpoints,
evidence association, fragment and source revision by reference.

Require a nonempty array of module IDs. Missing or malformed requests give
`INVALID_SELECTION`. Unknown IDs, including the composite profile ID, give
`UNKNOWN_DOMAIN`. Repeated IDs or identical rules give `DUPLICATE_SELECTION`.
A different relation set for a declared ID gives `SELECTION_CONFLICT`.
The test can supply rule entries to exercise these failures before projection.

For #63, **REUSE** the pinned Core, synthetic admission and #78 expectations.
Require each single request to match all four frozen ID lists and the same
records in the combined result. Reverse request, rule, relation and bundle
order and require identical output. **DEFER** consumer use until #3 can
exercise the installed OKP consumer. This DEV/TEST witness adds no runtime
interface or change to declarations, imports, compatibility or pins.
To roll back only this continuation, restore this README and
`tests/domain-61.test.mjs` from `1ca8f324dd6fbbc66065470a181b40967a4ed62a`.

## Grouping selected checkout views under Architecture

The [#61 continuation](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8265786694)
demonstrates KMM-03/KAC-03 in DEV/TEST. A reviewer can follow validation
through Loan Service to West and check encryption in one view. Calling
`architectureView(checkout.bundle, [businessId, technologyId])` omits the
API claims and their passage. West remains a proposed target.

For #63, **REUSE** the Apache-2.0 #79 checkout, pinned synthetic admission
and keyed views. **ADAPT** the test projection to group only the explicitly
selected children. The graph check establishes unique IDs and each leaf
references the same bundle records. A set of those references removes overlap
before sorting by revision or fragment ID. Architecture adds no type inheritance
or inferred claims. The composite release ID still gives `UNKNOWN_DOMAIN`.

| Selected children                 | Claims | Entities | Fragments | Source revisions |
| --------------------------------- | ------ | -------- | --------- | ---------------- |
| Business, Application, Technology | 6      | 7        | 6         | 4                |
| Business, Technology              | 4      | 5        | 5         | 4                |

Require the [exact checkout IDs](../../tests/domain-61.test.mjs) and original
object references in both orders. The implementation retains `plan-r1` alongside
`plan-r2` and the distinct equal-content `archive-r1`. Empty claims give four
empty collections. Invalid, unknown and duplicate selections must fail.

Author checks on 2027-01-01 used Node 22.23.2 and local Ajv 8.12.0. With
the frozen expectations, concatenating child views failed both group tests
and the admission test even after all six excerpts resolved. The full group
returned ten fragments instead of six. After deduplication,
`node tests/domain-61.test.mjs /usr/share/nodejs --local` passed 9/9.
The host must run the locked Ajv 8.20.0 check below.

**DEFER** consumer use until #3 demonstrates the same scoped result under
its exact pin and applicable IAC-03/04/05 checks. This test adds no runtime
API, normative schema, semantic IDs, pins or compatibility change. The
reusable lesson for #63 is to count shared records once while preserving
distinct source histories. The existing intake owner handles deduplication.

For delivery require host `make quick`, hosted quality and Ready CI,
independent exact-base/HEAD full-diff review across all eight dimensions,
protected expected-HEAD merge, post-merge CI, Product Alignment and Workspace
Closure. This evidence grants no phase or consumer acceptance. To roll back
this increment restore this README and `tests/domain-61.test.mjs` from
`20a18196aaa1a91216cd459960b47d43ed92d817`.

## Boxed ECM document registration

The [#61 follow-up to #80 and #82](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8276280497)
exercises three questions in one synthetic design for KMM/KAC-01, 02, 03
and 06. The [test](../../tests/domain-61.test.mjs) uses explicit selections
within this example. The module IDs still select the original domain views.

| Question                        | Design claims                                                                                   | Evidence gap                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Security across Architecture    | The encryption requirement impacts document registration.                                       | An operating control requires independent evidence.                                                    |
| Integration under Application   | The boxed ECM application exposes the Registration API, which accepts a document.               | The caller is unknown.                                                                                 |
| Infrastructure under Technology | The application targets the North cluster. The exposed API identifies the boundary to plan for. | Actual placement is unknown. A later observation needs separate evidence and must preserve the target. |

Integration and Infrastructure share the exact `exposes-r1` claim, its
application and interface revisions and both supporting fragments.
`boundary` and `confirmation` locate the same sentence in `design-r1`
and `design-r2`. These revisions of one source have identical bytes.
The combined view retains both revisions once each. Only Integration
selects the document input passage and only Infrastructure selects the
target passage. Security alone returns the protection passage from
`design-r1` and its two endpoints.

For #63, **REUSE** the Apache-2.0 KMM declarations, typed admission and
graph checks. **ADAPT** the checkout test to answer the three questions
with the same projection and reference union. The existing declarations
cover the design. Application still owns all four relations. The test
keys carry no inheritance or declaration authority. **DEFER** consumer
use until #3 demonstrates the same scoped results under its exact pin
and IAC-03/04/05. The installed consumer would need an approved selection
contract. The profile alone does not specify these questions.

For DEV/TEST acceptance, require the seven independently listed ID sets
in every request order. Pair each rotation with the original bundle
and its reverse with the reversed bundle collections.
Check canonical references, five exact excerpts, unknown and duplicate
key rejection and four empty collections for every selection without
claims. The full view contains four claims, six entities, five fragments
and two source revisions. Concatenating child views duplicated `design-r1`
for Security plus Integration. With reference deduplication the local
Node 22.23.2 and Ajv 8.12.0 check passed 11/11. Locked checks and independent
review remain pending. The reusable distinction for #63 is between
shared claims and distinct revisions with equal bytes. The existing intake
owner handles deduplication.

To roll back this follow-up, restore this README and
`tests/domain-61.test.mjs` from `c8c21ee926e8cae95a5a27cd3558ebd310b211d9`.

## Infrastructure and the independent inventory report

The [#61 continuation](https://github.com/NesmachnyDN/knowledge-metamodel/issues/61#issuecomment-8276460361)
extends [PR #83](https://github.com/NesmachnyDN/knowledge-metamodel/pull/83)
under the [Architecture subdomain roadmap](../../docs/product/ROADMAP.md#architecture-subdomains-p2-direction-61).
A reviewer can compare the North design with a South inventory report.
The [synthetic test](../../tests/domain-61.test.mjs) uses the #83 design
as trusted history. All suffixes below use `urn:kmm:example:domain-61:ecm-`.

| Source    | Revision     | Fragment  | UTF-8 bytes | Exact excerpt                                               |
| --------- | ------------ | --------- | ----------- | ----------------------------------------------------------- |
| design    | design-r2    | target    | [155, 207)  | The boxed ECM application targets the North cluster.        |
| inventory | inventory-r1 | placement | [0, 59)     | The boxed ECM application is deployed on the South cluster. |

The sole Application-to-DeploymentTarget relation is `targets`. The
original `targets-r1` still connects `application-r1` to `deployment-r1`
(North cluster). Its only association is `target` with stance `supports`.
The inventory fragment resolves directly by ID and has no claim association.
Following [#60 T06](../../docs/discovery/conflict-triage-60.md), intent
and reported operation can coexist. The report neither corrects the design
nor establishes a contradiction. Actual placement remains unknown.

Following [#54](../../docs/discovery/derived-view-54.md), the Infrastructure
view includes only records reachable from selected claims. Both bundles
must return these exact canonical references in order.

| Records          | Suffixes                              |
| ---------------- | ------------------------------------- |
| Claims           | exposes-r1, targets-r1                |
| Entities         | api-r1, application-r1, deployment-r1 |
| Fragments        | boundary, confirmation, target        |
| Source revisions | design-r1, design-r2                  |

Require all seven #83 selections in both bundles, including reordered inputs
and empty claims. Neither `placement` nor `inventory-r1` appears in any view.
This scoped exclusion says nothing about coverage of operating deployments.

For [#63](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63),
**REUSE** the Apache-2.0 KMM typed admission, graph and history checks,
original resolution and reference projection. **GAP** the profile lacks
an approved relation for observed placement. A disposable attempt using
the existing undeclared test predicate `urn:kmm:example:observedAt` from
`application-r1` to `south-r1` must return `RELATION_UNDECLARED`. Adding
a `contradicts` edge to the original claim returns `CORE_HISTORY_REJECT`.
A dangling inventory source returns `CORE_GRAPH_REJECT`.

The local red check used `targets` for the attempted South assertion and
returned `ACCEPT_EXCERPT` instead of refusal. Structural validity, typed
endpoints and exact bytes cannot qualify the passage as design intent.
With the undeclared predicate the refusal passed. Node 22.23.2 and Ajv
8.12.0 passed 11/11 domain tests. **DEFER** an observed claim until
separate approval of its semantics and evidence scope. The reusable
distinction is between resolving a report and qualifying its assertion.
The existing #63 intake owner handles deduplication. No package or
consumer pin changes. Locked checks and independent review remain pending.

To roll back this continuation, restore this README and
`tests/domain-61.test.mjs` from `ee38bd89c6c4da93004bc2bec36356492ecb2bd2`.

## Acceptance and rollback

Use the existing P0 locked Python and Node directories from the repository root.

```sh
"$py" -B -m tests.check_domain_61
node tests/domain-61.test.mjs "$node_lock"
```

For the original purchase witness require six typed claims, three views sharing one application and implementation
revision, one paragraph and zero inferred observations. The same bundle must
fail against the prototype. Require refusal of altered pins, missing, duplicate
or cyclic imports, identity conflicts, changed endpoints, unsupported releases,
compatibility assertions, evidence aliases and history changes.

The local preflight mode uses `python3 -B -m tests.check_domain_61 --preflight`
and skips the locked LinkML build. The local Ajv 8.12.0 check uses
`node tests/domain-61.test.mjs /usr/share/nodejs --local`. These checks
provide author evidence only. Locked LinkML 1.12.0, runtime 1.12.1, jsonschema
4.26.0 and Ajv 8.20.0 remain the qualification target.

For #63, reuse the existing #76 comparison and adapt its build for this
bounded identity gap. The useful distinction is that a shared semantic ID
can support a common query without granting compatibility between profiles.
The earlier intake owns deduplication and rights verification. No new donor
material is used. KMM sources and fixtures are Apache-2.0. See the [#76
tool provenance and limitations](../../docs/discovery/composition-61.md#reuse-and-rights).
Defer observed deployment until a source-backed case and separate approval.

Independent review, host gates, #3 installed external consumer and IAC-03/04/05
remain pending. This candidate confers no release, migration or phase closure.
Rollback of the entire candidate removes this directory, its two checks and the profile index entry.
