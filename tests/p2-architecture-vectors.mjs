import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { configurePackageAdmission } from "../tools/p1-typed-core-admission.mjs";
import { D02_PIN, decodeMapping, encodeMapping } from "../tools/p2-markdown-mapping.mjs";
import { previewArchitecturePair } from "../tools/p2-architecture-preview.mjs";

const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const read = (path) => readFileSync(new URL(path, import.meta.url));
const exact = (path, pin) => {
  const raw = read(path);
  assert.equal(hash(raw), pin);
  return JSON.parse(raw);
};

const variants = {
  historical: {
    model: "../model/p1-resource-identity/",
    profile: "../profiles/architecture/",
    manifestPin: "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8",
    priorManifestPin: "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57",
    profileId: "urn:kmm:research:architecture-profile:0.1.0-candidate.1",
    profileSha256: "4f1a1aa57de9b32373e88731015306c4a18ee7f94cd30db8b4fbad8bd0f871ba",
    typedSchemaSha256: "5b7ecb9162b8c9e02154a2dc481738fc69dc901b4e46b58b1226c2ae79ce0ce1",
    candidateVersion: "0.1.0-typed-candidate.1",
  },
  d02: {
    model: "../model/p1-explicit-identities/",
    profile: "../profiles/architecture-d02-research/",
    manifestPin: "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46",
    priorManifestPin: "c269c20bb47c5ddde2dedb3bff8e8ff28b338ccdb72c46b0fa7ed6ea6760cfc0",
    profileId: "urn:kmm:research:architecture-profile:0.1.0-candidate.2",
    profileSha256: "ec4da458d98b7d549447070729db63499aa3d30ea49d780dc2cfd215579a7f93",
    typedSchemaSha256: "4d363d9d934473dc587feb6c0a9324221324effb68f69e8b8b276c05cf534830",
    candidateVersion: "0.1.0-typed-candidate.2",
  },
};
function coordinates(candidate, version) {
  candidate.candidate_version = variants[version].candidateVersion;
  candidate.candidate_id = "urn:kmm:research:typed:candidate:" + candidate.candidate_version;
}
const priorPin = "4c24e101cabb989aa55471f3e09c6b9e9b0658a8370d2af93743311596099a49";
const originalPin = "9879bd3aba2ac3053b3f47785ef2f5a1d3ba1452964ae2f64c71452b9314a5ac";
const key = (name) => "urn:kmm:example:p2:" + name;
const fragment = key("ev-1");

export function architecturePackage(version = "historical") {
  const { model: base, profile } = variants[version];
  return {
    manifest: read(profile + "manifest.json"),
    typedCore: read(base + "typed-core.json"),
    syntheticProfile: read(base + "synthetic-profile.json"),
    profileBase: read(profile + "profile-base.json"),
  };
}

function context(version) {
  const prior = exact("./fixtures/p2-architecture/candidate.json", priorPin);
  coordinates(prior, version);
  const raws = exact("./fixtures/p2-architecture/originals.json", originalPin);
  return {
    prior,
    originals: new Map(
      raws.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
    ),
  };
}

function run(
  Ajv,
  version,
  change = () => {},
  variant = "exact",
  selected = fragment,
  trace = false,
) {
  const trusted = context(version);
  const candidate = structuredClone(trusted.prior);
  if (variant === "missing") trusted.originals.clear();
  if (variant === "wrong") trusted.originals.set(key("source-r1"), Buffer.from("wrong"));
  const before = JSON.stringify(trusted.prior);
  const originals = JSON.stringify([...trusted.originals]);
  const admission = configurePackageAdmission(
    Ajv,
    architecturePackage(version),
    variants[version].manifestPin,
    trusted,
    trace,
  );
  change(candidate);
  const input = JSON.stringify(candidate);
  const result = admission(candidate, selected);
  assert.equal(JSON.stringify(candidate), input);
  assert.equal(JSON.stringify(trusted.prior), before);
  assert.equal(JSON.stringify([...trusted.originals]), originals);
  return result;
}

export function runArchitectureVectors(Ajv, realCompiler = false, version = "historical") {
  const {
    model: base,
    manifestPin,
    priorManifestPin,
    profileId,
    profileSha256,
    typedSchemaSha256,
  } = variants[version];
  const evaluate = (...args) => run(Ajv, version, ...args);
  const baseline = evaluate();
  assert.deepEqual(baseline, {
    status: "ACCEPT_EXCERPT",
    excerpt: "Сервис предоставляет Customer API.",
    profileId,
    profileSha256,
    typedSchemaSha256,
  });
  assert.equal(evaluate(undefined, "exact", key("ev-2")).excerpt, "Сервис читает Customer record.");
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
    assert.deepEqual(evaluate(mutate), { status, excerpt: null }, status);
  for (const [variant, status] of [
    ["missing", "HISTORY_VALID_NO_EXCERPT"],
    ["wrong", "CORE_ORIGINAL_REJECT"],
  ])
    assert.deepEqual(evaluate(undefined, variant), { status, excerpt: null });

  assert.throws(
    () =>
      configurePackageAdmission(
        Ajv,
        {
          ...architecturePackage(version),
          profileBase: read("./fixtures/p1-typed-core/profile-base.json"),
        },
        manifestPin,
        context(version),
      ),
    /PACKAGE_MEMBER_DIGEST_MISMATCH/,
  );
  assert.throws(
    () =>
      configurePackageAdmission(
        Ajv,
        { ...architecturePackage(version), manifest: read(base + "manifest.json") },
        priorManifestPin,
        context(version),
      ),
    /PACKAGE_MEMBER_DIGEST_MISMATCH/,
  );
  assert.throws(
    () =>
      configurePackageAdmission(
        Ajv,
        architecturePackage(version),
        priorManifestPin,
        context(version),
      ),
    /PACKAGE_MANIFEST_DIGEST_MISMATCH/,
  );
  return cases.length + 7;
}

