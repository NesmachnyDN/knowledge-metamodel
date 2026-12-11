/** Opt-in independent Ajv registry qualification of generated resources. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fixture, mutate } from "./p1-core-vectors.mjs";

const [, , lock, output] = process.argv;
assert(lock && output && process.argv.length === 4, "Pass P0 Node lock and generated directory");
assert.equal(process.versions.node.split(".")[0], "22");
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
const ajv = new Ajv({ strict: true, allErrors: true, coerceTypes: false });
for (const keyword of ["version", "metamodel_version"]) {
  ajv.addKeyword({ keyword, schemaType: "string" });
}

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const typed = (name) => read(new URL(`fixtures/p1-typed-core/${name}.json`, import.meta.url));
const binding = read(new URL("fixtures/p1-resource-identity/bindings.json", import.meta.url));
const inputs = {
  core: {
    candidate_id: binding.core.release,
    candidate_version: binding.core.version,
    bundle: fixture("candidate-positive"),
    property_values: typed("authority").typed_history,
  },
  base: typed("profile-base"),
  extension: typed("profile-extension"),
};
const schemas = Object.entries(binding.resources).map(([name, resource]) => {
  const schema = read(resolve(output, name + ".json"));
  assert.equal(schema.$id, resource.id);
  assert.equal(schema.$schema, "https://json-schema.org/draft/2019-09/schema");
  return schema;
});
for (const schema of schemas) ajv.addSchema(schema);
assert.throws(() => ajv.addSchema(structuredClone(schemas[0])), /already exists/);
for (const row of binding.vectors) {
  const validate = ajv.getSchema(binding.resources[row.resource].id);
  assert(validate, row.id);
  const input = mutate(inputs[row.input], row.patch);
  assert.equal(validate(input), row.valid, row.id);
  if (row.keyword) {
    assert.deepEqual(
      validate.errors.map(({ keyword, instancePath }) => [keyword, instancePath]),
      [[row.keyword, row.error_path]],
      row.id,
    );
  }
  console.log(row.id, "PASS");
}
console.log("Distinct resources coexist; duplicate ID rejected");
