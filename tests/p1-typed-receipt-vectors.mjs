/** Fixed public research witness: no product loader, authority or signature claim. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const digest = (value) => hash(Buffer.from(JSON.stringify(value)));
const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const authorityPin = "6a738c4cc58fac22309b7e81b94b92b2d4ab41b69b702ed9ab4966f6c2ef6b82";
const priorAuthorityPin = "a1daf9d6cfeb781efd8ad88d6a92470d2ffe5e7d7abfdf0b5b88b06344346335";
const traceAuthorityPin = "619376fe3f5acafe0c3a1173a0f30e44fa398483fa731f63ed2da59ead0d9ba5";
const currentAuthorityPin = "f8ec7c13319caa41274bcdb23fc000f904d82fd9304a937774960c0bb56e6b75";
const packageRoots = {
  retained: "model/p1-resource-identity/",
  explicit: "model/p1-explicit-identities/",
};
const sharedPaths = {
  profile: packageRoots.retained + "profile-base.json",
  handler: "tools/p1-typed-core-admission.mjs",
  integrity: "tools/p1-core-integrity.mjs",
  core_fixture: "tests/fixtures/p1-core/candidate-positive.json",
  originals_fixture: "tests/fixtures/p1-core/originals.json",
  typed_authority: "tests/fixtures/p1-typed-core/authority.json",
};
const key = (name) => "urn:kmm:example:p1:" + name;

export function loadReceiptInputs(variant) {
  assert(Object.hasOwn(packageRoots, variant), "Explicit fixed receipt variant required");
  const oracleBytes = read("tests/fixtures/p1-typed-receipt/authority.json");
  assert.equal(hash(oracleBytes), authorityPin, "historical fixture authority changed");
  const revisionBytes = read("tests/fixtures/p1-typed-receipt/authority-v2.json");
  assert.equal(hash(revisionBytes), priorAuthorityPin, "prior fixture authority changed");
  const traceBytes = read("tests/fixtures/p1-typed-receipt/authority-v3.json");
  assert.equal(hash(traceBytes), traceAuthorityPin, "trace fixture authority changed");
  const currentBytes = read("tests/fixtures/p1-typed-receipt/authority-v4.json");
  assert.equal(hash(currentBytes), currentAuthorityPin, "current fixture authority changed");
  const original = JSON.parse(oracleBytes);
  const revision = JSON.parse(revisionBytes);
  const trace = JSON.parse(traceBytes);
  const current = JSON.parse(currentBytes);
  assert.equal(revision.authority_version, 2);
  assert.equal(revision.historical_authority_sha256, authorityPin);
  assert.equal(trace.authority_version, 3);
  assert.equal(trace.prior_authority_sha256, priorAuthorityPin);
  assert.equal(current.authority_version, 4);
  assert.equal(current.prior_authority_sha256, traceAuthorityPin);
  const selected = revision.variants[variant];
  const traced = trace.variants[variant];
  const updated = current.variants[variant];
  assert.equal(selected.outcomes.length, original.cases.length);
  assert.equal(traced.length, original.cases.length);
  assert.equal(updated.length, original.cases.length);
  const oracle = {
    ...original,
    contract: trace.receipt_contract,
    pins: { ...original.pins, ...selected.package_pins, handler: current.handler_sha256 },
    layer_paths: trace.layer_paths,
    cutoffs: trace.cutoffs,
    candidate_sha256: selected.candidate_sha256,
    history: selected.history,
    cases: original.cases.map((row, i) => {
      const expected = selected.outcomes[i];
      assert.equal(row.request.request_id, expected.request_id);
      assert.equal(row.request.request_id, traced[i].request_id);
      assert.equal(row.request.request_id, updated[i].request_id);
      return {
        ...row,
        expected_result_sha256: expected.expected_result_sha256,
        expected_receipt_sha256: updated[i].expected_receipt_sha256,
      };
    }),
  };
  const root = packageRoots[variant];
  const paths = {
    manifest: root + "manifest.json",
    typed_core: root + "typed-core.json",
    profile_schema: root + "synthetic-profile.json",
    ...sharedPaths,
  };
  const bytes = Object.fromEntries(Object.entries(paths).map(([name, path]) => [name, read(path)]));
  for (const [name, raw] of Object.entries(bytes)) assert.equal(hash(raw), oracle.pins[name], name);
  return { oracle, bytes };
}

function contexts(records) {
  const without = (name) => records.filter((row) => row.source_revision_id !== key(name));
  const other = records.find((row) => row.source_revision_id === key("source-a-r2")).utf8;
  return {
    full: records,
    "without-a": without("source-a-r1"),
    "without-b": without("source-b-r1"),
    "wrong-a": records.map((row) =>
      row.source_revision_id === key("source-a-r1") ? { ...row, utf8: other } : row,
    ),
  };
}

function matchesSelection(candidate, request) {
  const fragment = candidate.bundle.evidence_fragments.find(
    (row) => row.fragment_id === request.fragment_id,
  );
  const source = candidate.bundle.source_revisions.find(
    (row) => row.revision_id === request.source_revision_id,
  );
  return (
    !!fragment &&
    !!source &&
    source.source_id === request.source_id &&
    fragment.source_revision_id === request.source_revision_id &&
    digest(fragment.locator) === digest(request.locator)
  );
}

function runCase(Ajv, configure, data, row) {
  const { oracle, packageBytes, candidate, history, originalContexts } = data;
  const { request, actual_context: actual, trusted_context: trusted } = row;
  const records = originalContexts[actual];
  const originalsPin = digest({ id: actual, records });
  const expectedPin = oracle.contexts[trusted];
  const contextMatch = originalsPin === expectedPin;
  const selectorMatch = contextMatch && matchesSelection(candidate, request);
  const execute = contextMatch && selectorMatch;
  let result;
  let layers = [];
  if (execute) {
    const originals = new Map(
      records.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
    );
    const before = digest([...originals]);
    const inlet = configure(
      Ajv,
      packageBytes,
      oracle.pins.manifest,
      {
        prior: history.candidate,
        originals,
      },
      true,
    );
    ({ result, layers } = inlet(candidate, request.fragment_id));
    assert.equal(digest([...originals]), before, "original context mutated");
  } else {
    result = {
      status: contextMatch ? "SELECTION_MISMATCH" : "CONTEXT_PIN_MISMATCH",
      excerpt: null,
    };
  }
  assert.equal(digest(candidate), oracle.candidate_sha256, "candidate mutated");
  assert.equal(digest(history), oracle.history.sha256, "trusted history mutated");
  assert.equal(digest({ id: actual, records }), originalsPin, "records mutated");
  const pins = oracle.pins;
  const receipt = {
    contract: oracle.contract,
    package: {
      manifest: pins.manifest,
      typed_core: pins.typed_core,
      profile_schema: pins.profile_schema,
      profile: pins.profile,
    },
    handler: { typed: pins.handler, integrity: pins.integrity },
    candidate_sha256: digest(candidate),
    history: { id: history.id, sha256: digest(history) },
    originals: {
      id: actual,
      sha256: originalsPin,
      trusted_id: trusted,
      trusted_sha256: expectedPin,
    },
    request,
    request_sha256: digest(request),
    context_check: contextMatch ? "MATCH" : "MISMATCH",
    selector_check: !contextMatch ? "NOT_CHECKED" : selectorMatch ? "MATCH" : "MISMATCH",
    inlet: execute ? "EXECUTED" : "NOT_EXECUTED",
    result,
    result_sha256: digest(result),
    layers,
  };
  assert.equal(result.status, row.expected_status);
  assert.deepEqual(layers, oracle.layer_paths[row.expected_status]);
  assert.equal(receipt.result_sha256, row.expected_result_sha256);
  assert.equal(digest(receipt), row.expected_receipt_sha256);
  if (result.status !== "ACCEPT_EXCERPT") assert.equal(result.excerpt, null);
  return receipt;
}

function prepareReceiptData(variant) {
  const { oracle, bytes } = loadReceiptInputs(variant);
  const { core } = JSON.parse(bytes.manifest);
  const candidate = {
    candidate_id: core.release,
    candidate_version: core.version,
    bundle: JSON.parse(bytes.core_fixture),
    property_values: JSON.parse(bytes.typed_authority).typed_history,
  };
  const history = {
    id: oracle.history.id,
    manifest_sha256: oracle.pins.manifest,
    candidate: structuredClone(candidate),
  };
  assert.equal(digest(candidate), oracle.candidate_sha256);
  assert.equal(digest(history), oracle.history.sha256);
  const originalContexts = contexts(JSON.parse(bytes.originals_fixture));
  for (const [id, records] of Object.entries(originalContexts))
    assert.equal(digest({ id, records }), oracle.contexts[id]);
  return {
    oracle,
    packageBytes: {
      manifest: bytes.manifest,
      typedCore: bytes.typed_core,
      syntheticProfile: bytes.profile_schema,
      profileBase: bytes.profile,
    },
    candidate,
    history,
    originalContexts,
  };
}

/** Digests and expected statuses were frozen before modifying the shared handler. */
export function runTypedReceiptVectors(Ajv, configure, variant) {
  const data = prepareReceiptData(variant);
  const receipts = data.oracle.cases.map((row) => runCase(Ajv, configure, data, row));
  assert.equal(receipts.length, 7);
  assert.equal(receipts[0].result_sha256, receipts[1].result_sha256);
  assert.equal(new Set(receipts.map(digest)).size, receipts.length);
  return receipts;
}

