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
explicit claims to their exact entity revisions. It references the same source
revision and evidence fragment. Neither imports nor membership create claims.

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

## Acceptance and rollback

Use the existing P0 locked Python and Node directories from the repository root.

```sh
"$py" -B -m tests.check_domain_61
node tests/domain-61.test.mjs "$node_lock"
```

Require six typed claims, three views sharing one application and implementation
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
Rollback removes this directory, its two checks and the profile index entry.
