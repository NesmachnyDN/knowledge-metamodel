/** Fixed public research witness: no product loader, authority or signature claim. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const digest = (value) => hash(Buffer.from(JSON.stringify(value)));
const read = (path) => readFileSync(new URL("../" + path, import.meta.url));
const authorityPin = "6a738c4cc58fac22309b7e81b94b92b2d4ab41b69b702ed9ab4966f6c2ef6b82";
const packageRoot = "model/p1-resource-identity/";
const paths = {
  manifest: packageRoot + "manifest.json",
  typed_core: packageRoot + "typed-core.json",
  profile_schema: packageRoot + "synthetic-profile.json",
  profile: packageRoot + "profile-base.json",
  handler: "tools/p1-typed-core-admission.mjs",
  integrity: "tools/p1-core-integrity.mjs",
  core_fixture: "tests/fixtures/p1-core/candidate-positive.json",
  originals_fixture: "tests/fixtures/p1-core/originals.json",
  typed_authority: "tests/fixtures/p1-typed-core/authority.json",
};
const key = (name) => "urn:kmm:example:p1:" + name;

export function loadReceiptInputs() {
  const oracleBytes = read("tests/fixtures/p1-typed-receipt/authority.json");
  assert.equal(hash(oracleBytes), authorityPin, "independent fixture authority changed");
  const oracle = JSON.parse(oracleBytes);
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
  if (execute) {
    const originals = new Map(
      records.map(({ source_revision_id, utf8 }) => [source_revision_id, Buffer.from(utf8)]),
    );
    const before = digest([...originals]);
    const inlet = configure(Ajv, packageBytes, oracle.pins.manifest, {
      prior: history.candidate,
      originals,
    });
    result = inlet(candidate, request.fragment_id);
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
  };
  assert.equal(result.status, row.expected_status);
  assert.equal(receipt.result_sha256, row.expected_result_sha256);
  assert.equal(digest(receipt), row.expected_receipt_sha256);
  if (result.status !== "ACCEPT_EXCERPT") assert.equal(result.excerpt, null);
  return receipt;
}

/** All digests and expected statuses were frozen before implementing this harness. */
export function runTypedReceiptVectors(Ajv, configure) {
  const { oracle, bytes } = loadReceiptInputs();
  const candidate = {
    candidate_id: "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.1",
    candidate_version: "0.1.0-typed-candidate.1",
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
  const data = {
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
  const receipts = oracle.cases.map((row) => runCase(Ajv, configure, data, row));
  assert.equal(receipts.length, 7);
  assert.equal(receipts[0].result_sha256, receipts[1].result_sha256);
  assert.equal(new Set(receipts.map(digest)).size, receipts.length);
  return receipts;
}
