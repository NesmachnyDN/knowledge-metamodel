/** Run the bounded optional typed candidate through its actual detached admission. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  configurePackageAdmission,
  configureSyntheticAdmission,
} from "../tools/p1-typed-core-admission.mjs";

const [, , lock, mode] = process.argv;
if (!lock || process.argv.length > 4 || (mode !== undefined && mode !== "--admit-sample"))
  throw Error("Pass the prepared P0 locked Node directory [--admit-sample]");
const deps = createRequire(resolve(lock, "package.json"));
assert.equal(deps("ajv/package.json").version, "8.20.0");
const Ajv = deps("ajv/dist/2019").default;
const fixture = (file) => readFileSync(new URL("fixtures/" + file + ".json", import.meta.url));
const typed = (file) => fixture("p1-typed-core/" + file);
const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const exactJson = (raw, digest) => {
  assert.equal(hash(raw), digest);
  return JSON.parse(raw);
};
const authority = exactJson(
  typed("authority"),
  "f887eafc5c486ed0b4c8e76122c5bd572050985e25f09c7ade46ef3c33e65bda",
);
const core = exactJson(fixture("p1-core/candidate-positive"), authority.prior_core);
const raws = exactJson(fixture("p1-core/originals"), authority.originals);
const key = (id) => "urn:kmm:example:p1:" + id;
const prior = {
  candidate_id: "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.1",
  candidate_version: "0.1.0-typed-candidate.1",
  bundle: core,
  property_values: authority.typed_history,
};

const retained = (name) =>
  readFileSync(new URL("../model/p1-resource-identity/" + name + ".json", import.meta.url));
const packageBytes = {
  manifest: retained("manifest"),
  typedCore: retained("typed-core"),
  syntheticProfile: retained("synthetic-profile"),
  profileBase: retained("profile-base"),
};
let packageCases = 0;

function run(change = () => {}, options = {}) {
  const profile = options.profile ?? "base";
  const candidate = structuredClone(prior);
  const originals = new Map(
    raws.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
  );
  const beforePrior = JSON.stringify(prior);
  if (options.original === "missing") originals.delete(key("source-a-r1"));
  if (options.original === "wrong")
    originals.set(key("source-a-r1"), originals.get(key("source-a-r2")));
  const beforeOriginals = JSON.stringify([...originals]);
  let profileBytes = options.missing ? null : typed("profile-" + profile);
  if (options.altered) profileBytes = Buffer.concat([profileBytes, Buffer.from("\n")]);
  const admission = configureSyntheticAdmission(Ajv, {
    profileBytes,
    profilePin: options.noPin ? null : authority.profile[profile],
    prior,
    originals,
  });
  const input = change(candidate) ?? candidate;
  const beforeInput = JSON.stringify(input);
  const result = admission(input, key("ev-1"));
  if (profile === "base" && !options.noPin && !options.missing && !options.altered) {
    const packageInlet = configurePackageAdmission(
      Ajv,
      packageBytes,
      "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57",
      { prior, originals },
    );
    const expected =
      result.status === "ACCEPT_EXCERPT"
        ? {
            ...result,
            typedSchemaSha256: "5b7ecb9162b8c9e02154a2dc481738fc69dc901b4e46b58b1226c2ae79ce0ce1",
          }
        : result;
    assert.deepEqual(packageInlet(input, key("ev-1")), expected);
    packageCases++;
  }
  assert.equal(JSON.stringify(input), beforeInput);
  assert.equal(JSON.stringify(prior), beforePrior);
  assert.equal(JSON.stringify([...originals]), beforeOriginals);
  return result;
}

function fresh(candidate) {
  const source = candidate.bundle.entity_revisions[0];
  const revision = key("app-r3");
  candidate.bundle.entity_revisions.push({ ...source, revision_id: revision });
  candidate.property_values.push({
    entity_revision_id: revision,
    property_id: key("capacity"),
    integer_value: 9,
  });
}

function changeClaim(field, value) {
  return (c) => {
    const row = c.bundle.claim_revisions[0];
    c.bundle.claim_revisions[0] = { ...row, [field]: key(value), revision_id: key("c1-r3") };
  };
}

const baseline = run();
assert.equal(baseline.status, "ACCEPT_EXCERPT");
assert.equal(baseline.excerpt, "Система exposes API.");
if (mode === "--admit-sample") {
  console.log(JSON.stringify(baseline));
} else {
  const expected = exactJson(
    typed("expected"),
    "1a54397eaced8df1d36111821febba4d908e622581d92ed039ef5464c19404b8",
  );
  const extension = run(fresh, { profile: "extension" });
  assert.equal(extension.typedSchemaSha256, baseline.typedSchemaSha256);
  assert.notEqual(extension.profileSha256, baseline.profileSha256);
  assert.equal(extension.excerpt, baseline.excerpt);
  const legacyPath = fileURLToPath(new URL("check_p1_layered_core.mjs", import.meta.url));
  const env = { ...process.env };
  delete env.NODE_PATH;
  delete env.NODE_OPTIONS;
  const legacy = JSON.parse(
    execFileSync(process.execPath, [legacyPath, resolve(lock), "--admit-sample"], { env }),
  );
  assert.equal(
    legacy.core_sha256,
    "3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e",
  );
  assert.equal(
    legacy.layered_envelope_sha256,
    "6fe4f3aabcbee66e6c86607c4ca25618850ca649eaa84505350bc0c1f46044ae",
  );
  const versions = exactJson(
    typed("version-regression"),
    "1312e52a242652dc7c011bb6122ac5afb7fa5e6c2db78d460050256cbfddc55c",
  );
  assert.equal(core.core_version, versions.supported);
  assert.equal(legacy.status, versions.legacy_exact_status);
  const unsupported = run((candidate) => {
    candidate.bundle.core_version = versions.unsupported;
  });
  assert.deepEqual(unsupported, { status: versions.typed_unsupported_status, excerpt: null });
  const sealedBundle = new Proxy(
    { ...core, core_version: versions.unsupported },
    {
      get(target, field) {
        assert.equal(field, "core_version", "Unsupported embedded release reached protected input");
        return target[field];
      },
    },
  );
  const incompatibleInlet = configureSyntheticAdmission(Ajv, {
    profileBytes: typed("profile-base"),
    profilePin: authority.profile.base,
    prior,
    originals: new Map(
      raws.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
    ),
  });
  assert.deepEqual(incompatibleInlet({ ...prior, bundle: sealedBundle }, key("ev-1")), unsupported);
  console.log("Unsupported embedded Core version rejected before graph or evidence input access");
  const actual = {
    valid: baseline,
    "fresh-property-authorized": extension,
    "fresh-property-with-base-profile": run(fresh),
    "fresh-property-without-profile-pin": run(fresh, { profile: "extension", noPin: true }),
    "fresh-profile-tampered": run(fresh, { profile: "extension", altered: true }),
    "profile-bytes-missing": run(undefined, { missing: true }),
    "duplicate-property-declaration": run(undefined, { profile: "duplicate" }),
    "conflicting-property-declaration": run(undefined, { profile: "conflict" }),
    "unknown-entity-type": run((c) => {
      c.bundle.entity_revisions[0].type_id = key("unlisted");
    }),
    "unknown-property": run((c) => {
      c.property_values[0].property_id = key("unlisted");
    }),
    "unknown-relation": run(changeClaim("relation_type_id", "unlisted")),
    "wrong-property-owner": run((c) => {
      c.property_values[0].entity_revision_id = key("api-r1");
    }),
    "wrong-scalar-numeric-string": run((c) => {
      c.property_values[0].integer_value = "3";
    }),
    "wrong-scalar-boolean": run((c) => {
      c.property_values[0].integer_value = true;
    }),
    "wrong-known-target-kind": run(changeClaim("object_revision_id", "app-r2")),
    "wrong-known-subject-kind": run(changeClaim("subject_revision_id", "api-r1")),
    "dangling-target": run(changeClaim("object_revision_id", "missing")),
    "wrong-candidate-id": run((c) => {
      c.candidate_id = "unlisted";
    }),
    "unqualified-legacy": run((c) => c.bundle),
    "legacy-exact-route": legacy,
    "history-rebind": run((c) => {
      c.bundle.entity_revisions[0].label = "Changed historical bytes";
    }),
    "typed-property-history-rebind": run((c) => {
      c.property_values[0].integer_value = 4;
    }),
    "valid-history-missing-original": run(undefined, { original: "missing" }),
    "wrong-original": run(undefined, { original: "wrong" }),
  };
  assert.deepEqual(
    Object.fromEntries(Object.entries(actual).map(([id, { status }]) => [id, status])),
    expected,
  );
  for (const row of Object.values(actual))
    assert.equal(row.excerpt, row.status === "ACCEPT_EXCERPT" ? baseline.excerpt : null);
  console.log(
    Object.keys(actual).length + "/24 exact expected outcomes; prior and original inputs unchanged",
  );
  assert.equal(packageCases, 18);
  console.log(
    packageCases + "/18 retained-package parity outcomes (including embedded version refusal)",
  );
  console.log("Candidate schema", baseline.typedSchemaSha256);
  console.log(
    "Base and extension exact independent profile pins",
    baseline.profileSha256,
    extension.profileSha256,
  );
}
