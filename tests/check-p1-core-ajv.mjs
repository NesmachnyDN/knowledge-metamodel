import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

import { fixture, mutate } from "./p1-core-vectors.mjs";

const moduleRoot = process.argv[2];
assert(moduleRoot, "Pass the isolated directory containing the P0 Node lock and node_modules");
const require = createRequire(resolve(moduleRoot, "package.json"));
assert.equal(require("ajv/package.json").version, "8.20.0");
const Ajv = require("ajv/dist/2019").default;
const ajv = new Ajv({ strict: true, allErrors: true, coerceTypes: false });
for (const keyword of ["version", "metamodel_version"]) {
  ajv.addKeyword({ keyword, schemaType: "string" });
}

const schema = JSON.parse(
  readFileSync(new URL("../model/p1-core/core.schema.json", import.meta.url), "utf8"),
);
const validate = ajv.compile(schema);
const base = fixture("candidate-positive");
assert(validate(base), JSON.stringify(validate.errors));
assert(validate(mutate(base, [{ op: "remove", path: "/source_revisions/0/sha256" }])));

const expected = new Map([
  ["S01", ["required", "/entity_revisions/0", "entity_id"]],
  ["S02", ["required", "/evidence_fragments/0", "source_revision_id"]],
  ["S03", ["pattern", "/source_revisions/0/sha256"]],
  ["S04", ["enum", "/evidence_fragments/0/locator/kind"]],
  ["S05", ["type", "/evidence_fragments/0/locator/start"]],
  ["S06", ["minimum", "/evidence_fragments/0/locator/start"]],
  ["S07", ["enum", "/claim_revisions/0/evidence/0/stance"]],
  ["S08", ["additionalProperties", "/source_revisions/0", "path"]],
]);

for (const { id, patch } of fixture("negative-cases").filter(
  ({ layer }) => layer === "structure",
)) {
  assert(!validate(mutate(base, patch)), id);
  const errors = validate.errors.map(({ keyword, instancePath, params }) => [
    keyword,
    instancePath,
    ...(keyword === "required" || keyword === "additionalProperties"
      ? [params.missingProperty ?? params.additionalProperty]
      : []),
  ]);
  assert.deepEqual(errors, [expected.get(id)], id);
}
for (const { id, value, keyword } of fixture("digest-regressions")) {
  const path = "/source_revisions/0/sha256";
  assert(!validate(mutate(base, [{ op: "replace", path, value }])), id);
  assert.deepEqual(
    validate.errors.map((error) => [error.keyword, error.instancePath]),
    [[keyword, path]],
    id,
  );
}
console.log("Ajv strict 2019-09: 2 positive controls, 8 frozen rejects, 5 digest regressions.");
