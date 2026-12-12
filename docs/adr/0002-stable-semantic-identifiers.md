# ADR-0002 — Stable semantic identifiers

Status: Accepted design decision (D-P1.8-02); implementation candidate pending
independent review. [Owner decision][decision]. Refines [ADR-0001](0001-metamodel-authoring-and-contracts.md)
without changing the historical research artifacts or their meaning.

## Context and alternatives

KMM needs persistent identities for classes, slots and enum meanings across
changes to names, representation and releases. The
[previous comparative evidence](../p1/semantic-id-strategy-evidence.md)
qualified opaque URNs and opaque HTTPS IRIs offline. HTTPS requires continuity
of the original authority; no accepted requirement mandates canonical dereference.

## Decision

Use canonical lowercase `urn:uuid:` identifiers with RFC 9562 UUID version 4
for newly allocated normative semantic identities. Allocate once under KMM
maintainer stewardship in reviewed versioned source; check cross-kind uniqueness.
Do not derive from a name, path, wire spelling, release, or presentation URL.
The optional presentation link is mutable metadata, not canonical identity.
A rename with unchanged meaning retains the ID; compatibility of wire names
is a separate contract. Changed meaning requires a fresh ID. Retire rather
than reuse, preserve tombstones, and require explicit reviewed provenance for
splits, merges and mappings. No online resolver or allocator service required.

Keep semantic element identities separate from model/profile series, release IDs,
version labels, technical schema resource IDs, and knowledge-record identities.
No universal UUID rule is imposed on those other categories by this ADR.

## Consequences and implementation boundary

The [typed allocation candidate](../../model/p1-resource-identity/semantic-allocations.json)
reserves 26 proposed UUIDs for reviewed future typed declarations. The source
anchor and qualified declaration identify the historical specimen; they are
not an equivalence mapping. No allocation is active in the frozen LinkML source
or derived schema. The 7 historical explicit Core class IDs, 26 slot IDs, 3 enum
meanings and existing synthetic Profile IDs remain unchanged. Inherited
TypedEmbeddedCore.core_version is not a new semantic slot. Candidate ID/version
enum tokens are release discriminators, not new domain meanings.

For a new explicit typed semantic revision, use LinkML class_uri, slot_uri and
enum meaning. Require reviewed source and historical mapping disposition before
activation; do not silently substitute new UUIDs for implicit historical URIs.
The reserved UUIDs must not be reallocated when moving the proposal into
authoritative LinkML declarations. The allocation candidate is review metadata,
not a parallel normative schema, runtime registry or package admission API.

## Acceptance and supersession

Verify completeness of the exact 26-declaration inventory, canonical UUID v4
syntax, cross-kind uniqueness, frozen source identity and absence of implicit
legacy aliases. Check source binding and historical byte preservation in normal
gates. Independent exact-HEAD acceptance must review the allocation meaning and
stewardship. Existing qualified semantic-ID evidence is reused; no new native
projection, compatibility assertion, migration, package release, or KAC/IAC
closure follows solely from this decision.

Supersession: none; refines ADR-0001's semantic identifier strategy.

[decision]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7640614562
