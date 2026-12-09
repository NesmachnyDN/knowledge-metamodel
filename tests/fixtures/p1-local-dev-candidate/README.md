# Local Core development candidate

Synthetic and non-normative. The entry uses the canonical P1.2 Core bytes and the
existing P1.6 layered illustrative envelope, without adding a manifest format.
It assembles only in a fresh private temporary directory and admits one public
synthetic sample. It uses existing type-ID, reference and scalar fields and
a source revision's exact UTF-8 bytes; there is no typed profile or domain/range
qualification. A successful run prints the package member SHA-256 values, status,
the four layer invocation counts, history status and the synthetic excerpt;
all temporary package, request and context files are removed.

Run from repository root with networking disabled. First prepare the separate
locked Python and Node tools according to [P1.2 local verification](../../../model/p1-core/README.md#local-verification).
The Node directory is an operator-prepared dependency installation, never a package
or request field. It supplies the existing strict Ajv 8.20.0 verifier.

```sh
unshare -Urn node tests/check_p1_layered_core.mjs "$work/node" --admit-sample
unshare -Urn node tests/check_p1_layered_core.mjs "$work/node" --local-dev
unshare -Urn "$work/py/bin/python" -m tests.check_p1_detached_core "$work/py/bin/python" "$work/node"
```

The unchanged [P1.2 artifact regeneration command](../../../model/p1-core/README.md#local-verification)
verifies reproducible Core generation separately. Candidate qualification builds
the two-file carrier twice and requires identical bytes, 12 designated inherited
outcome and layer traces on each, both distinct logical sources resolving at their own
locators despite identical original SHA-256, both independently pinned asymmetric contexts
(the second locator still resolves when only its own of the two originals is available,
and admits no excerpt when only the first matching-digest original is available),
four benign missing/altered manifest and
member controls, two independent authority availability/integrity controls, and
unchanged provisioned file inventories. Manifest/member control traces must all
stop before structure is invoked. The authority table is provisioned separately
with the same fixed pin as P1.6, never supplied by a caller or learned from the
package. The handler remains fixed and outside the carrier; exact trusted history
and original context are separately pinned. History can remain valid when there
is no excerpt. The P1.5 contrast remains 37 expected results in each independent
structural runtime, including refusal of a required graph layer.

This covers parts of IAC-01-01 (exact excerpt/digest only), IAC-01-03 (distinct
identity despite shared bytes), IAC-01-05 (no overwrite under changed original
bytes against the pinned revision) and IAC-01-06 (wrong/unavailable original and
no fabricated excerpt). No current selection/rename/deletion or revocation,
shared acceptance, native RDF completeness, signed trust/custody, normative
namespace, package rights/distribution, profiles, migration, or release.
