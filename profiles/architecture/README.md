# Minimal architecture profile — P2a research candidate

This independently versioned profile composes with the frozen P1.9 Typed Core and
SyntheticTypedProfile resources. It is a public synthetic specimen, not a normative
enterprise ontology, migration, released package or evidence of OKP integration.

Decision and fixed scope: [P2a contract](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7644087391).
Domain meanings (new independent UUIDv4 identities; no historical aliases):

| Element     | Semantic identity                               | Meaning                                                                                                              |
| ----------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Application | `urn:uuid:3d4c74ef-58f4-4b55-847f-e3608a8223fd` | A software responsibility represented by a logical or deployable application.                                        |
| Interface   | `urn:uuid:a04c0b9e-707f-49c5-9390-bea22a8911fb` | An explicit interaction boundary, whether or not currently exposed by an application.                                |
| DataObject  | `urn:uuid:a2bf1ea1-345a-4488-9851-2d78f46d867d` | A logical data subject; neither actual consumption nor a physical storage location is implied.                       |
| exposes     | `urn:uuid:30e0ffb6-5a31-45a4-8e51-6fb48e97c922` | Application to Interface; the application makes the boundary available.                                              |
| reads       | `urn:uuid:01e8fb1d-acb5-4c2c-8bae-55b8d3b8a398` | Application to DataObject; the application consumes the data subject.                                                |
| priority    | `urn:uuid:106e547d-1fbc-4c72-8f69-91beec2c3568` | An explicitly declared integer ordering value on Application only; not a risk, maturity or authorization assessment. |

Type membership alone does not establish a relationship or its current truth.
An Interface need not be exposed; a DataObject need not be read. An explicit
claim with its own evidence is necessary for either relation. A domain
referent, its revision record, a source revision, and locator-bound evidence
are distinct. A successful structural/graph check or excerpt resolution is
not evidence of semantic truth, maturity, or publication authorization.
This clarifies the original P2a meanings, without changing type IDs or package
bytes. See [the supplemental review](https://github.com/NesmachnyDN/knowledge-metamodel/pull/24)
and [reference-only ontology disposition](../../docs/discovery/REUSE.md#ontology-alignment).

The authored declaration is [profile-base.json](profile-base.json); its release
and the exact two shared resources are bound by [manifest.json](manifest.json).
The transport slot retains the existing name profile-base.json; it does not
imply an override of the historical Profile. Only an explicit caller-selected
trusted manifest pin can admit this release. Both compatibility directions
remain unknown. No use of private models or imported domain vocabulary.

For an in-memory preview, pass the exact manifest and profile bytes here and the
two already retained schema bytes from model/p1-resource-identity to the existing
configurePackageAdmission inlet. For POSIX file admission, assemble the same
four files under their fixed flat transport names in an owned temporary
directory; do not copy schema sources into this directory in Git. The same
Python admit function verifies the selected supported manifest and every member.

The provisioning caller must independently establish that trusted prior history
belongs to the intended profile and release, and that original bytes are trusted
for their source revisions. The inlet snapshots these inputs and checks record
immutability and original resolution, but does not authenticate their provenance
or verify an embedded profile pin for the prior. Substitution of package
members is a separate negative control. No automatic history migration,
cross-profile compatibility, issuer trust or authorization is implied.

The [synthetic candidate](../../tests/fixtures/p2-architecture/candidate.json)
has an Application, Interface and DataObject, two supported claims, one integer
property and exact source-revision/UTF-8 byte-range evidence. Tests cover exact
pin selection, domain/range, unknown declarations, history and original
resolution. Default Node unit checks use a compiler double, not Ajv. The
separate locked Ajv harness passed 19/19 architecture outcomes and 24/24
historical plus 18/18 retained-package parity outcomes in the
[reviewed hosted run](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48930020530)
against product target `748e8873c5ad443f43c95d9d1c9e49e0e9f77e9f`.
This author qualification covers only that exact target; the later
type-membership non-inference check uses the compiler double and is not
part of the 19 actual Ajv outcomes. Mapping, upgrade preview, detached
consumer and KAC/IAC/phase acceptance remain open.
