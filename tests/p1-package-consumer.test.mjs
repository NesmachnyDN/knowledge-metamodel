import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  configurePackageAdmission,
  configureSyntheticAdmission,
} from "../tools/p1-typed-core-admission.mjs";
import { fixture } from "./p1-core-vectors.mjs";
import {
  checkCompilerCutoff,
  checkLayerCutoffs,
  checkPackageSubstitutions,
  runTypedReceiptVectors,
} from "./p1-typed-receipt-vectors.mjs";
import {
  checkArchitectureIdentities,
  checkTypeMembershipBoundary,
  runArchitectureVectors,
  runD04GraphWitnesses,
  runDirectionalPreviewWitnesses,
} from "./p2-architecture-vectors.mjs";

const MANIFEST_PIN = "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57";
const CORE_PIN = "5b7ecb9162b8c9e02154a2dc481738fc69dc901b4e46b58b1226c2ae79ce0ce1";
const PROFILE_PIN = "27450ad8aceb64f90bcb3e4032b2bbbe0b3ed61d6382ee2166ff18d8f39e0242";
const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const typed = (name) =>
  readFileSync(new URL("./fixtures/p1-typed-core/" + name + ".json", import.meta.url));
const key = (name) => "urn:kmm:example:p1:" + name;
const fragment = key("ev-1");

function packageBytes() {
  const read = (name) =>
    readFileSync(new URL("../model/p1-resource-identity/" + name + ".json", import.meta.url));
  return {
    manifest: read("manifest"),
    typedCore: read("typed-core"),
    syntheticProfile: read("synthetic-profile"),
    profileBase: read("profile-base"),
  };
}

function context() {
  const authority = JSON.parse(typed("authority"));
  return {
    prior: {
      candidate_id: "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.1",
      candidate_version: "0.1.0-typed-candidate.1",
      bundle: fixture("candidate-positive"),
      property_values: authority.typed_history,
    },
    originals: new Map(
      fixture("originals").map(({ source_revision_id, utf8 }) => [
        source_revision_id,
        Buffer.from(utf8),
      ]),
    ),
  };
}

// A compiler spy, NOT a schema implementation. Real Ajv is checked by the opt-in locked runner.
function compiler(calls, outcomes = {}) {
  return class {
    registry = new Map();
    constructor(options) {
      assert.deepEqual(options, { strict: true, allErrors: true, coerceTypes: false });
      calls.push("registry");
    }
    addKeyword({ keyword, schemaType }) {
      assert.equal(schemaType, "string");
      calls.push(keyword);
    }
    addSchema(schema) {
      assert(!this.registry.has(schema.$id));
      this.registry.set(schema.$id, schema);
      calls.push(schema.$id);
    }
    getSchema(id) {
      return outcomes.missing === id ? undefined : this.compile(this.registry.get(id));
    }
    compile(schema) {
      assert(schema);
      const isCore = Object.hasOwn(schema.properties, "candidate_id");
      calls.push(isCore ? "compile-core" : "compile-profile");
      const validate = () => !(isCore ? outcomes.coreReject : outcomes.profileReject);
      validate.schema = schema;
      return validate;
    }
  };
}

function inlet(trusted, options = {}) {
  return configurePackageAdmission(compiler([], options), packageBytes(), MANIFEST_PIN, trusted);
}

test("package verification precedes schema compiler and trusted context access", () => {
  const calls = [];
  const Ajv = compiler(calls);
  const sealed = new Proxy({}, { get: () => assert.fail("Unverified package reached context") });
  for (const pin of [null, "", "bad", "A".repeat(64)]) {
    assert.throws(
      () => configurePackageAdmission(Ajv, {}, pin, sealed),
      /PACKAGE_TRUST_PIN_MISSING/,
    );
  }
  assert.throws(
    () => configurePackageAdmission(Ajv, { manifest: Buffer.alloc(65537) }, MANIFEST_PIN, sealed),
    /PACKAGE_BYTES_UNAVAILABLE/,
  );
  assert.throws(
    () => configurePackageAdmission(Ajv, packageBytes(), "0".repeat(64), sealed),
    /PACKAGE_MANIFEST_DIGEST_MISMATCH/,
  );
  const repinned = Buffer.concat([packageBytes().manifest, Buffer.from("\n")]);
  assert.throws(
    () => configurePackageAdmission(Ajv, { manifest: repinned }, hash(repinned), sealed),
    /PACKAGE_MANIFEST_UNSUPPORTED/,
  );
  for (const field of ["typedCore", "syntheticProfile", "profileBase"]) {
    for (const [value, code] of [
      [null, /PACKAGE_BYTES_UNAVAILABLE/],
      [Buffer.alloc(1048577), /PACKAGE_BYTES_UNAVAILABLE/],
      [Buffer.from("tampered"), /PACKAGE_MEMBER_DIGEST_MISMATCH/],
    ]) {
      const bytes = packageBytes();
      bytes[field] = value;
      assert.throws(() => configurePackageAdmission(Ajv, bytes, MANIFEST_PIN, sealed), code);
    }
  }
  assert.deepEqual(calls, []);
});

