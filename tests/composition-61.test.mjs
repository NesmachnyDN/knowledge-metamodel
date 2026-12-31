import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";

import {
  graphFindings,
  preservesKnownHistory,
  resolveOriginal,
} from "../tools/p1-core-integrity.mjs";
import {
  configurePackageAdmission,
  configureSyntheticAdmission,
} from "../tools/p1-typed-core-admission.mjs";
import { architecturePackage } from "./p2-architecture-vectors.mjs";

const hash = (data) => createHash("sha256").update(data).digest("hex");
const read = (name) => readFileSync(new URL("./fixtures/composition-61/" + name, import.meta.url));
const raw = read("design.txt");
const profileBytes = read("composite.json");
const profilePin = "f23d5b3731a0b769872e92df22166a60b7398509b55fbfb6dcdc0c653535ba73";
const profile = JSON.parse(profileBytes);
const prior = JSON.parse(read("candidate.json"));
const id = (name) => "urn:kmm:example:purchase:" + name;
const rev = (name) => id(name) + "-r1";
const type = (name) => "urn:kmm:research:purchase:" + name;
const fragment = id("paragraph");
const originals = new Map([[rev("design"), raw]]);
const views = {
  business: ["requires", "implementedBy", "impacts"],
  application: ["implementedBy", "exposes", "accepts", "targets"],
  technology: ["implementedBy", "targets", "impacts"],
};

function select(release, compatibility) {
  if (release !== "urn:kmm:research:purchase:composite:1") throw Error("UNSUPPORTED_RELEASE");
  if (compatibility !== "unknown-not-claimed") throw Error("UNSUPPORTED_COMPATIBILITY");
  return { profileBytes, profilePin, prior, originals };
}

function project(bundle) {
  // A view selects existing claims. It never writes a new record or infers an edge.
  const { source_revisions, evidence_fragments, claim_revisions } = bundle;
  const locations = new Set();
  for (const { source_revision_id, locator } of evidence_fragments) {
    const key = JSON.stringify([source_revision_id, locator.kind, locator.start, locator.end]);
    if (locations.has(key)) throw Error("EVIDENCE_ALIAS");
    locations.add(key);
  }
  return Object.values(views).map((names) => ({
    source_revisions,
    evidence_fragments,
    claims: claim_revisions.filter((row) =>
      names.some((name) => type(name) === row.relation_type_id),
    ),
  }));
}

test("P1 shared paragraph, explicit paths and one implementation across three views", () => {
  assert.equal(hash(profileBytes), profilePin);
  assert.equal(
    hash(read("candidate.json")),
    "bf3b685a9b38aeec0d517f4562147fbef8bb7325bcd2f2abc1ef8703a6cd8e00",
  );
  assert.equal(hash(raw), "bb475d8919b5cbaec70a6c84e5276c7471203e82f22d5f4aff060acc8cb57b2f");
  const bundle = prior.bundle;
  assert.deepEqual(graphFindings(bundle), []);
  assert.equal(bundle.source_revisions.length, 1);
  assert.equal(bundle.evidence_fragments.length, 1);
  const [evidence] = bundle.evidence_fragments;
  assert.equal(evidence.fragment_id, fragment);
  assert.deepEqual(resolveOriginal(bundle, originals, evidence), {
    status: "ACCEPT",
    excerpt: raw.toString().trimEnd(),
  });
  const expected = [
    ["process", "requires", "validation"],
    ["validation", "implementedBy", "application"],
    ["application", "exposes", "api"],
    ["api", "accepts", "data"],
    ["application", "targets", "deployment"],
    ["security", "impacts", "process"],
  ];
  assert.deepEqual(
    bundle.claim_revisions,
    expected.map(([from, predicate, to]) => ({
      claim_id: id(predicate),
      revision_id: rev(predicate),
      subject_revision_id: rev(from),
      relation_type_id: type(predicate),
      object_revision_id: rev(to),
      evidence: [{ fragment_id: fragment, stance: "supports" }],
    })),
  );
  const projected = project(bundle);
  for (const view of projected) {
    assert.equal(view.source_revisions, bundle.source_revisions);
    assert.equal(view.evidence_fragments, bundle.evidence_fragments);
    assert.equal(
      view.claims.find((row) => row.revision_id === rev("implementedBy")),
      bundle.claim_revisions[1],
    );
  }
  assert.equal(new Set(projected.flatMap((view) => view.claims)).size, 6);
});

test("P3 distinct requirements, N5 empty membership and N6 target only", () => {
  for (const name of ["validation", "security"]) {
    assert.ok(profile.types.some((row) => row.type_id === type(name)));
    assert.equal(
      prior.bundle.entity_revisions.find((row) => row.revision_id === rev(name)).type_id,
      type(name),
    );
  }
  const bundle = structuredClone(prior.bundle);
  const target = bundle.claim_revisions.find((row) => row.relation_type_id === type("targets"));
  bundle.claim_revisions = [];
  assert.ok(project(bundle).every((view) => view.claims.length === 0));
  bundle.claim_revisions = [target];
  assert.deepEqual(
    project(bundle).map((view) => view.claims),
    [[], [target], [target]],
  );
  assert.ok(!profile.relations.some((row) => row.relation_type_id === type("observed")));
});

