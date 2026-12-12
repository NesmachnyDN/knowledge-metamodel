/** Actual opt-in Ajv runner, also works with the fixed staged research tree. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import {
  checkCandidateReleaseBoundaries,
  checkLayerCutoffs,
  checkPackageSubstitutions,
  loadReceiptInputs,
  runTypedReceiptVectors,
} from "./p1-typed-receipt-vectors.mjs";

const [, , lock] = process.argv;
if (!lock || process.argv.length !== 3) throw Error("Pass the prepared P0 locked Node directory");
// Verify the fixed local handler and all source inputs before loading it.
const variants = ["retained", "explicit"];
for (const variant of variants) loadReceiptInputs(variant);
const { configurePackageAdmission } = await import("../tools/p1-typed-core-admission.mjs");
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
checkPackageSubstitutions(configurePackageAdmission);
for (const variant of variants) {
  const receipts = runTypedReceiptVectors(Ajv, configurePackageAdmission, variant);
  const hash = createHash("sha256").update(JSON.stringify(receipts)).digest("hex");
  console.log(variant, "7/7 exact typed receipt outcomes", hash);
  assert.equal(checkLayerCutoffs(Ajv, configurePackageAdmission, variant), 7);
  console.log(variant, "7/7 layer cutoffs and default-result parity PASS");
}
checkCandidateReleaseBoundaries(Ajv, configurePackageAdmission);
console.log("2/2 reciprocal typed release refusals; exact package substitution refusals PASS");
