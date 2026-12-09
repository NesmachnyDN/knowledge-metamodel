/* Detached, read-only consumer for the synthetic P1.6 witness only. */
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { lstatSync, readFileSync, readdirSync } = require("node:fs");
const { createRequire } = require("node:module");
const { join, resolve } = require("node:path");
const { isDeepStrictEqual: eq } = require("node:util");

const deps = createRequire(resolve(process.argv[2], "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
const layers = ["structure", "preprojection-integrity", "known-history", "original-resolution"];
const handlerPin = "c2a99bea4f0fe4052211730aa4f1c81e3613f2a7a683bd17f74a658784fbb144";
const authorityFixturePin = "3ba5a885de2f5f49501c2956cc9aa54317b6af859490d6ebfc4131eb9c8a426f";
const corePin = "3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e";
const dialect = "https://json-schema.org/draft/2019-09/schema";
const release = "urn:kmm:research:artifact:core:0.1.0-candidate.1";
const hash = (raw) => createHash("sha256").update(raw).digest("hex");

function immutable(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) immutable(child);
    Object.freeze(value);
  }
  return value;
}

function readExact(path, pin, unavailable, mismatch) {
  let bytes;
  try {
    if (!lstatSync(path).isFile()) return { error: unavailable };
    bytes = readFileSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return { error: unavailable };
    throw error;
  }
  return hash(bytes) === pin ? { bytes } : { error: mismatch };
}

function admits(manifest) {
  const expected = {
    status: "non-normative-synthetic-only",
    profile: "p16-layered-witness",
    core_release: release,
    member: { path: "core.schema.json", sha256: corePin, root: "Core", dialect },
    required_layers: layers,
    runtime_imports: [],
    local_handler: { name: "existing-core-integrity-research-handler", sha256: handlerPin },
    compatibility: "unknown-not-claimed",
  };
  return eq(manifest, expected);
}

function checkStructure(authority, candidate, calls) {
  const carrier = join(__dirname, "carrier");
  const manifest = readExact(
    join(carrier, "manifest.json"),
    authority.manifest_sha256,
    "MANIFEST_UNAVAILABLE",
    "MANIFEST_DIGEST_MISMATCH",
  );
  if (manifest.error) return manifest.error;
  if (!admits(JSON.parse(manifest.bytes))) return "UNSUPPORTED_LAYERED_CARRIER";
  if (authority.handler_sha256 !== handlerPin) return "HANDLER_PIN_MISMATCH";
  const member = readExact(
    join(carrier, "core.schema.json"),
    corePin,
    "MEMBER_UNAVAILABLE",
    "MEMBER_DIGEST_MISMATCH",
  );
  if (member.error) return member.error;
  const schema = JSON.parse(member.bytes);
  const ajv = new Ajv({ strict: true, allErrors: true, coerceTypes: false });
  for (const keyword of ["version", "metamodel_version"])
    ajv.addKeyword({ keyword, schemaType: "string" });
  const validate = ajv.compile(schema);
  calls[0]++;
  return validate(candidate) ? null : "STRUCTURE_REJECT";
}

async function installed(home) {
  // Not configurable by any package, request, authority record or command argument.
  // Compute an exact known repository digest before importing the identical byte buffer.
  const path = join(home, "installed", "p1-core-integrity.mjs");
  const resource = readExact(path, handlerPin, "HANDLER_UNAVAILABLE", "HANDLER_DIGEST_MISMATCH");
  if (resource.error) return resource;
  const handler = await import("data:text/javascript;base64," + resource.bytes.toString("base64"));
  return { handler };
}

