# P1 semantic ID strategy: synthetic evidence

**Status:** non-normative evidence only. Exact experiment base
`2cf584a6f9bdfd0449832de0d02a9c0582f678f0` ([develop CI](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48353047828)).
Scope: KMM class, slot and enum-meaning IDs, not knowledge-record identity or source revisions.
See [ADR-0001](../adr/0001-metamodel-authoring-and-contracts.md),
[P1.2 architecture disposition](https://github.com/NesmachnyDN/knowledge-metamodel/pull/6#issuecomment-7557990122)
and the [R6a witness](https://github.com/NesmachnyDN/knowledge-metamodel/issues/1#issuecomment-7538548457).
The architecture decision remains with [KMM-SEM-ID-01][cad], which also has an
[independent evidence supplement][review].

## Compared strategies

| Synthetic strategy                       | Canonical identity                                              | Presentation and stewardship                                                                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Durable HTTPS IRI                        | Opaque path under `https://ids.example.invalid/kmm/`            | An optional landing page or redirect can move without changing the old IRI. Promising public dereference requires durable control of the original authority. |
| Opaque persistent ID with separate links | Allocated opaque value represented as `urn:uuid:` in this probe | Exact local registry read does not require the display host. An optional documentation URL can change independently.                                         |

Neither option encodes names, wire spellings, releases, or display routes in semantic identity.
Under either strategy, moving a documentation URL while retaining the canonical ID preserves
identity. Replacing the canonical ID itself does not. In particular, substituting a new hostname
in a canonical HTTPS IRI changes identity even if the new URL shows the same content. Redirects
can support discovery but do not by themselves establish canonical equality.

## Executed evidence

The 14 expected registry/preview outcomes were fixed before testing each strategy. Both ran
offline and matched **14/14** outcomes, **28/28** in total. Tests confirmed:

- Label, presentation URL and wire rename preserve the same semantic ID when meaning is unchanged;
  the wire rename is not inherently compatible.
- Cross-kind duplicate IDs, changed immutable bindings under old IDs, missing tombstones and
  resurrection of retired IDs reject.
- A split keeps the old identity historic and requires fresh successors and explicit selection.
  Unknown or nonfresh targets, missing decision provenance and mismatched exact snapshot pins reject.
  The preview binds direction, decision, source and target digests and original record/digest
  without modifying the original.

Actual LinkML conversion reused the [existing hash-locked P0 toolchain](../discovery/p0/locks)
(LinkML 1.12.0, runtime 1.12.1, jsonschema 4.26.0). Per strategy, three generated schemas admitted
their own wire spelling and rejected the opposite spelling; two graph checks passed. The native
RDF graph remained equivalent on a same-ID rename and differed when the semantic slot ID changed.
The nonauthor rerun is recorded in the [independent supplement][review].

Receipt SHA-256 values, for comparing the recorded runs against the original evidence:

| Receipt                             | SHA-256                                                            |
| ----------------------------------- | ------------------------------------------------------------------ |
| Frozen registry expectations        | `7b2f4387321c664a3c5367527b15eb4057bcd9b5e31d3b985245a79bfd231521` |
| Combined 28-outcome registry output | `d7bbfe7fbd42bf40f5345f2b938e23a2e498eb504755bb4481d376f273406992` |
| Locked native schema/RDF output     | `6d4288133e0d4a34dd3c17f40037de68b30ebc25c09a1ffe6e0175b09ebb22e7` |

## Decision boundary

No reviewed requirement necessitates public dereferencing of canonical IDs. The recommendation is
opaque immutable canonical IDs with independently maintained presentation links unless public
dereference is required and a durable authority and succession owner can be named. Both strategies
work offline in this witness; the recommendation is about long-term stewardship, not a measured
technical advantage. No real registration, domain reachability or tenure, owner-policy
enforcement, migration application, IAC/KAC acceptance, normative format, vocabulary, package
or release was tested or authorized. The existing provisional IDs remain unchanged.

[cad]: https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7558760144
[review]: https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7558879269
