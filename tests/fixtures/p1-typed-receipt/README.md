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

## P1.11c — versioned authority

The original authority.json and historical execution at
[exact P1.10a tree](https://github.com/NesmachnyDN/knowledge-metamodel/tree/8bfa7b91a568cabaeaa04623082f5e6a68954399)
remain immutable; [run 48932295068](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48932295068)
belongs to that earlier handler, not the current one. Reproduce the old
witness using that exact tree in an authorized environment, not by using
old expected digests with changed code.

The [bounded contract](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7645815757)
and [preimplementation freeze](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7645816071)
bind the new authority-v2.json to the unchanged historical authority,
new shared handler pin and two explicit package selections. The seven
historical request/status/context specifications and exact shared Profile
and original bytes are reused, not duplicated. Each selection binds a
separately provisioned candidate/prior and its manifest; no cross-release
history or semantic equivalence is asserted. Both sets of seven result
and receipt digests were calculated independently before editing the handler.
The receipt wire structure is unchanged; authority version 2 describes
the test oracle, not a normative format revision.

The same opt-in runner now checks both selected packages, seven outcomes
each, reciprocal package substitutions and two actual structural release
refusals. The normal suite exercises both sets with the compiler double
and refuses mismatched packages before compiler or trusted context access.
Actual new Ajv outcomes must be recorded separately in the reviewed hosted
envelope. No detached external, IAC, phase or production trust claim.

## P1.12a — reached-layer receipt trace

The v1 and v2 authority bytes and their exact historical execution trees
remain unchanged. Authority v2 belongs to
[3ec5123](https://github.com/NesmachnyDN/knowledge-metamodel/tree/3ec512302fd3e735b3981d65703f0d5f9ef03518)
and actual [run 48939961523](https://github.com/NesmachnyDN/knowledge-metamodel/actions/runs/48939961523).
The [P1.12a contract](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7646106622)
and [freeze](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-7646107162)
bind authority-v3.json to the unchanged v2 oracle, new handler hash, explicit
trace expectations and all fourteen new receipt digests. The new research
receipt contract adds the actual layers array; the result digest is unchanged.

A provisioning operator may pass the optional fifth boolean argument true to
configurePackageAdmission. The same inlet then returns {result, layers};
omitting it preserves the prior result API. No request-controlled flag,
callback, extra validation route or context disclosure is introduced.
Only the actually reached stages are recorded, in order, as PASS, REJECT
or UNAVAILABLE. Absence of a suffix means not executed. The embedded
release guard passing means only that it did not reject an explicitly
unsupported version; structural validation remains separate. Profile
admission groups the pin/structure/declaration checks; typed constraints
group instance checks and property uniqueness. No trace claims are made
for provisioning exceptions or package rejection before the inlet.
Trace entries and return arrays are per invocation, not persistent state.

The fourteen fixed receipts include the actual trace, empty for an inlet
not called. Additional fixed controls cover the seven reached-layer
cutoffs in both versions, reciprocal actual structural release refusals,
default result parity and trace isolation. Two compiler-double controls
cover profile/structure rejection; they are not actual malformed package
or real compiler evidence. The opt-in runner executes real Ajv for the
applicable cases only. All actual new qualification, independent detached
acceptance, P1/IAC exit and production claims remain separate.

## D02 research composition — handler-only authority revision

Historical authorities v1–v3 and their execution trees remain immutable. The
[bounded freeze](https://github.com/NesmachnyDN/knowledge-metamodel/issues/3#issuecomment-8175181540)
records an offline locked-Ajv replay of all 14 v3 receipts at accepted develop 6023303. Authority v4 chains v3 and changes only the bound handler hash and
resulting receipt digests: the sole handler change is the explicit D02 research
composition manifest admission. Expected digests were independently predicted
from the validated historical receipts, replacing only the handler field, not
from new handler outputs. The wire contract, result digests, request/context
pins and layer expectations are unchanged. The new exact-handler witness still
requires actual execution and independent acceptance; no normative package,
IAC or production trust claim follows.