/** Test the new exact package against the old package, before trust or compilation. */
export function checkPackageSubstitutions(configure) {
  const versions = ["retained", "explicit"].map(prepareReceiptData);
  const unavailable = new Proxy(
    {},
    { get: () => assert.fail("Unverified package reached context") },
  );
  class NeverCompiler {
    constructor() {
      assert.fail("Unverified package reached compiler");
    }
  }
  for (const [own, other] of [versions, [...versions].reverse()]) {
    const bytes = own.packageBytes;
    const pin = own.oracle.pins.manifest;
    const refuse = (input, trustedPin, code) =>
      assert.throws(() => configure(NeverCompiler, input, trustedPin, unavailable), code);
    refuse(bytes, other.oracle.pins.manifest, /PACKAGE_MANIFEST_DIGEST_MISMATCH/);
    const repinned = Buffer.concat([bytes.manifest, Buffer.from("\n")]);
    refuse({ ...bytes, manifest: repinned }, hash(repinned), /PACKAGE_MANIFEST_UNSUPPORTED/);
    for (const field of ["typedCore", "syntheticProfile"])
      refuse(
        { ...bytes, [field]: other.packageBytes[field] },
        pin,
        /PACKAGE_MEMBER_DIGEST_MISMATCH/,
      );
    const foreignProfile = read("profiles/architecture/profile-base.json");
    refuse({ ...bytes, profileBase: foreignProfile }, pin, /PACKAGE_MEMBER_DIGEST_MISMATCH/);
  }
}