test("exact resources share one registry and the inlet owns immutable snapshots", () => {
  const bytes = packageBytes();
  const trusted = context();
  const input = structuredClone(trusted.prior);
  const calls = [];
  const admission = configurePackageAdmission(compiler(calls), bytes, MANIFEST_PIN, trusted);
  const manifest = JSON.parse(bytes.manifest);
  assert.deepEqual(calls, [
    "registry",
    "version",
    "metamodel_version",
    manifest.core.resource,
    manifest.profile.resource,
    "compile-core",
    "compile-profile",
  ]);
  for (const raw of Object.values(bytes)) raw.fill(0);
  trusted.prior.bundle.entity_revisions[0].label = "Changed external context";
  trusted.originals.clear();
  assert.deepEqual(admission(input, fragment), {
    status: "ACCEPT_EXCERPT",
    excerpt: "Система exposes API.",
    profileId: manifest.profile.release,
    profileSha256: PROFILE_PIN,
    typedSchemaSha256: CORE_PIN,
  });
  assert.deepEqual(input, context().prior);
  assert.throws(
    () =>
      configurePackageAdmission(
        compiler([], { missing: manifest.profile.resource }),
        packageBytes(),
        MANIFEST_PIN,
        context(),
      ),
    /PACKAGE_SCHEMA_COMPILE_FAILED/,
  );
});

test("package inlet preserves distinct structural, graph, history and original outcomes", () => {
  const trusted = context();
  const candidate = trusted.prior;
  const admission = inlet(trusted);
  const controls = [
    [
      "TYPE_UNDECLARED",
      (c) => {
        c.bundle.entity_revisions[0].type_id = key("unknown");
      },
    ],
    [
      "PROPERTY_ENTITY_MISSING",
      (c) => {
        c.property_values[0].entity_revision_id = key("missing");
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
        c.property_values[0].entity_revision_id = key("api-r1");
      },
    ],
    [
      "PROPERTY_SCALAR_KIND",
      (c) => {
        c.property_values[0].integer_value = true;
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
        c.bundle.claim_revisions[0].subject_revision_id = key("api-r1");
      },
    ],
    [
      "RELATION_RANGE",
      (c) => {
        c.bundle.claim_revisions[0].object_revision_id = key("app-r2");
      },
    ],
    [
      "CORE_GRAPH_REJECT",
      (c) => {
        c.bundle.claim_revisions[0].object_revision_id = key("missing");
      },
    ],
    [
      "PROPERTY_VALUE_DUPLICATE",
      (c) => {
        c.property_values.push(c.property_values[0]);
      },
    ],
    [
      "CORE_HISTORY_REJECT",
      (c) => {
        c.bundle.entity_revisions[0].label = "Changed history";
      },
    ],
    [
      "TYPED_HISTORY_REJECT",
      (c) => {
        c.property_values[0].integer_value = 4;
      },
    ],
  ];
  for (const [status, mutate] of controls) {
    const input = structuredClone(candidate);
    mutate(input);
    const before = structuredClone(input);
    assert.deepEqual(admission(input, fragment), { status, excerpt: null }, status);
    assert.deepEqual(input, before);
  }
  assert.deepEqual(admission(candidate, key("unknown")), {
    status: "FRAGMENT_UNAVAILABLE",
    excerpt: null,
  });
  const unsupported = new Proxy(
    { core_version: "wrong" },
    {
      get(target, field) {
        assert.equal(field, "core_version");
        return target[field];
      },
    },
  );
  assert.deepEqual(admission({ ...candidate, bundle: unsupported }, fragment), {
    status: "EMBEDDED_CORE_VERSION_UNSUPPORTED",
    excerpt: null,
  });
  for (const [options, status] of [
    [{ profileReject: true }, "PROFILE_STRUCTURE_REJECT"],
    [{ coreReject: true }, "TYPED_STRUCTURE_REJECT"],
  ]) {
    assert.deepEqual(inlet(trusted, options)(candidate, fragment), { status, excerpt: null });
  }
  for (const [raw, status] of [
    [null, "HISTORY_VALID_NO_EXCERPT"],
    [Buffer.from("wrong"), "CORE_ORIGINAL_REJECT"],
  ]) {
    const altered = context();
    if (raw) altered.originals.set(key("source-a-r1"), raw);
    else altered.originals.delete(key("source-a-r1"));
    assert.deepEqual(inlet(altered)(candidate, fragment), { status, excerpt: null });
  }
});

