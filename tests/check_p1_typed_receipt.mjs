/** Actual opt-in Ajv runner, also works with the fixed staged research tree. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { loadReceiptInputs, runTypedReceiptVectors } from "./p1-typed-receipt-vectors.mjs";

const [, , lock] = process.argv;
if (!lock || process.argv.length !== 3) throw Error("Pass the prepared P0 locked Node directory");
// Verify the fixed local handler and all source inputs before loading it.
loadReceiptInputs();
const { configurePackageAdmission } = await import("../tools/p1-typed-core-admission.mjs");
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
const receipts = runTypedReceiptVectors(Ajv, configurePackageAdmission);
const hash = createHash("sha256").update(JSON.stringify(receipts)).digest("hex");
console.log("7/7 exact typed receipt outcomes", hash);
