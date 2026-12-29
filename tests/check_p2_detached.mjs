/** Opt-in detached D02 consumer; uses only the explicitly provisioned public fixture. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { configurePackageAdmission } from "../tools/p1-typed-core-admission.mjs";

const manifestPin = "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const selected = "urn:kmm:example:p2:ev-1";
const [, , carrier, fixtures, lock] = process.argv;
assert(
  carrier && fixtures && lock && process.argv.length === 5,
  "Pass carrier, fixture and locked Node directories",
);
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;

function exactFixture(name, pin) {
  const raw = readFileSync(join(fixtures, name));
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
}

const prior = exactFixture(
  "candidate.json",
  "4c24e101cabb989aa55471f3e09c6b9e9b0658a8370d2af93743311596099a49",
);
prior.candidate_version = "0.1.0-typed-candidate.2";
prior.candidate_id = "urn:kmm:research:typed:candidate:" + prior.candidate_version;
const originalRows = exactFixture(
  "originals.json",
  "9879bd3aba2ac3053b3f47785ef2f5a1d3ba1452964ae2f64c71452b9314a5ac",
);
const originals = new Map(
  originalRows.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
);
const bytes = Object.fromEntries(
  Object.entries({
    manifest: "manifest.json",
    typedCore: "typed-core.json",
    syntheticProfile: "synthetic-profile.json",
    profileBase: "profile-base.json",
  }).map(([field, filename]) => [field, readFileSync(join(carrier, filename))]),
);
assert.equal(hash(bytes.manifest), manifestPin);
const manifest = JSON.parse(bytes.manifest);
assert.equal(manifest.status, "synthetic-research-only");
assert.deepEqual(manifest.runtime_imports, []);
assert.deepEqual(manifest.required_layers, ["structure"]);
assert.deepEqual(Object.values(manifest.compatibility), [
  "unknown-not-claimed",
  "unknown-not-claimed",
]);

function admit(input = bytes, pin = manifestPin, availableOriginals = originals) {
  return configurePackageAdmission(Ajv, input, pin, { prior, originals: availableOriginals }, true);
}

function refusal(candidate, expected, lastStage, availableOriginals = originals) {
  const before = structuredClone(candidate);
  const { result, layers } = admit(bytes, manifestPin, availableOriginals)(candidate, selected);
  assert.equal(result.status, expected);
  assert.equal(result.excerpt, null);
  assert.equal(layers.at(-1).stage, lastStage);
  assert.deepEqual(candidate, before);
}

const candidate = structuredClone(prior);
const before = structuredClone(candidate);
const sealedHashes = Object.values(bytes).map(hash);
const { result, layers } = admit()(candidate, selected);
assert.equal(result.status, "ACCEPT_EXCERPT");
assert.equal(result.excerpt, "Сервис предоставляет Customer API.");
assert.equal(result.profileId, manifest.profile.release);
assert.equal(result.profileSha256, manifest.members[2].sha256);
assert.equal(result.typedSchemaSha256, manifest.members[0].sha256);
assert.deepEqual(
  layers.map(({ stage, outcome }) => [stage, outcome]),
  [
    ["profile-admission", "PASS"],
    ["embedded-release-guard", "PASS"],
    ["structure", "PASS"],
    ["graph", "PASS"],
    ["typed-constraints", "PASS"],
    ["core-history", "PASS"],
    ["typed-history", "PASS"],
    ["fragment-selection", "PASS"],
    ["original-resolution", "PASS"],
  ],
);

assert.throws(() => admit(bytes, null), /PACKAGE_TRUST_PIN_MISSING/);
assert.throws(() => admit(bytes, "0".repeat(64)), /PACKAGE_MANIFEST_DIGEST_MISMATCH/);
const repinned = Buffer.concat([bytes.manifest, Buffer.from("\n")]);
assert.throws(
  () => admit({ ...bytes, manifest: repinned }, hash(repinned)),
  /PACKAGE_MANIFEST_UNSUPPORTED/,
);
for (const field of ["typedCore", "syntheticProfile", "profileBase"]) {
  assert.throws(() => admit({ ...bytes, [field]: undefined }), /PACKAGE_BYTES_UNAVAILABLE/);
  assert.throws(
    () => admit({ ...bytes, [field]: Buffer.concat([bytes[field], Buffer.from("\n")]) }),
    /PACKAGE_MEMBER_DIGEST_MISMATCH/,
  );
}
const duplicate = structuredClone(candidate);
duplicate.bundle.entity_revisions.push(structuredClone(duplicate.bundle.entity_revisions[0]));
refusal(duplicate, "CORE_GRAPH_REJECT", "graph");
const missingRevision = structuredClone(candidate);
missingRevision.bundle.entity_revisions = missingRevision.bundle.entity_revisions.filter(
  ({ revision_id }) => revision_id !== "urn:kmm:example:p2:interface-r1",
);
assert.equal(
  missingRevision.bundle.entity_revisions.length,
  candidate.bundle.entity_revisions.length - 1,
);
refusal(missingRevision, "CORE_GRAPH_REJECT", "graph");
refusal(candidate, "HISTORY_VALID_NO_EXCERPT", "original-resolution", new Map());
assert.deepEqual(candidate, before);
assert.deepEqual(prior, before);
assert.deepEqual(Object.values(bytes).map(hash), sealedHashes);
assert.deepEqual(
  [...originals],
  originalRows.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
);
console.log("13/13 detached D02 exact-carrier and layer-refusal witnesses PASS; research only");