/** D04 detached research: exact D02 package, graph gate before history/resolution. */
export function runD04GraphWitnesses(Ajv) {
  const cases = [
    (b) => b.entity_revisions.push(structuredClone(b.entity_revisions[0])),
    (b) => {
      b.claim_revisions[0].revision_id = b.entity_revisions[0].revision_id;
    },
    (b) => b.evidence_fragments.push(structuredClone(b.evidence_fragments[0])),
    (b) => {
      b.evidence_fragments[0].source_revision_id = key("unbound-source");
    },
    (b) => {
      b.claim_revisions[0].evidence[0].fragment_id = key("unbound-fragment");
    },
    (b) => b.claim_revisions[0].evidence.push(structuredClone(b.claim_revisions[0].evidence[0])),
    (b) => {
      b.evidence_fragments[0].locator.end = b.evidence_fragments[0].locator.start;
    },
  ];
  for (const change of cases) {
    const observed = run(Ajv, "d02", (c) => change(c.bundle), "exact", fragment, true);
    assert.deepEqual(observed, {
      result: { status: "CORE_GRAPH_REJECT", excerpt: null },
      layers: [
        { stage: "profile-admission", outcome: "PASS" },
        { stage: "embedded-release-guard", outcome: "PASS" },
        { stage: "structure", outcome: "PASS" },
        { stage: "graph", outcome: "REJECT" },
      ],
    });
  }
  return cases.length;
}

/** D05 real compiler admission of the exact lossless D02 mapping and path rename. */
export function runD05MappingWitnesses(Ajv) {
  const trusted = context("d02");
  const original = structuredClone(trusted.prior);
  const originalBytes = JSON.stringify([...trusted.originals]);
  const notes = encodeMapping(original, D02_PIN);
  const renamed = new Map(
    [...notes].map(([path, note]) => [
      path === "source-0.md" ? "renamed-source.md" : path,
      note.replaceAll("[[source-0]]", "[[renamed-source]]"),
    ]),
  );
  const admission = configurePackageAdmission(Ajv, architecturePackage("d02"), D02_PIN, trusted);
  const expected = run(Ajv, "d02");
  for (const mapped of [notes, renamed]) {
    const decoded = decodeMapping(mapped, D02_PIN);
    assert.deepEqual(decoded, original);
    assert.deepEqual(admission(decoded, fragment), expected);
  }
  assert.deepEqual(trusted.prior, original);
  assert.equal(JSON.stringify([...trusted.originals]), originalBytes);
  return 2;
}

/** Type membership is not a claim; omission is not proof of absence either. */
export function checkTypeMembershipBoundary(Ajv, version = "historical") {
  const result = run(Ajv, version, (candidate) => {
    candidate.bundle.claim_revisions = [];
  });
  assert.deepEqual(result, run(Ajv, version));
  // run() also proves input, prior and originals remain byte-for-byte unchanged.
  // This is an excerpt resolution result, never a materialized relation or truth claim.
}