function trustedContext(data) {
  return {
    prior: data.history.candidate,
    originals: new Map(
      data.originalContexts.full.map(({ source_revision_id, utf8 }) => [
        source_revision_id,
        Buffer.from(utf8),
      ]),
    ),
  };
}

function checkCutoff(inlet, normal, oracle, candidate, fragment, status) {
  const before = digest(candidate);
  const observed = inlet(candidate, fragment);
  assert.deepEqual(observed, {
    result: { status, excerpt: null },
    layers: oracle.cutoffs[status],
  });
  assert.deepEqual(normal(candidate, fragment), observed.result);
  assert.equal(digest(candidate), before);
  return observed;
}

/** Fixed earlier negative controls, actual invoked-stage outcomes (not inferred from status). */
export function checkLayerCutoffs(Ajv, configure, variant) {
  const data = prepareReceiptData(variant);
  const { oracle, packageBytes, candidate } = data;
  const trusted = trustedContext(data);
  const normal = configure(Ajv, packageBytes, oracle.pins.manifest, trusted);
  const inlet = configure(Ajv, packageBytes, oracle.pins.manifest, trusted, true);
  const priorBefore = digest(trusted.prior);
  const originalsBefore = digest([...trusted.originals]);
  const controls = [
    [
      "EMBEDDED_CORE_VERSION_UNSUPPORTED",
      (c) => {
        c.bundle.core_version = "wrong";
      },
    ],
    [
      "CORE_GRAPH_REJECT",
      (c) => {
        c.bundle.claim_revisions[0].object_revision_id = key("missing");
      },
    ],
    [
      "TYPE_UNDECLARED",
      (c) => {
        c.bundle.entity_revisions[0].type_id = key("unlisted");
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
        c.bundle.entity_revisions[0].label = "Changed historical bytes";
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
    checkCutoff(inlet, normal, oracle, input, key("ev-1"), status);
  }
  checkCutoff(inlet, normal, oracle, candidate, key("unknown"), "FRAGMENT_UNAVAILABLE");
  const first = inlet(candidate, key("ev-1"));
  assert.deepEqual(first.layers, oracle.layer_paths.ACCEPT_EXCERPT);
  assert.deepEqual(first.result, normal(candidate, key("ev-1")));
  first.layers.length = 0;
  assert.deepEqual(inlet(candidate, key("ev-1")).layers, oracle.layer_paths.ACCEPT_EXCERPT);
  assert.equal(digest(candidate), oracle.candidate_sha256);
  assert.equal(digest(trusted.prior), priorBefore);
  assert.equal(digest([...trusted.originals]), originalsBefore);
  return controls.length + 1;
}

/** Compiler-double controls only: unsupported schema/profile compiler results. */
export function checkCompilerCutoff(Ajv, configure, status) {
  const data = prepareReceiptData("retained");
  const { oracle, packageBytes, candidate } = data;
  const trusted = trustedContext(data);
  const normal = configure(Ajv, packageBytes, oracle.pins.manifest, trusted);
  const inlet = configure(Ajv, packageBytes, oracle.pins.manifest, trusted, true);
  checkCutoff(inlet, normal, oracle, candidate, key("ev-1"), status);
}

/** Real compiler only: a fixture double cannot establish version structure. */
export function checkCandidateReleaseBoundaries(Ajv, configure) {
  const versions = ["retained", "explicit"].map(prepareReceiptData);
  for (const [own, other] of [versions, [...versions].reverse()]) {
    const trusted = trustedContext(own);
    const normal = configure(Ajv, own.packageBytes, own.oracle.pins.manifest, trusted);
    const inlet = configure(Ajv, own.packageBytes, own.oracle.pins.manifest, trusted, true);
    checkCutoff(inlet, normal, own.oracle, other.candidate, key("ev-1"), "TYPED_STRUCTURE_REJECT");
  }
}
