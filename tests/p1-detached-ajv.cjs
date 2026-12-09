/* Separate offline Core consumer witness: no producer or Python imports. */
const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { createRequire } = require("node:module");
const { join, resolve } = require("node:path");
const { isDeepStrictEqual: eq } = require("node:util");
const ROOT = resolve(__dirname, "..");
const there = createRequire(resolve(process.argv[2], "package.json"));
if (there("ajv/package.json").version !== "8.20.0") throw Error("P0 Ajv 8.20.0 required");
const Ajv = there("ajv/dist/2019").default;
const DIALECT = "https://json-schema.org/draft/2019-09/schema";
const RELEASE = "urn:kmm:research:artifact:core:0.1.0-candidate.1";
const META = ["title", "description", "version", "metamodel_version"];
const ENVELOPE = ["$schema", "$id", "$defs"];
const SCOPES = new Set([...ENVELOPE, "$anchor", "$recursiveAnchor", "$dynamicAnchor"]);
const REF_KEYS = new Set(["$ref", "$recursiveRef", "$dynamicRef"]);
const sha = (raw) => createHash("sha256").update(raw).digest("hex");
const ispin = (value) =>
  typeof value === "string" && value.length === 64 && /^[0-9a-f]{64}$/.test(value);
const parse = (file) => JSON.parse(readFileSync(file, "utf8"));
const filter = (obj, omit) =>
  Object.fromEntries(Object.entries(obj).filter(([key]) => !omit.includes(key)));

function referenceIssue(key, value, defs) {
  if (SCOPES.has(key)) return "UNSUPPORTED_SCHEMA_RESOURCE";
  if (!REF_KEYS.has(key)) return null;
  if (typeof value !== "string" || !value.startsWith("#")) return "NONLOCAL_SCHEMA_REFERENCE";
  const match = /^#\/\$defs\/([A-Za-z][A-Za-z0-9_]*)$/.exec(value);
  if (key !== "$ref" || !match) return "UNSUPPORTED_SCHEMA_REFERENCE";
  if (!Object.hasOwn(defs, match[1]) || !defs[match[1]] || typeof defs[match[1]] !== "object")
    return "UNRESOLVED_SCHEMA_REFERENCE";
  return null;
}

function check(schema) {
  const defs = schema.$defs;
  if (!defs?.Core || !eq(filter(schema, [...META, ...ENVELOPE]), filter(defs.Core, META)))
    return "SCHEMA_ROOT_MISMATCH";
  const objects = [filter(schema, ENVELOPE), ...Object.values(defs)];
  for (let i = 0; i < objects.length; i++) {
    const current = objects[i];
    if (!current || typeof current !== "object") continue;
    if (Array.isArray(current)) {
      objects.push(...current);
      continue;
    }
    for (const [key, value] of Object.entries(current)) {
      const issue = referenceIssue(key, value, defs);
      if (issue) return issue;
      objects.push(value);
    }
  }
  return null;
}

function manifestIssue(m) {
  if (
    m.status !== "synthetic-research-only" ||
    m.contract !== "test-only-v1" ||
    m.compatibility !== "unknown-not-claimed"
  )
    return "UNSUPPORTED_FIXTURE_ENVELOPE";
  const member = m.member;
  if (!ispin(member.sha256)) return "MISSING_MEMBER_PIN";
  const checks = [
    [m.core_id, "urn:example:kmm:synthetic-pin-test:core", "UNSUPPORTED_CORE_IDENTITY"],
    [m.core_release, RELEASE, "UNSUPPORTED_CORE_RELEASE"],
    [member.dialect, DIALECT, "UNSUPPORTED_DIALECT"],
    [member.root, "Core", "UNSUPPORTED_ROOT"],
    [m.runtime_imports, [], "UNSUPPORTED_IMPORT_CLOSURE"],
    [m.required_layers, ["structure"], "UNSUPPORTED_VALIDATION_LAYERS"],
    [member.path, "core.schema.json", "UNSUPPORTED_MEMBER_PATH"],
  ];
  return checks.find(([given, wanted]) => !eq(given, wanted))?.[2] ?? null;
}

function validate(schema, payload, reportDiagnostic) {
  const ajv = new Ajv({ strict: true, allErrors: true, coerceTypes: false });
  for (const keyword of ["version", "metamodel_version"])
    ajv.addKeyword({ keyword, schemaType: "string" });
  if (!ajv.validateSchema(schema)) return ["SCHEMA_INVALID", 1, 0, null];
  const evaluate = ajv.compile(schema);
  if (evaluate(payload)) return ["ACCEPT", 1, 1, null];
  let diag = null;
  if (reportDiagnostic) {
    if (evaluate.errors.length !== 1) throw Error("Unexpected diagnostic count");
    const { keyword, instancePath } = evaluate.errors[0];
    diag = [keyword, instancePath];
  }
  return ["STRUCTURAL_REJECT", 1, 1, diag];
}

function admitted(pkg, manifest, payload, reportDiagnostic) {
  const member = manifest.member;
  const unreadable = (code) => [code, 1, 0, null];
  let raw;
  try {
    raw = readFileSync(join(pkg, member.path));
  } catch (error) {
    if (error.code === "ENOENT") return unreadable("MEMBER_UNAVAILABLE");
    throw error;
  }
  if (sha(raw) !== member.sha256) return unreadable("MEMBER_DIGEST_MISMATCH");
  const schema = JSON.parse(raw);
  if (schema.$schema !== member.dialect) return unreadable("SCHEMA_DIALECT_MISMATCH");
  if (schema.$id !== manifest.core_release) return unreadable("SCHEMA_ID_MISMATCH");
  const failure = check(schema);
  if (failure) return unreadable(failure);
  return validate(schema, payload, reportDiagnostic);
}

function consume(name) {
  const pkg = join(ROOT, "cases", name);
  const trust = parse(join(ROOT, "trust", name + ".json"));
  const refused = (code) => [code, 0, 0, null];
  if (!ispin(trust.manifest_sha256)) return refused("MISSING_TRUST_PIN");
  const rawManifest = readFileSync(join(pkg, "manifest.json"));
  if (sha(rawManifest) !== trust.manifest_sha256) return refused("MANIFEST_DIGEST_MISMATCH");
  const manifest = JSON.parse(rawManifest);
  const issue = manifestIssue(manifest);
  if (issue) return refused(issue);
  return admitted(pkg, manifest, trust.payload, name.startsWith("struct-"));
}

const cases = parse(join(ROOT, "case-names.json"));
console.log(JSON.stringify(Object.fromEntries(cases.map((name) => [name, consume(name)]))));
