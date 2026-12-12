# P1.10a — pinned source-selection and receipt witness

Public synthetic, non-normative. See the [bounded contract][contract] and
[preimplementation freeze][freeze]. The fixture authority is separate from the
package. It pins the existing retained base manifest, all three members, the
two existing handler modules and the three source/authority fixtures. It also
pins derived candidate, history and original-context bytes. It is not a
production trust root, issuer authentication or evidence of external custody.

Seven cases predeclare exact statuses, result digests and receipt digests:
two independent source identities with equal bytes and equal excerpt results;
reciprocal absence with equal other-source bytes still available; wrong original
bytes; mismatched explicit source/revision/fragment/locator; wrong trusted
original-context digest. Missing or wrong selected originals never yield an
excerpt. Selector/context mismatches do not invoke the existing inlet. No
request can choose a trust pin. The witness verifies the selected tuple against
the pinned candidate (not a general untrusted candidate selector API).

The research serialization is compact UTF-8 JSON with fixed field order as in
the witness and frozen fixture; it is not a general JSON canonicalization
standard. The receipt binds exact manifest/members, handler and integrity
module, candidate, profile-bound synthetic history, actual and independently
selected original context, request identity and full locator tuple, context
and selector checks, invocation and returned result/digest. Equal result
bytes are deliberately not sufficient for receipt equality. It records
the actual inlet result, not a separately instrumented per-layer trace or
epistemic qualification.

Default tests run the existing compiler double, not real Ajv. The opt-in
runner requires the already prepared exact P0 Node dependency lock:

```sh
node tests/check_p1_typed_receipt.mjs "$work/node"
```

The runner checks the source/handler bytes before dynamic import in the
owned immutable synthetic test context. It may be staged into a fresh
isolated tree with only the exact pinned package, fixture inputs and existing
handler modules. Qualification must be separately reviewed and executed in
the authorized offline bounded envelope. Independent external detached
consumer acceptance, broader refusal/layer instrumentation, IAC and P1 exit
remain separate; no shipping package, new dependency or semantic change.

[contract]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7644485069
[freeze]: https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7644501690
