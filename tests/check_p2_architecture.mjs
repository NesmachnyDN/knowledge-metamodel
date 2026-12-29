/** Actual opt-in Ajv run for the separately versioned architecture profile. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import {
  checkArchitectureIdentities,
  runArchitectureVectors,
  checkTypeMembershipBoundary,
  checkArchitectureVersionRefusals,
  runD04GraphWitnesses,
  runD05MappingWitnesses,
  runDirectionalPreviewWitnesses,
} from "./p2-architecture-vectors.mjs";

const [, , lock] = process.argv;
if (!lock || process.argv.length !== 3) throw Error("Pass the prepared P0 locked Node directory");
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
for (const version of ["historical", "d02"]) {
  checkArchitectureIdentities(version);
  assert.equal(runArchitectureVectors(Ajv, true, version), 19);
  checkTypeMembershipBoundary(Ajv, version);
}
checkArchitectureVersionRefusals(Ajv);
assert.equal(runD04GraphWitnesses(Ajv), 7);
assert.equal(runD05MappingWitnesses(Ajv), 2);
assert.equal(runDirectionalPreviewWitnesses(Ajv), 20);
console.log("20/20 D06/D07 explicit directional architecture preview and refusal with actual Ajv");
console.log("2/2 D05 exact D02 lossless mapping and renamed path actual Ajv admission");
console.log(
  "7/7 D04 exact D02 package graph-layer refusal witnesses; no history or original resolution",
);
console.log(
  "38/38 exact historical and D02 architecture outcomes; membership and reciprocal structural refusal PASS",
);