test("N7 alias and N8 immutable prior and explicit selection", () => {
  const bundle = structuredClone(prior.bundle);
  bundle.evidence_fragments.push({ ...bundle.evidence_fragments[0], fragment_id: id("copy") });
  assert.deepEqual(graphFindings(bundle), []);
  assert.throws(() => project(bundle), /^Error: EVIDENCE_ALIAS$/);
  bundle.evidence_fragments.pop();
  bundle.claim_revisions[0].evidence[0].stance = "contradicts";
  assert.equal(preservesKnownHistory(bundle, prior.bundle), false);
  assert.throws(() => select("latest", "unknown-not-claimed"), /^Error: UNSUPPORTED_RELEASE$/);
  assert.throws(
    () => select(profile.profile_id, "compatible"),
    /^Error: UNSUPPORTED_COMPATIBILITY$/,
  );
});

function checkInlet(Ajv) {
  const trusted = select(profile.profile_id, "unknown-not-claimed");
  const admit = configureSyntheticAdmission(Ajv, trusted);
  const check = (status, change = () => {}) => {
    const candidate = structuredClone(prior);
    change(candidate.bundle);
    const result = admit(candidate, fragment);
    assert.equal(result.status, status);
    if (status === "ACCEPT_EXCERPT") {
      assert.equal(result.excerpt, raw.toString().trimEnd());
      assert.equal(result.profileSha256, profilePin);
      project(candidate.bundle);
    }
    return result;
  };
  const accepted = check("ACCEPT_EXCERPT");
  assert.equal(accepted.profileId, profile.profile_id);
  console.log(accepted);
  check("TYPE_UNDECLARED", (b) => {
    b.entity_revisions[0].type_id = type("unknown");
  });
  check("CORE_GRAPH_REJECT", (b) => {
    b.claim_revisions[1].object_revision_id = rev("missing");
  });
  check("RELATION_DOMAIN", (b) => {
    const row = b.claim_revisions[1];
    [row.subject_revision_id, row.object_revision_id] = [
      row.object_revision_id,
      row.subject_revision_id,
    ];
  });
  check("TYPED_STRUCTURE_REJECT", (b) => {
    delete b.entity_revisions[0].label;
  });
  check("ACCEPT_EXCERPT", (b) => {
    b.claim_revisions = [];
  });
  check("ACCEPT_EXCERPT", (b) => {
    b.claim_revisions = [b.claim_revisions[4]];
  });
  check("RELATION_UNDECLARED", (b) => {
    b.claim_revisions[4].relation_type_id = type("observed");
  });
  check("CORE_GRAPH_REJECT", (b) => {
    b.source_revisions.push(b.source_revisions[0]);
  });
  check("CORE_GRAPH_REJECT", (b) => {
    b.evidence_fragments.push(b.evidence_fragments[0]);
  });
  assert.throws(
    () =>
      check("ACCEPT_EXCERPT", (b) => {
        b.evidence_fragments.push({ ...b.evidence_fragments[0], fragment_id: id("copy") });
      }),
    /^Error: EVIDENCE_ALIAS$/,
  );
  check("CORE_HISTORY_REJECT", (b) => {
    b.evidence_fragments[0].locator.end--;
  });
  check("CORE_HISTORY_REJECT", (b) => {
    b.claim_revisions[0].evidence[0].stance = "contradicts";
  });
  check("EMBEDDED_CORE_VERSION_UNSUPPORTED", (b) => {
    b.core_version = "latest";
  });
  assert.deepEqual(prior, JSON.parse(read("candidate.json")));
  assert.deepEqual(raw, read("design.txt"));
}

function checkHistorical(Ajv) {
  const pkg = architecturePackage();
  const priorBytes = readFileSync(
    new URL("./fixtures/p2-architecture/candidate.json", import.meta.url),
  );
  const sources = readFileSync(
    new URL("./fixtures/p2-architecture/originals.json", import.meta.url),
  );
  assert.equal(
    hash(priorBytes),
    "4c24e101cabb989aa55471f3e09c6b9e9b0658a8370d2af93743311596099a49",
  );
  assert.equal(hash(sources), "9879bd3aba2ac3053b3f47785ef2f5a1d3ba1452964ae2f64c71452b9314a5ac");
  const trusted = {
    prior: JSON.parse(priorBytes),
    originals: new Map(
      JSON.parse(sources).map((row) => [row.source_revision_id, Buffer.from(row.utf8)]),
    ),
  };
  const admit = configurePackageAdmission(
    Ajv,
    pkg,
    "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8",
    trusted,
    true,
  );
  assert.equal(admit(trusted.prior, "urn:kmm:example:p2:ev-1").result.status, "ACCEPT_EXCERPT");
  const { result, layers } = admit(prior, fragment);
  assert.equal(result.status, "TYPE_UNDECLARED");
  assert.equal(layers.at(-1).stage, "typed-constraints");
  assert.deepEqual(pkg, architecturePackage());
  assert.deepEqual(trusted.prior, JSON.parse(priorBytes));
}

if (process.argv[2]) {
  test("Locked Ajv 8.20.0: P1/P3, N3/N5–N8 and historical control", () => {
    const deps = createRequire(resolve(process.argv[2], "package.json"));
    assert.equal(deps("ajv/package.json").version, "8.20.0");
    const Ajv = deps("ajv/dist/2019").default;
    checkHistorical(Ajv);
    checkInlet(Ajv);
  });
}
