# Tests

Only synthetic or explicitly public licensed fixtures. Normal `make accept`
runs Python `test_*.py` (unittest) and JavaScript `*.test.mjs` (Node test runner),
including the inventory guard and model/package admission regressions.
Add focused product tests with implementation; schema changes require
conformance, negative, compatibility and applicable migration tests.

`fixtures/` contains exact public synthetic authority, originals, oracle
and expected outcomes. Keep established fixture paths and bytes for
reproducibility; do not rewrite expectations to fit implementation.
The opt-in `check_*` / `check-*` and detached consumer scripts exercise
the separately provisioned research toolchain; follow the applicable
[model candidate instructions](../model/README.md) and
[P0 locks/protocol](../docs/discovery/p0/README.md).
A normal gate PASS is not proof of native toolchain, independent external
consumer, normative release or PHASE_CLOSE acceptance.
