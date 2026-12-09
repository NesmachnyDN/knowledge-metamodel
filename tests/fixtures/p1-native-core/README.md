# Optional native graph handoff

This non-normative local check uses only the exact P1.2 Core and the one public,
synthetic [local development candidate](../p1-local-dev-candidate/README.md).
It reruns the unchanged layered admission entry point first, pinning the
source, sample, schema, authority and original inputs. If any pin is absent or
wrong, admission does not produce its exact expected receipt, or native
conversion and representation checks fail, no handoff receipt is emitted.
No graph is published: the native exports live only in a private temporary
directory which is cleaned on return or failure.

Prepare the separate Python and Node research lock installations exactly as
in [P1.2 local verification](../../../model/p1-core/README.md#local-verification).
On Linux, run from the repository root with networking disabled:

```sh
unshare -Urn "$work/py/bin/python" -m tests.check_p1_native_core "$work/node"
```

Expect one JSON receipt for two independently rendered isomorphic graphs, each
with 95 triples and 19 typed nodes across seven Core classes. The four root
collections, entity/source values, locator/stance meanings, claim endpoints and
evidence joins must match the pinned independent expected tuples. The two
same-digest sources join to distinct nodes by literal revision IDs, not by
digest. Graph digests in the receipt describe actual output bytes, not a
canonical serialization guarantee. The receipt also binds the exact admitted
sample, source revision, original digest and UTF-8 byte interval.

RDF records are blank nodes with scalar ID literals and unordered collections,
not native IRI reference edges or a promise of ordered wire round-trip. This is
not general Core conversion, native/SHACL completeness, typed profile/domain
validation, or an alternate history/original resolver. The existing preprojection,
history and original checks apply unchanged. No IAC acceptance, publication,
new trust authority, distribution or release.
