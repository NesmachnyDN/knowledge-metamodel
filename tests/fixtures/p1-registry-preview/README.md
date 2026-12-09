# Synthetic P1.4 semantic registry and split-preview qualification

This is bounded synthetic evidence at KMM develop
`dcac4443e1ad5cf37a8b2f3ba8b8a071aba3a3d9`, not a normative registry, migration tool, schema or
package format. [KMM-SEM-ID-01 disposition][disposition] permits a provisional opaque-ID
representation without selecting any URI scheme, authority, prefix, namespace or governance policy.
See the [independently reviewed comparison](../../../docs/p1/semantic-id-strategy-evidence.md).

The three preexisting synthetic symbols represent a class, slot and enum meaning. The exact
target keeps the class and changes only the slot's wire spelling, label and optional documentation
URL. The old enum meaning retains its historical ID, but becomes retired and has two fresh,
distinct, same-kind successors. The test ID tokens have no assigned external meaning and the
presentation URLs are never opened. The token spelling is not an identifier format rule.

The current witness tests:

- Unique IDs across kinds, immutable kind/meaning/allocation bindings, preservation of earlier
  IDs and no resurrection of retired IDs. In this adjacent-snapshot witness a new ID must
  first appear active, not as preexisting history. Every retained tombstone references two or
  more distinct, existing, same-kind successors in its own snapshot; a historical successor
  may itself retire later by a valid split. Metadata-only changes do not replace identity.
- Exact, directional source and target SHA-256 pins independently bound to original record bytes.
  Reversing snapshots or changing original bytes fails before preview.
- An omitted choice and a nonmember choice are rejected, with no default successor. Only an explicit
  valid choice with exact decision/pins/original record provenance creates a read-only proposal.
  It retains the previous identity and both pinned releases/digests, never overwriting the original.

Run from repository root with the usual locked development tools. After `make setup`, the focused
offline entry point on Linux is:

```sh
unshare -Urn .venv/bin/python -m unittest discover -s tests -p test_p1_registry_preview.py -v
```

The same tests run in unchanged `make accept`. `pins.json` stands in for independent trusted
pin material for these files; a digest is not an approval, signature or permission. The selection
record and decision ID are synthetic witnesses, not enforcement of a live governance service.
The witness does not import historical snapshots or infer their unobserved lineage. It does
not apply or publish a migration, infer semantic equivalence, define an actual registry
contract, advance IAC/KAC acceptance, select normative IDs or release anything.

[disposition]: https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7560036560
