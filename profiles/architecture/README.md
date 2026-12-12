# Minimal architecture profile — P2a research candidate

This independently versioned profile composes with the frozen P1.9 Typed Core and
SyntheticTypedProfile resources. It is a public synthetic specimen, not a normative
enterprise ontology, migration, released package or evidence of OKP integration.

Decision and fixed scope: [P2a contract](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7644087391).
Domain meanings (new independent UUIDv4 identities; no historical aliases):

| Element     | Semantic identity                               | Meaning                                                                                                              |
| ----------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Application | `urn:uuid:3d4c74ef-58f4-4b55-847f-e3608a8223fd` | A software responsibility represented by a logical or deployable application.                                        |
| Interface   | `urn:uuid:a04c0b9e-707f-49c5-9390-bea22a8911fb` | An explicit interaction boundary exposed by an application.                                                          |
| DataObject  | `urn:uuid:a2bf1ea1-345a-4488-9851-2d78f46d867d` | A logical data subject consumed by an application; not a physical storage location.                                  |
| exposes     | `urn:uuid:30e0ffb6-5a31-45a4-8e51-6fb48e97c922` | Application to Interface; the application makes the boundary available.                                              |
| reads       | `urn:uuid:01e8fb1d-acb5-4c2c-8bae-55b8d3b8a398` | Application to DataObject; the application consumes the data subject.                                                |
| priority    | `urn:uuid:106e547d-1fbc-4c72-8f69-91beec2c3568` | An explicitly declared integer ordering value on Application only; not a risk, maturity or authorization assessment. |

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

The [synthetic candidate](../../tests/fixtures/p2-architecture/candidate.json)
has an Application, Interface and DataObject, two supported claims, one integer
property and exact source-revision/UTF-8 byte-range evidence. Tests cover exact
pin selection, domain/range, unknown declarations, history and original
resolution. Default Node unit checks use a compiler double, not Ajv. The
separate locked Ajv harness must pass in a reviewed offline run before any
actual schema/semantic qualification claim. Mapping, upgrade preview, detached
consumer and KAC/IAC/phase acceptance remain open.