export function checkArchitectureIdentities(version = "historical") {
  const profile = JSON.parse(architecturePackage(version).profileBase);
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

export function checkArchitectureVersionRefusals(Ajv) {
  for (const [current, other] of [
    ["historical", "d02"],
    ["d02", "historical"],
  ]) {
    assert.deepEqual(
      run(Ajv, current, (candidate) => coordinates(candidate, other)),
      { status: "TYPED_STRUCTURE_REJECT", excerpt: null },
    );
  }
}

/** D06/D07 one explicitly pinned research preview, not substitution or apply. */
export function runDirectionalPreviewWitnesses(Ajv) {
  const historical = architecturePackage("historical");
  const d02 = architecturePackage("d02");
  for (const [version, bytes] of [
    ["historical", historical],
    ["d02", d02],
  ]) {
    const manifest = JSON.parse(bytes.manifest);
    assert.equal(hash(bytes.manifest), variants[version].manifestPin);
    assert.deepEqual(manifest.compatibility, {
      core_to_profile: "unknown-not-claimed",
      profile_to_core: "unknown-not-claimed",
    });
    assert.equal(manifest.core.version, variants[version].candidateVersion);
    assert.equal(manifest.profile.release, variants[version].profileId);
  }
  const original = read("./fixtures/p2-architecture/candidate.json");
  const request = {
    sourcePin: variants.historical.manifestPin,
    targetPin: variants.d02.manifestPin,
    sourcePackage: historical,
    targetPackage: d02,
    originalBytes: original,
    originalPin: priorPin,
    sourceTrusted: context("historical"),
    targetTrusted: context("d02"),
    fragmentId: fragment,
  };
  const frozen = structuredClone(request);
  const bytesOf = (candidate) => Buffer.from(JSON.stringify(candidate));
  const result = previewArchitecturePair(Ajv, request);
  const expected = JSON.parse(original);
  coordinates(expected, "d02");
  assert.deepEqual(result, {
    status: "PREVIEW_ACCEPT",
    sourcePin: request.sourcePin,
    targetPin: request.targetPin,
    originalPin: priorPin,
    staged: expected,
  });
  const resultBytes = bytesOf(expected);
  assert.deepEqual(previewArchitecturePair(Ajv, { ...request, stagedBytes: resultBytes }), result);
  const changed = (change) => {
    const value = structuredClone(expected);
    change(value);
    return bytesOf(value);
  };
  const wrongRelease = bytesOf(expected);
  const invalidSource = JSON.parse(original);
  invalidSource.bundle.claim_revisions[0].subject_revision_id = key("unbound");
  const invalidSourceBytes = bytesOf(invalidSource);
  const duplicateIdentityBytes = Buffer.from(
    original
      .toString()
      .replace('"entity_id":', '"entity_id":"urn:kmm:example:p2:discarded","entity_id":'),
  );
  const duplicateRootBytes = Buffer.from(
    original.toString().replace('"candidate_id":', '"candidate_id":"discarded","candidate_id":'),
  );
  assert.notDeepEqual(duplicateIdentityBytes, original);
  assert.notDeepEqual(duplicateRootBytes, original);

  const targetWrongOriginal = context("d02");
  targetWrongOriginal.originals.set(key("source-r1"), Buffer.from("wrong"));

  const cases = [
    [{ sourcePin: request.targetPin, targetPin: request.sourcePin }, "DIRECTION_OR_PIN"],
    [{ targetPin: request.sourcePin }, "DIRECTION_OR_PIN"],
    [{ targetPin: "latest" }, "DIRECTION_OR_PIN"],
    [{ sourcePin: undefined }, "DIRECTION_OR_PIN"],
    [{ originalPin: "0".repeat(64) }, "ORIGINAL_PIN"],
    [
      { originalBytes: duplicateIdentityBytes, originalPin: hash(duplicateIdentityBytes) },
      "ORIGINAL_BYTES",
    ],
    [
      { originalBytes: duplicateRootBytes, originalPin: hash(duplicateRootBytes) },
      "ORIGINAL_BYTES",
    ],

    [{ originalBytes: Buffer.concat([original, Buffer.from(" ")]) }, "ORIGINAL_PIN"],
    [{ originalBytes: wrongRelease, originalPin: hash(wrongRelease) }, "SOURCE_RELEASE"],
    [{ sourcePackage: d02 }, "SOURCE_ADMISSION"],
    [
      { originalBytes: invalidSourceBytes, originalPin: hash(invalidSourceBytes) },
      "SOURCE_ADMISSION",
    ],

    [{ sourcePackage: { ...historical, typedCore: d02.typedCore } }, "SOURCE_ADMISSION"],
    [{ targetPackage: historical }, "TARGET_ADMISSION"],
    [
      { targetPackage: { ...d02, syntheticProfile: historical.syntheticProfile } },
      "TARGET_ADMISSION",
    ],
    [{ stagedBytes: bytesOf(JSON.parse(original)) }, "TARGET_RELEASE"],
    [{ targetTrusted: targetWrongOriginal }, "TARGET_ADMISSION"],
    [
      {
        stagedBytes: Buffer.from(
          resultBytes
            .toString()
            .replace('"candidate_id":', '"extra":null,"extra":null,"candidate_id":'),
        ),
      },
      "STAGED_BYTES",
    ],
    [{ stagedBytes: Buffer.concat([resultBytes, Buffer.from(" ")]) }, "STAGED_BYTES"],
    [
      {
        stagedBytes: changed((v) => {
          v.bundle.claim_revisions[0].subject_revision_id = key("unbound");
        }),
      },
      "TARGET_ADMISSION",
    ],
    [
      {
        stagedBytes: changed((v) => {
          v.bundle.entity_revisions.push({
            ...v.bundle.entity_revisions[0],
            entity_id: key("extra"),
            revision_id: key("extra-r1"),
          });
        }),
      },
      "SEMANTIC_OR_ORIGINAL_CHANGE",
    ],
  ];
  for (const [patch, reason] of cases)
    assert.deepEqual(previewArchitecturePair(Ajv, { ...request, ...patch }), {
      status: "REJECT",
      reason,
      staged: null,
    });
  assert.deepEqual(structuredClone(request), frozen);
  assert.deepEqual(resultBytes, bytesOf(expected));
  return cases.length + 2;
}
