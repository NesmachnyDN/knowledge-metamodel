# Synthetic typed Core candidate

This is the bounded non-normative KMM-TYPED-CORE-01 implementation authorized
by the [architect disposition](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7563952788).
One LinkML source defines the closed `TypedCoreCandidate` and
`SyntheticTypedProfile` root shapes. It imports the exact existing LinkML Core;
the old authored and generated artifacts are unchanged. The typed envelope
has its own illustrative candidate ID, version, and root. It does not admit
an unwrapped legacy instance; there is no automatic routing, coercion,
default profile, migration, or compatibility promise. The old exact pinned
route still works unchanged. The typed-only embedded Core subclass fixes the
known supported Core release in the generated schema, and the inlet rejects
other embedded version strings before it reads graph or evidence values.

The candidate records integer property values against exact entity revisions.
The single explicitly supported scalar is an integer in the portable safe
integer range: the candidate rejects strings and booleans, and it makes no
claim about more general datatypes. The synthetic profile supplies explicit
Type, Property and Relation declarations. At runtime separately provisioned,
exact-pinned profile bytes define an allowed property owner and typed
domain/range of a relation. In-band declaration or asserted trust values are
not a source of authority. The graph layer uses existing preprojection
integrity and distinguishes missing endpoints from wrong existing kinds.
Existing history and exact original resolution remain separate. The
additional candidate-local comparison prevents rebinding property sets of
known **typed** revisions in the independently pinned synthetic prior
context; it does not infer such a binding for legacy Core or impose a new
lifecycle rule. The extension sample adds a newly declared property to a
genuinely fresh synthetic entity revision.

## Verify offline

Run the normal `make setup` and follow the
[P0 lock setup](../p1-core/README.md#local-verification) for the separate research tools.
With Node 22 installed, from the repository root:

```sh
unshare -Urn node tests/check_p1_typed_core.mjs "$work/node" --admit-sample
unshare -Urn node tests/check_p1_typed_core.mjs "$work/node"
```

There are 24 fixed expected outcomes and an independent embedded-version
regression, including exact admission/excerpt, the
one-property extension on the same generated schema, missing or changed
profile authority and bytes, duplicate/conflicting definitions, wrong scalar
and endpoint kinds, existing graph/history/original controls, and old-route
isolation. The authorized base/extension profile pins, typed prior values and
legacy context pins come from a fixed independently pinned fixture; the last
two original controls simulate unavailable or wrong original bytes in a
disposable context. Successful output records candidate schema and profile
digests and the exact synthetic excerpt. No production trust or custody is
implied.

The checked-in schemas are generated with the existing locked P0 LinkML and
formatted with repository Prettier. Recreate either artifact into scratch and
compare it with the corresponding exact file:

```sh
unshare -Urn "$work/py/bin/gen-json-schema" --top-class TypedCoreCandidate --closed --no-include-null model/p1-typed-core/typed.yaml | ./node_modules/.bin/prettier --parser json
unshare -Urn "$work/py/bin/gen-json-schema" --top-class SyntheticTypedProfile --closed --no-include-null model/p1-typed-core/typed.yaml | ./node_modules/.bin/prettier --parser json
```

The earlier native RDF witness remains valid only for the old non-normative
fixture. This typed route does not use native converter acceptance as
validation and makes no new native projection completeness, SHACL,
normative profile/identity, IAC, product phase or release claim.