function historyAndOriginal(home, candidate, authority, position, handler, calls, finish) {
  const context = join(home, "context");
  const history = readExact(
    join(context, "history.json"),
    authority.history_sha256,
    "HISTORY_CONTEXT_UNAVAILABLE",
    "HISTORY_CONTEXT_DIGEST_MISMATCH",
  );
  if (history.error) return finish(history.error);
  calls[2]++;
  if (!handler.preservesKnownHistory(candidate, immutable(JSON.parse(history.bytes))))
    return finish("HISTORY_REJECT", "REJECT");
  const originals = readExact(
    join(context, "originals.json"),
    authority.originals_sha256,
    "ORIGINAL_CONTEXT_UNAVAILABLE",
    "ORIGINAL_CONTEXT_DIGEST_MISMATCH",
  );
  if (originals.error) return finish(originals.error, "VALID");
  const raw = new Map(
    JSON.parse(originals.bytes).map(({ source_revision_id, utf8 }) => [
      source_revision_id,
      Buffer.from(utf8),
    ]),
  );
  const fingerprints = () => [...raw.entries()].map(([key, bytes]) => [key, hash(bytes)]);
  const before = fingerprints();
  calls[3]++;
  const found = handler.resolveOriginal(candidate, raw, candidate.evidence_fragments.at(position));
  assert.deepEqual(fingerprints(), before);
  if (found.status === "ACCEPT") return finish("ACCEPT_EXCERPT", "VALID", found.excerpt);
  assert.equal(found.excerpt, null);
  const code = { UNAVAILABLE: "HISTORY_VALID_NO_EXCERPT", REJECT: "ORIGINAL_REJECT" }[found.status];
  assert(code);
  return finish(code, "VALID");
}

async function run(home, authority) {
  // Requests select only synthetic payload and fragment. Any asserted authority is ignored.
  const { payload, fragment } = JSON.parse(readFileSync(join(home, "request.json")));
  const calls = [0, 0, 0, 0];
  const untouched = structuredClone(payload);
  const finish = (status, history = null, excerpt = null, graph = null) => {
    assert.deepEqual(payload, untouched);
    return [status, calls, history, excerpt, graph];
  };
  const candidate = immutable(payload);
  const refused = checkStructure(authority, candidate, calls);
  if (refused) return finish(refused);
  const resource = await installed(home);
  if (resource.error) return finish(resource.error);
  calls[1]++;
  const violations = resource.handler.graphFindings(candidate);
  if (violations.length) return finish("GRAPH_REJECT", null, null, violations);
  return historyAndOriginal(home, candidate, authority, fragment, resource.handler, calls, finish);
}

(async () => {
  const cases = join(__dirname, "cases");
  const table = readExact(
    join(__dirname, "authority", "pins.json"),
    authorityFixturePin,
    "AUTHORITY_FIXTURE_UNAVAILABLE",
    "AUTHORITY_FIXTURE_DIGEST_MISMATCH",
  );
  if (table.error) throw Error(table.error);
  const trusted = immutable(JSON.parse(table.bytes));
  const identityCases = ["second-original-only", "second-original-missing"];
  const entries = readdirSync(cases, { withFileTypes: true });
  let identityPins;
  if (entries.some((entry) => identityCases.includes(entry.name))) {
    const identities = readExact(
      join(__dirname, "authority", "identity-pins.json"),
      "1210db11f794402256d39777d045ba098d6c727cecedd1cf7779072d0f46757a",
      "IDENTITY_AUTHORITY_UNAVAILABLE",
      "IDENTITY_AUTHORITY_DIGEST_MISMATCH",
    );
    if (identities.error) throw Error(identities.error);
    identityPins = immutable(JSON.parse(identities.bytes));
  }
  const measured = {};
  for (const entry of entries) {
    assert(entry.isDirectory() && /^[A-Za-z0-9-]+$/.test(entry.name));
    const identityCase = identityCases.includes(entry.name);
    assert(identityCase || trusted.cases.includes(entry.name), "Not an admitted local test case");
    const override = identityCase
      ? identityPins[entry.name]
      : (trusted.overrides[entry.name] ?? {});
    if (identityCase) assert.deepEqual(Object.keys(override), ["originals_sha256"]);
    measured[entry.name] = await run(join(cases, entry.name), { ...trusted.default, ...override });
  }
  console.log(JSON.stringify(measured));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
