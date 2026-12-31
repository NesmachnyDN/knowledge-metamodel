# Frozen witness for #61

The original is one synthetic design paragraph. Each case starts fresh.
The approved design says the purchase process needs validation, the application
will implement it, the API will take purchase data, and the proposed placement
and security constraint concern that process. There is no observation.

| Case | Input or change                                                                          | Required outcome                                                                                                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1   | Three exact profiles, one paragraph                                                      | ACCEPT_EXCERPT. Six distinct claims with one fragment. Requirement → application → target and constraint → process. The implementation claim appears in all three views with unchanged revision and evidence. |
| P2   | Reverse independent root inputs                                                          | Identical canonical profile bytes and SHA-256.                                                                                                                                                                |
| P3   | Two types displayed as Requirement                                                       | Two distinct type IDs, both usable.                                                                                                                                                                           |
| N1   | Reuse a relation ID with reversed endpoints                                              | Build rejects DECLARATION_CONFLICT.                                                                                                                                                                           |
| N2   | Omit application or change its pinned bytes                                              | Build rejects MISSING_DEPENDENCY or DIGEST_MISMATCH respectively.                                                                                                                                             |
| N3   | Unknown entity type, missing object, reversed implementation, missing required field     | Respectively TYPE_UNDECLARED, CORE_GRAPH_REJECT, RELATION_DOMAIN, TYPED_STRUCTURE_REJECT.                                                                                                                     |
| N4   | Cycle or external import                                                                 | Build rejects IMPORT_CYCLE or UNSUPPORTED_IMPORT.                                                                                                                                                             |
| N5   | Keep entities and evidence, remove claims                                                | ACCEPT_EXCERPT with zero links in every view.                                                                                                                                                                 |
| N6   | Target alone, then attempt an observed predicate                                         | Target remains a proposal. Observed predicate rejected RELATION_UNDECLARED.                                                                                                                                   |
| N7   | Duplicate source or fragment, add a second ID for the same locator, mutate known locator | CORE_GRAPH_REJECT for duplicates, EVIDENCE_ALIAS for a second ID, CORE_HISTORY_REJECT for mutation.                                                                                                           |
| N8   | Mutate a prior claim, request latest, assert compatibility, change embedded release      | CORE_HISTORY_REJECT, UNSUPPORTED_RELEASE, UNSUPPORTED_COMPATIBILITY, EMBEDDED_CORE_VERSION_UNSUPPORTED. Prior and historical package bytes stay identical.                                                    |

Control: the existing exact architecture package accepts its original fixture
and rejects the purchase graph with TYPE_UNDECLARED.
