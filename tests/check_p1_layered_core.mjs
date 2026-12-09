/** Assemble optional synthetic vectors, then run one detached read-only consumer. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { fixture, mutate } from "./p1-core-vectors.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(here, "..");
const hash = (raw) => createHash("sha256").update(raw).digest("hex");
const handlerPin = "c2a99bea4f0fe4052211730aa4f1c81e3613f2a7a683bd17f74a658784fbb144";
const corePin = "3d41e94334f6263bb82bcf31cc3f73a0f94d0549f5002b99c5fb47bd2920b28e";
const expectedPin = "10071ecba310412e9cf3c3e5278b0f551d97d191679c9a7fcc4bdadfd5f94a5a";
const layers = ["structure", "preprojection-integrity", "known-history", "original-resolution"];
const baseline = fixture("candidate-positive");
const initialOriginals = fixture("originals");
// Preserve canonical sealed-object encoding without changing the prior fixtures.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, canonical(value[key])]),
  );
}
const encode = (value) => Buffer.from(JSON.stringify(canonical(value)));

function installCarrier(workspace) {
  const carrier = join(workspace, "carrier");
  mkdirSync(carrier);
  const schema = readFileSync(join(root, "model", "p1-core", "core.schema.json"));
  assert.equal(hash(schema), corePin);
  const manifest = encode({
    status: "non-normative-synthetic-only",
    profile: "p16-layered-witness",
    core_release: "urn:kmm:research:artifact:core:0.1.0-candidate.1",
    member: {
      path: "core.schema.json",
      sha256: corePin,
      root: "Core",
      dialect: "https://json-schema.org/draft/2019-09/schema",
    },
    required_layers: layers,
    runtime_imports: [],
    local_handler: { name: "existing-core-integrity-research-handler", sha256: handlerPin },
    compatibility: "unknown-not-claimed",
  });
  assert.equal(hash(manifest), "6fe4f3aabcbee66e6c86607c4ca25618850ca649eaa84505350bc0c1f46044ae");
  writeFileSync(join(carrier, "manifest.json"), manifest);
  writeFileSync(join(carrier, "core.schema.json"), schema);
}

function deliveredBytes(bytes, changed) {
  return changed ? Buffer.concat([bytes, Buffer.from("\n")]) : bytes;
}

function installAuthority(workspace) {
  const trust = join(workspace, "authority");
  mkdirSync(trust);
  const known = readFileSync(join(here, "fixtures/p1-layered-core/authority-pins.json"));
  // This frozen table is installed independently of all caller/context variations.
  writeFileSync(join(trust, "pins.json"), known);
}

function caseWriter(workspace, knownHandler, priorBytes) {
  return (name, payload, fragment = 0, options = {}) => {
    const home = join(workspace, "cases", name);
    const context = join(home, "context");
    mkdirSync(context, { recursive: true });
    const outsideCarrier = join(home, "installed");
    mkdirSync(outsideCarrier);
    if (!options.noHandler) {
      // The sole installed filename stays fixed. Only this fixture builder can provision it.
      const source = options.changedHandler
        ? Buffer.concat([knownHandler, Buffer.from("\n")])
        : knownHandler;
      writeFileSync(join(outsideCarrier, "p1-core-integrity.mjs"), source);
    }
    const history = deliveredBytes(options.prior ?? priorBytes, options.changeHistory);
    const originals = deliveredBytes(
      encode(options.originals ?? initialOriginals),
      options.changeOriginals,
    );
    if (!options.noHistory) writeFileSync(join(context, "history.json"), history);
    if (!options.noOriginals) writeFileSync(join(context, "originals.json"), originals);
    const request = { payload, fragment };
    if (options.callerAuthority) {
      // Benign input controls: the runner must ignore these caller-supplied values.
      const claimsMatchDeliveredBytes = options.changeHistory || options.changeOriginals;
      request.authority = claimsMatchDeliveredBytes
        ? {
            manifest_sha256: "6fe4f3aabcbee66e6c86607c4ca25618850ca649eaa84505350bc0c1f46044ae",
            handler_sha256: handlerPin,
            history_sha256: hash(history),
            originals_sha256: hash(originals),
          }
        : {
            manifest_sha256: "0".repeat(64),
            handler_sha256: "0".repeat(64),
            history_sha256: "0".repeat(64),
            originals_sha256: "0".repeat(64),
          };
    }
    writeFileSync(join(home, "request.json"), encode(request));
  };
}

function redactPriorFragment() {
  const firstObservation = structuredClone(baseline);
  const removed = firstObservation.evidence_fragments.shift().fragment_id;
  firstObservation.claim_revisions = firstObservation.claim_revisions.filter((row) =>
    row.evidence.every((link) => link.fragment_id !== removed),
  );
  return encode(firstObservation);
}

function stageVectors(stage) {
  stage("positive", baseline);
  for (const { id, patch } of fixture("negative-cases")) {
    const candidate = mutate(baseline, patch);
    const originals = structuredClone(initialOriginals);
    const ref = baseline.evidence_fragments[0].source_revision_id;
    if (id === "I02")
      originals.find((row) => row.source_revision_id === ref).utf8 = originals[1].utf8;
    const context =
      id === "I04" ? originals.filter((row) => row.source_revision_id !== ref) : originals;
    stage(id, candidate, id === "I09" ? -1 : 0, { originals: context });
    if (id === "I03")
      stage("I03-first-observation", candidate, 0, { prior: redactPriorFragment() });
  }
  for (const { id, patch } of fixture("positive-counterparts"))
    stage(id, mutate(baseline, patch), ["P-I08", "P-I09"].includes(id) ? -1 : 0);
  const guards = {
    "handler-unavailable": { noHandler: true },
    "handler-mismatch": { changedHandler: true },
    "handler-authority-mismatch": {},
    "history-unavailable": { noHistory: true },
    "history-mismatch": {},
    "original-context-unavailable": { noOriginals: true },
    "original-context-mismatch": {},
    "caller-authority-ignored": { callerAuthority: true },
    "caller-history-pin-ignored": { callerAuthority: true, changeHistory: true },
    "caller-original-pin-ignored": { callerAuthority: true, changeOriginals: true },
  };
  for (const [id, options] of Object.entries(guards)) stage(id, baseline, 0, options);
}

function audit(dir, freeze = false) {
  const ledger = {};
  for (const row of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, row.name);
    if (row.isDirectory()) Object.assign(ledger, audit(path, freeze));
    else {
      assert(row.isFile());
      ledger[path] = hash(readFileSync(path));
      if (freeze) chmodSync(path, 0o444);
    }
  }
  return ledger;
}

function expectedTraces() {
  const inherited = JSON.parse(readFileSync(join(here, "fixtures/p1-layered-core/expected.json")));
  assert.equal(hash(encode(inherited)), expectedPin);
  const controls = readFileSync(join(here, "fixtures/p1-layered-core/authority-regressions.json"));
  assert.equal(hash(controls), "7bddffea8f27bdbf143f1896c54dc6c8733e196b3165451cda2ca0efd1997f8c");
  return { ...inherited, ...JSON.parse(controls) };
}

// Synthetic operator entry. Every output lives in a fresh private workspace; the
// operator-supplied dependency directory is the existing prepared P0 lock, not
// a manifest/request field. No caller path selects a carrier, context or handler.
function assembleAndAdmit(nodeLock, stage, beforeRead = () => {}) {
  const workspace = mkdtempSync(join(tmpdir(), "kmm-layered-core-"));
  try {
    const knownHandler = readFileSync(join(root, "tools/p1-core-integrity.mjs"));
    assert.equal(hash(knownHandler), handlerPin);
    const priorBytes = readFileSync(join(here, "fixtures/p1-core/candidate-positive.json"));
    installAuthority(workspace);
    installCarrier(workspace);
    stage(caseWriter(workspace, knownHandler, priorBytes));
    const carrier = join(workspace, "carrier");
    const names = readdirSync(carrier).sort();
    assert.deepEqual(names, ["core.schema.json", "manifest.json"]);
    const artifacts = names.map((name) => readFileSync(join(carrier, name)));
    const consumer = join(workspace, "consumer.cjs");
    writeFileSync(consumer, readFileSync(join(here, "p1-layered-detached.cjs")));
    beforeRead(workspace);
    const before = audit(workspace, true);
    const env = { ...process.env };
    delete env.NODE_PATH;
    delete env.NODE_OPTIONS;
    try {
      const results = JSON.parse(
        execFileSync(process.execPath, [consumer, resolve(nodeLock)], {
          cwd: workspace,
          env,
          stdio: "pipe",
        }),
      );
      return { artifacts, results };
    } finally {
      assert.deepEqual(audit(workspace), before);
    }
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
}

function main(nodeLock) {
  const { results } = assembleAndAdmit(nodeLock, stageVectors);
  assert.deepEqual(results, expectedTraces());
  console.log("38/38 inherited traces and 3/3 authority controls; input SHA inventory unchanged");
  console.log("Caller history pin", results["caller-history-pin-ignored"]);
  console.log("Caller original pin", results["caller-original-pin-ignored"]);
  console.log("I03", results.I03, "first observation", results["I03-first-observation"]);
  console.log("I04", results.I04);
}

function fixtureControl(file, expected) {
  const raw = readFileSync(join(here, "fixtures/p1-local-dev-candidate", file));
  assert.equal(hash(raw), expected);
  return JSON.parse(raw);
}

function localDev(nodeLock) {
  const { inherit, package: failures } = fixtureControl(
    "expected.json",
    "623cc726d70dd97d25157d24e0b7a0b1e3a9af2cccfecb339e053f4a0eac914b",
  );
  const baselineTraces = expectedTraces();
  const want = Object.fromEntries(inherit.map((key) => [key, baselineTraces[key]]));
  const welcome = (stage) =>
    stageVectors((key, ...args) => {
      if (inherit.includes(key)) stage(key, ...args);
    });
  const first = assembleAndAdmit(nodeLock, welcome);
  assert.deepEqual(first.results, want);
  assert.deepEqual(assembleAndAdmit(nodeLock, welcome), first);
  console.log(
    "Local dev candidate: two byte-identical builds with",
    inherit.length,
    "offline traces each",
  );
  console.log("Core and layered envelope SHA-256:", first.artifacts.map(hash));
  const replay = fixtureControl(
    "identical-source.json",
    "b563876407c3d4cb1d64511a561045d27ecb39b2cd5c521b2ab7664469e1423f",
  );
  const sources = replay.positions.map((index) =>
    baseline.source_revisions.find(
      (row) => row.revision_id === baseline.evidence_fragments[index].source_revision_id,
    ),
  );
  assert.equal(
    sources[0].source_id !== sources[1].source_id &&
      sources[0].revision_id !== sources[1].revision_id,
    replay.differentLogicalAndRevisionIds,
  );
  assert.equal(sources[0].sha256 === sources[1].sha256, replay.sameOriginalDigest);
  const secondSource = (stage) => stage("positive", baseline, replay.positions[1]);
  assert.deepEqual(assembleAndAdmit(nodeLock, secondSource).results.positive, [
    replay.status,
    replay.calls,
    "VALID",
    replay.excerpt,
    null,
  ]);

  const asymmetric = (stage) => {
    const contexts = [
      ["second-original-only", sources[0]],
      ["second-original-missing", sources[1]],
    ];
    for (const [id, absent] of contexts) {
      const originals = initialOriginals.filter(
        ({ source_revision_id }) => source_revision_id !== absent.revision_id,
      );
      stage(id, baseline, replay.positions[1], { originals });
    }
  };
  const provisionIdentityAuthority = (workspace) => {
    const raw = readFileSync(join(here, "fixtures/p1-local-dev-candidate/identity-authority.json"));
    writeFileSync(join(workspace, "authority", "identity-pins.json"), raw);
  };
  const asymmetricResults = assembleAndAdmit(
    nodeLock,
    asymmetric,
    provisionIdentityAuthority,
  ).results;
  assert.deepEqual(asymmetricResults, replay.asymmetric);
  for (const [beforeRead, code] of [
    [undefined, "IDENTITY_AUTHORITY_UNAVAILABLE"],
    [
      (workspace) => {
        provisionIdentityAuthority(workspace);
        refuseFixture(join(workspace, "authority", "identity-pins.json"), false);
      },
      "IDENTITY_AUTHORITY_DIGEST_MISMATCH",
    ],
  ]) {
    assertDetachedFailure(() => assembleAndAdmit(nodeLock, asymmetric, beforeRead), code);
  }
  console.log("Pinned second-locator asymmetry", asymmetricResults);

  const positive = (stage) => stage("positive", baseline);
  for (const [mode, code] of Object.entries(failures)) {
    const member = mode.startsWith("manifest") ? "manifest.json" : "core.schema.json";
    const { results } = assembleAndAdmit(nodeLock, positive, (workspace) => {
      refuseFixture(join(workspace, "carrier", member), mode.endsWith("missing"));
    });
    assert.deepEqual(results.positive, [code, [0, 0, 0, 0], null, null, null]);
  }
  for (const diagnostic of ["AUTHORITY_FIXTURE_UNAVAILABLE", "AUTHORITY_FIXTURE_DIGEST_MISMATCH"]) {
    assertDetachedFailure(
      () =>
        assembleAndAdmit(nodeLock, positive, (workspace) => {
          refuseFixture(
            join(workspace, "authority", "pins.json"),
            diagnostic.endsWith("UNAVAILABLE"),
          );
        }),
      diagnostic,
    );
  }
  console.log(
    "Separate identical-byte source admitted; four carrier controls and two authority controls passed",
  );
  console.log("I04 remains valid history with no excerpt; input SHA inventories unchanged");
}

function assertDetachedFailure(action, diagnostic) {
  assert.throws(
    action,
    (error) =>
      error.status === 1 &&
      error.stdout.length === 0 &&
      error.stderr.toString().includes(diagnostic),
  );
}

function refuseFixture(path, absent) {
  if (absent) rmSync(path);
  else writeFileSync(path, deliveredBytes(readFileSync(path), true));
}

function admitSample(nodeLock) {
  const { artifacts, results } = assembleAndAdmit(nodeLock, (stage) => stage("positive", baseline));
  const [status, layersReached, history, excerpt] = results.positive;
  assert.equal(status, "ACCEPT_EXCERPT");
  console.log(
    JSON.stringify({
      scope: "non-normative-synthetic-only",
      core_sha256: hash(artifacts[0]),
      layered_envelope_sha256: hash(artifacts[1]),
      status,
      layers_reached: layersReached,
      history,
      excerpt,
    }),
  );
}

const [, , nodeLock, mode] = process.argv;
if (!nodeLock || process.argv.length > 4)
  throw Error("Pass the prepared P0 locked Node directory [--admit-sample | --local-dev]");
if (mode === "--admit-sample") admitSample(nodeLock);
else if (mode === "--local-dev") localDev(nodeLock);
else if (mode === undefined) main(nodeLock);
else throw Error("Unknown synthetic operator mode");