test("legacy profile pin refusals and exact duplicate/conflict controls remain separate", () => {
  const trusted = context();
  const authority = JSON.parse(typed("authority"));
  const candidate = trusted.prior;
  for (const [raw, pin, status] of [
    [null, null, "PROFILE_PIN_MISSING"],
    [null, PROFILE_PIN, "PROFILE_UNAVAILABLE"],
    [Buffer.from("wrong"), PROFILE_PIN, "PROFILE_DIGEST_MISMATCH"],
    [Buffer.from("{"), hash(Buffer.from("{")), "PROFILE_STRUCTURE_REJECT"],
    [typed("profile-duplicate"), authority.profile.duplicate, "PROFILE_DUPLICATE"],
    [typed("profile-conflict"), authority.profile.conflict, "PROFILE_CONFLICT"],
  ]) {
    const admission = configureSyntheticAdmission(compiler([]), {
      ...trusted,
      profileBytes: raw,
      profilePin: pin,
    });
    assert.deepEqual(admission(candidate, fragment), { status, excerpt: null });
  }
  const legacy = configureSyntheticAdmission(compiler([]), {
    ...trusted,
    profileBytes: typed("profile-base"),
    profilePin: PROFILE_PIN,
  });
  assert.equal(
    legacy(candidate, fragment).typedSchemaSha256,
    "151b2a83c33c20155b62b22bf190c00b638503037580064ddd3ce9a96112f1ec",
  );
});

for (const version of ["historical", "d02"]) {
  test("architecture exact package and layered inlet: " + version, () => {
    checkArchitectureIdentities(version);
    assert.equal(runArchitectureVectors(compiler([]), false, version), 17);
  });
  test("type membership does not require or generate a relation: " + version, () => {
    checkTypeMembershipBoundary(compiler([]), version);
  });
}

test("D04 D02 graph gate rejects before history or original resolution", () => {
  assert.equal(runD04GraphWitnesses(compiler([])), 7);
});

test("D06/D07 explicit directional preview reuses pinned package admission without writes", () => {
  assert.equal(runDirectionalPreviewWitnesses(compiler([])), 20);
});

for (const variant of ["retained", "explicit"]) {
  test("fixed typed receipt distinguishes exact sources: " + variant, () => {
    let invoked = 0;
    const receipts = runTypedReceiptVectors(
      compiler([]),
      (...args) => {
        invoked++;
        return configurePackageAdmission(...args);
      },
      variant,
    );
    assert.equal(invoked, 5);
    assert.equal(receipts[0].result.excerpt, receipts[1].result.excerpt);
    assert.notEqual(receipts[0].request.source_id, receipts[1].request.source_id);
    assert.equal(receipts[2].result.excerpt, null);
    assert.equal(receipts[3].result.excerpt, null);
    assert.equal(receipts[5].inlet, "NOT_EXECUTED");
    assert.equal(receipts[6].inlet, "NOT_EXECUTED");
  });
}

test("explicit and retained package substitutions refuse before compiler or trust", () => {
  checkPackageSubstitutions(configurePackageAdmission);
});

test("actual reached-layer trace, cutoffs and per-call isolation", () => {
  for (const variant of ["retained", "explicit"])
    assert.equal(checkLayerCutoffs(compiler([]), configurePackageAdmission, variant), 7);
  checkCompilerCutoff(
    compiler([], { profileReject: true }),
    configurePackageAdmission,
    "PROFILE_STRUCTURE_REJECT",
  );
  checkCompilerCutoff(
    compiler([], { coreReject: true }),
    configurePackageAdmission,
    "TYPED_STRUCTURE_REJECT",
  );
});
