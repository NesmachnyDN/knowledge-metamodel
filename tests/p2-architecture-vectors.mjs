import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { configurePackageAdmission } from "../tools/p1-typed-core-admission.mjs";

const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const read = (path) => readFileSync(new URL(path, import.meta.url));
const exact = (path, pin) => {
  const raw = read(path);
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
};

const manifestPin = "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8";
const priorPin = "4c24e101cabb989aa55471f3e09c6b9e9b0658a8370d2af93743311596099a49";
const originalPin = "9879bd3aba2ac3053b3f47785ef2f5a1d3ba1452964ae2f64c71452b9314a5ac";
const key = (name) => "urn:kmm:example:p2:" + name;
const fragment = key("ev-1");

export function architecturePackage() {
  const base = "../model/p1-resource-identity/";
  return {
    manifest: read("../profiles/architecture/manifest.json"),
    typedCore: read(base + "typed-core.json"),
    syntheticProfile: read(base + "synthetic-profile.json"),
    profileBase: read("../profiles/architecture/profile-base.json"),
  };
}

function context() {
  const prior = exact("./fixtures/p2-architecture/candidate.json", priorPin);
  const raws = exact("./fixtures/p2-architecture/originals.json", originalPin);
  return {
    prior,
    originals: new Map(
      raws.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
    ),
  };
}

function run(Ajv, change = () => {}, variant = "exact", selected = fragment) {
  const trusted = context();
  const candidate = structuredClone(trusted.prior);
  if (variant === "missing") trusted.originals.clear();
  if (variant === "wrong") trusted.originals.set(key("source-r1"), Buffer.from("wrong"));
  const before = JSON.stringify(trusted.prior);
  const originals = JSON.stringify([...trusted.originals]);
  const admission = configurePackageAdmission(Ajv, architecturePackage(), manifestPin, trusted);
  change(candidate);
  const input = JSON.stringify(candidate);
  const result = admission(candidate, selected);
  assert.equal(JSON.stringify(candidate), input);
  assert.equal(JSON.stringify(trusted.prior), before);
  assert.equal(JSON.stringify([...trusted.originals]), originals);
  return result;
}

export function runArchitectureVectors(Ajv, realCompiler = false) {
  const baseline = run(Ajv);
  assert.deepEqual(baseline, {
    status: "ACCEPT_EXCERPT",
    excerpt: "Сервис предоставляет Customer API.",
    profileId: "urn:kmm:research:architecture-profile:0.1.0-candidate.1",
    profileSha256: "4f1a1aa57de9b32373e88731015306c4a18ee7f94cd30db8b4fbad8bd0f871ba",
    typedSchemaSha256: "5b7ecb9162b8c9e02154a2dc481738fc69dc901b4e46b58b1226c2ae79ce0ce1",
  });
  assert.equal(run(Ajv, undefined, "exact", key("ev-2")).excerpt, "Сервис читает Customer record.");
  const cases = [
    [
      "TYPE_UNDECLARED",
      (c) => {
        c.bundle.entity_revisions[0].type_id = key("unknown");
      },
    ],
    [
      "RELATION_UNDECLARED",
      (c) => {
        c.bundle.claim_revisions[0].relation_type_id = key("unknown");
      },
    ],
    [
      "RELATION_DOMAIN",
      (c) => {
        c.bundle.claim_revisions[0].subject_revision_id = key("interface-r1");
      },
    ],
    [
      "RELATION_RANGE",
      (c) => {
        c.bundle.claim_revisions[0].object_revision_id = key("data-r1");
      },
    ],
    [
      "RELATION_RANGE",
      (c) => {
        c.bundle.claim_revisions[1].object_revision_id = key("interface-r1");
      },
    ],
    [
      "PROPERTY_UNDECLARED",
      (c) => {
        c.property_values[0].property_id = key("unknown");
      },
    ],
    [
      "PROPERTY_OWNER_TYPE",
      (c) => {
        c.property_values[0].entity_revision_id = key("data-r1");
      },
    ],
    [
      "CORE_GRAPH_REJECT",
      (c) => {
        c.bundle.claim_revisions[0].object_revision_id = key("missing");
      },
    ],
    [
      "CORE_HISTORY_REJECT",
      (c) => {
        c.bundle.entity_revisions[0].label = "Rebound";
      },
    ],
    [
      "TYPED_HISTORY_REJECT",
      (c) => {
        c.property_values[0].integer_value = 2;
      },
    ],
  ];
  if (realCompiler)
    cases.push(
      [
        "TYPED_STRUCTURE_REJECT",
        (c) => {
          c.property_values[0].integer_value = "1";
        },
      ],
      [
        "TYPED_STRUCTURE_REJECT",
        (c) => {
          c.property_values[0].integer_value = true;
        },
      ],
    );
  for (const [status, mutate] of cases)
    assert.deepEqual(run(Ajv, mutate), { status, excerpt: null }, status);
  for (const [variant, status] of [
    ["missing", "HISTORY_VALID_NO_EXCERPT"],
    ["wrong", "CORE_ORIGINAL_REJECT"],
  ])
    assert.deepEqual(run(Ajv, undefined, variant), { status, excerpt: null });

  const base = "../model/p1-resource-identity/";
  const priorManifestPin = "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57";
  assert.throws(
    () =>
      configurePackageAdmission(
        Ajv,
        { ...architecturePackage(), profileBase: read(base + "profile-base.json") },
        manifestPin,
        context(),
      ),
    /PACKAGE_MEMBER_DIGEST_MISMATCH/,
  );
  assert.throws(
    () =>
      configurePackageAdmission(
        Ajv,
        { ...architecturePackage(), manifest: read(base + "manifest.json") },
        priorManifestPin,
        context(),
      ),
    /PACKAGE_MEMBER_DIGEST_MISMATCH/,
  );
  assert.throws(
    () => configurePackageAdmission(Ajv, architecturePackage(), priorManifestPin, context()),
    /PACKAGE_MANIFEST_DIGEST_MISMATCH/,
  );
  return cases.length + 7;
}

/** Type membership is not a claim; omission is not proof of absence either. */
export function checkTypeMembershipBoundary(Ajv) {
  const result = run(Ajv, (candidate) => {
    candidate.bundle.claim_revisions = [];
  });
  assert.deepEqual(result, run(Ajv));
  // run() also proves input, prior and originals remain byte-for-byte unchanged.
  // This is an excerpt resolution result, never a materialized relation or truth claim.
}

export function checkArchitectureIdentities() {
  const profile = JSON.parse(architecturePackage().profileBase);
  const allocations = JSON.parse(read("../model/p1-resource-identity/semantic-allocations.json"));
  const reserved = new Set(allocations.allocations.map(({ reserved_id }) => reserved_id));
  const types = profile.types.map(({ type_id }) => type_id);
  const ids = [
    ...types,
    ...profile.properties.map(({ property_id }) => property_id),
    ...profile.relations.map(({ relation_type_id }) => relation_type_id),
  ];
  assert.equal(ids.length, 6);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.match(
      id,
      /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    assert(!reserved.has(id));
  }
  for (const { owner_type_id } of profile.properties) assert(types.includes(owner_type_id));
  for (const { domain_type_id, range_type_id } of profile.relations) {
    assert(types.includes(domain_type_id));
    assert(types.includes(range_type_id));
  }
}
