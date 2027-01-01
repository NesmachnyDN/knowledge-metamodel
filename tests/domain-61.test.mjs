import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";

import { graphFindings } from "../tools/p1-core-integrity.mjs";
import { configureSyntheticAdmission } from "../tools/p1-typed-core-admission.mjs";

const read = (path, pin) => {
  const bytes = readFileSync(new URL(path, import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), pin);
  return bytes;
};
const profilePin = "3744a53e1436e8b9c779b2f02717bcb080250e90233cbfabbf5fe2541d8fd97e";
const profileBytes = read("../profiles/domains-61/profile.json", profilePin);
const architecture = JSON.parse(
  read(
    "../profiles/architecture/profile-base.json",
    "4f1a1aa57de9b32373e88731015306c4a18ee7f94cd30db8b4fbad8bd0f871ba",
  ),
);
const fixture = JSON.parse(
  read(
    "./fixtures/composition-61/candidate.json",
    "bf3b685a9b38aeec0d517f4562147fbef8bb7325bcd2f2abc1ef8703a6cd8e00",
  ),
);
const original = read(
  "./fixtures/composition-61/design.txt",
  "bb475d8919b5cbaec70a6c84e5276c7471203e82f22d5f4aff060acc8cb57b2f",
);
const prototypePin = "f23d5b3731a0b769872e92df22166a60b7398509b55fbfb6dcdc0c653535ba73";
const release = "urn:kmm:domain:architecture:0.1.0-candidate.1";
const compatibility = "unknown-not-claimed";
const [application, api, data] = architecture.types.map((row) => row.type_id);
const [exposes, reads] = architecture.relations;
const types = {
  process: "urn:uuid:03ef8d30-291e-425d-ad51-5433fff64278",
  validation: "urn:uuid:1354d919-8834-41e7-80d1-49b6a004719a",
  application,
  api,
  data,
  deployment: "urn:uuid:10f12b79-7c58-42aa-a9ec-84f937b8816a",
  security: "urn:uuid:4bce7f30-d8cc-4f22-bc42-01d642d301a9",
};
const triples = {
  requires: ["process", "urn:uuid:9707a8e0-ca3d-4234-aed1-484a4d4141c9", "validation"],
  implementedBy: ["validation", "urn:uuid:ff5ff1a0-bded-4f90-8cd8-ee16f46aabbc", "application"],
  exposes: ["application", exposes.relation_type_id, "api"],
  accepts: ["api", "urn:uuid:00781d3f-3afd-4967-84df-632b321ab8e8", "data"],
  targets: ["application", "urn:uuid:c24ac885-41aa-4569-98fa-137703aa2c36", "deployment"],
  impacts: ["security", "urn:uuid:b6289cf9-eb7d-4e76-9733-7b0712d407f8", "process"],
};
const id = (name) => "urn:kmm:example:domain-61:" + name;
const rev = (name) => id(name) + "-r1";
const { source_revisions, evidence_fragments } = fixture.bundle;
const fragment_id = evidence_fragments[0].fragment_id;
const originals = new Map([[source_revisions[0].revision_id, original]]);

// Fresh synthetic assertions, with the original paragraph and locator shared by reference.
const prior = {
  candidate_id: fixture.candidate_id,
  candidate_version: fixture.candidate_version,
  property_values: [],
  bundle: {
    core_version: fixture.bundle.core_version,
    source_revisions,
    evidence_fragments,
    entity_revisions: Object.entries(types).map(([name, type_id], index) => ({
      entity_id: id(name),
      revision_id: rev(name),
      type_id,
      label: fixture.bundle.entity_revisions[index].label,
    })),
    claim_revisions: Object.entries(triples).map(([name, [subject, relation_type_id, object]]) => ({
      claim_id: id(name),
      revision_id: rev(name),
      relation_type_id,
      subject_revision_id: rev(subject),
      object_revision_id: rev(object),
      evidence: [{ fragment_id, stance: "supports" }],
    })),
  },
};

// Independent checkout design. The archive is a separate source of the same bytes.
const checkoutId = (name) => id("checkout-" + name);
const plan = "Checkout requires validation. Loan Service will implement validation.";
const documents = [
  ["plan", "plan-r1", plan],
  ["archive", "archive-r1", plan],
  [
    "plan",
    "plan-r2",
    "Loan Service will expose Loan API. Loan API will accept loan data. Loan Service targets West.",
  ],
  ["policy", "policy-r1", "Encryption affects checkout. Checkout requires validation."],
];
const passages = {
  requirement: ["archive-r1", "Checkout requires validation."],
  implementation: ["plan-r1", "Loan Service will implement validation."],
  interface: ["plan-r2", "Loan Service will expose Loan API. Loan API will accept loan data."],
  target: ["plan-r2", "Loan Service targets West."],
  security: ["policy-r1", "Encryption affects checkout."],
  rule: ["policy-r1", "Checkout requires validation."],
};
const support = {
  requires: ["requirement", "rule"],
  implementedBy: ["implementation"],
  exposes: ["interface"],
  accepts: ["interface"],
  targets: ["target"],
  impacts: ["security"],
};
const labels = {
  process: "Checkout",
  validation: "Validation",
  application: "Loan Service",
  api: "Loan API",
  data: "Loan data",
  deployment: "West",
  security: "Encryption",
};
function design(designId, documents, passages, labels, support) {
  const originals = new Map(
    documents.map(([, revision, text]) => [designId(revision), Buffer.from(text)]),
  );
  const candidate = {
    ...prior,
    bundle: {
      core_version: prior.bundle.core_version,
      source_revisions: documents.map(([source, revision, text]) => ({
        source_id: designId(source),
        revision_id: designId(revision),
        sha256: createHash("sha256").update(text).digest("hex"),
      })),
      evidence_fragments: Object.entries(passages).map(([name, [revision, text]]) => {
        const bytes = Buffer.from(text);
        const start = originals.get(designId(revision)).indexOf(bytes);
        assert.ok(start >= 0);
        return {
          fragment_id: designId(name),
          source_revision_id: designId(revision),
          locator: { kind: "utf8-byte-range", start, end: start + bytes.length },
        };
      }),
      entity_revisions: Object.keys(labels).map((name) => ({
        entity_id: designId(name),
        revision_id: designId(name + "-r1"),
        type_id: types[name],
        label: labels[name],
      })),
      claim_revisions: Object.keys(support).map((name) => {
        const [subject, relation_type_id, object] = triples[name];
        return {
          claim_id: designId(name),
          revision_id: designId(name + "-r1"),
          relation_type_id,
          subject_revision_id: designId(subject + "-r1"),
          object_revision_id: designId(object + "-r1"),
          evidence: support[name].map((fragment) => ({
            fragment_id: designId(fragment),
            stance: "supports",
          })),
        };
      }),
    },
  };
  return { candidate, originals };
}

const { candidate: checkout, originals: checkoutOriginals } = design(
  checkoutId,
  documents,
  passages,
  labels,
  support,
);

const ecmId = (name) => id("ecm-" + name);
const registration = "The boxed ECM application exposes the Registration API.";
const input = "The Registration API accepts a document.";
const encryption = "The encryption requirement impacts document registration.";
const placement = "The boxed ECM application targets the North cluster.";
const specification = [registration, input, encryption, placement].join(" ");
const ecmPassages = {
  boundary: ["design-r1", registration],
  confirmation: ["design-r2", registration],
  document: ["design-r2", input],
  protection: ["design-r1", encryption],
  target: ["design-r2", placement],
};
const ecmDesign = (extraDocuments, passages) =>
  design(
    ecmId,
    [
      ["design", "design-r1", specification],
      ["design", "design-r2", specification],
      ...extraDocuments,
    ],
    passages,
    {
      process: "Document registration",
      security: "Encryption requirement",
      application: "Boxed ECM application",
      api: "Registration API",
      data: "Document",
      deployment: "North cluster",
    },
    {
      impacts: ["protection"],
      exposes: ["boundary", "confirmation"],
      accepts: ["document"],
      targets: ["target"],
    },
  );
const { candidate: ecm, originals: ecmOriginals } = ecmDesign([], ecmPassages);
const report = "The boxed ECM application is deployed on the South cluster.";
const inventoryPassages = { ...ecmPassages, placement: ["inventory-r1", report] };
const inventory = ecmDesign([["inventory", "inventory-r1", report]], inventoryPassages);
const businessId = "urn:kmm:domain:business:0.1.0-candidate.1";
const applicationId = "urn:kmm:domain:application:0.1.0-candidate.1";
const technologyId = "urn:kmm:domain:technology:0.1.0-candidate.1";
const domainIds = [applicationId, businessId, technologyId];

const selections = new Map([
  [businessId, ["requires", "implementedBy", "impacts"]],
  [applicationId, ["implementedBy", "exposes", "accepts", "targets"]],
  [technologyId, ["implementedBy", "targets", "impacts"]],
]);

// Frozen #78 expectations, independent of the selection rules.
const expectedCheckout = new Map([
  [
    businessId,
    {
      claims: ["impacts-r1", "implementedBy-r1", "requires-r1"],
      entities: ["application-r1", "process-r1", "security-r1", "validation-r1"],
      evidence: ["implementation", "requirement", "rule", "security"],
      sources: ["archive-r1", "plan-r1", "policy-r1"],
    },
  ],
  [
    applicationId,
    {
      claims: ["accepts-r1", "exposes-r1", "implementedBy-r1", "targets-r1"],
      entities: ["api-r1", "application-r1", "data-r1", "deployment-r1", "validation-r1"],
      evidence: ["implementation", "interface", "target"],
      sources: ["plan-r1", "plan-r2"],
    },
  ],
  [
    technologyId,
    {
      claims: ["impacts-r1", "implementedBy-r1", "targets-r1"],
      entities: ["application-r1", "deployment-r1", "process-r1", "security-r1", "validation-r1"],
      evidence: ["implementation", "security", "target"],
      sources: ["plan-r1", "plan-r2", "policy-r1"],
    },
  ],
]);

// Frozen #79 checkout unions, traced from the explicit claims and passages.
const architectureCases = [
  [
    domainIds,
    {
      claims: [
        "accepts-r1",
        "exposes-r1",
        "impacts-r1",
        "implementedBy-r1",
        "requires-r1",
        "targets-r1",
      ],
      entities: [
        "api-r1",
        "application-r1",
        "data-r1",
        "deployment-r1",
        "process-r1",
        "security-r1",
        "validation-r1",
      ],
      evidence: ["implementation", "interface", "requirement", "rule", "security", "target"],
      sources: ["archive-r1", "plan-r1", "plan-r2", "policy-r1"],
    },
  ],
  [
    [businessId, technologyId],
    {
      claims: ["impacts-r1", "implementedBy-r1", "requires-r1", "targets-r1"],
      entities: ["application-r1", "deployment-r1", "process-r1", "security-r1", "validation-r1"],
      evidence: ["implementation", "requirement", "rule", "security", "target"],
      sources: ["archive-r1", "plan-r1", "plan-r2", "policy-r1"],
    },
  ],
];

const compareIds = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const viewFields = [
  ["evidence", "evidence_fragments", "fragment_id"],
  ["sources", "source_revisions", "revision_id"],
  ["claims", "claim_revisions", "revision_id"],
  ["entities", "entity_revisions", "revision_id"],
];

test("checkout views include only referenced fragments and exact source revisions", () => {
  const bundle = checkout.bundle;
  const [first, archive] = bundle.source_revisions;
  assert.equal(first.sha256, archive.sha256);
  assert.notEqual(first.source_id, archive.source_id);
  const selected = views(bundle, domainIds);
  const reversed = { ...bundle };
  for (const [, group] of viewFields) reversed[group] = bundle[group].toReversed();
  const rules = [...selections].reverse().map(([key, names]) => [key, names.toReversed()]);
  const reordered = views(reversed, domainIds.toReversed(), rules);
  assert.deepEqual([...reordered], [...selected]);
  assert.deepEqual([...selected.keys()], domainIds);
  const subset = views(bundle, [technologyId, businessId]);
  assert.deepEqual(
    [...subset],
    [
      [businessId, selected.get(businessId)],
      [technologyId, selected.get(technologyId)],
    ],
  );
  for (const [moduleId, expected] of expectedCheckout) {
    const single = views(bundle, [moduleId]);
    assert.deepEqual([...single.keys()], [moduleId]);
    const view = single.get(moduleId);
    assert.deepEqual(view, selected.get(moduleId));
    checkRecords(bundle, view, expected, checkoutId);
    checkRecords(bundle, selected.get(moduleId), expected, checkoutId);
  }
});

function architectureView(bundle, children, allowed = selections) {
  const selected = [...project(bundle, selectDomains(children, allowed, allowed)).values()];
  const aggregate = {};
  for (const [key, , field] of viewFields) {
    // Each child references the same graph-validated records.
    const records = new Set(selected.flatMap((view) => view[key]));
    aggregate[key] = [...records].sort((a, b) => compareIds(a[field], b[field]));
  }
  return aggregate;
}

function checkRecords(bundle, aggregate, expected, recordId) {
  for (const [key, group, field] of viewFields) {
    const ids = aggregate[key].map((row) => row[field]);
    assert.deepEqual(ids, expected[key].map(recordId), key);
    for (const row of aggregate[key]) {
      const canonical = bundle[group].find((record) => record[field] === row[field]);
      assert.equal(row, canonical);
    }
  }
}
function checkGroup(bundle, children, expected, recordId, allowed) {
  const aggregate = architectureView(bundle, children, allowed);
  checkRecords(bundle, aggregate, expected, recordId);
  const reversed = { ...bundle };
  for (const [, group] of viewFields) reversed[group] = bundle[group].toReversed();
  for (const [index] of children.entries()) {
    const order = children.slice(index).concat(children.slice(0, index));
    if (index) checkRecords(bundle, architectureView(bundle, order, allowed), expected, recordId);
    const reverseView = architectureView(reversed, order.toReversed(), allowed);
    checkRecords(bundle, reverseView, expected, recordId);
  }
  const empty = architectureView({ ...bundle, claim_revisions: [] }, children, allowed);
  assert.deepEqual(empty, { claims: [], entities: [], evidence: [], sources: [] });
  return aggregate;
}
function checkArchitecture(bundle, children, expected) {
  const aggregate = checkGroup(bundle, children, expected, checkoutId, selections);
  const implementation = aggregate.claims.find(
    (row) => row.revision_id === checkoutId("implementedBy-r1"),
  );
  assert.equal(implementation.evidence[0].fragment_id, checkoutId("implementation"));
  assert.equal(aggregate.evidence[0].source_revision_id, checkoutId("plan-r1"));
  const [archive, first, second] = aggregate.sources;
  assert.equal(archive.sha256, first.sha256);
  assert.notEqual(archive.source_id, first.source_id);
  assert.equal(first.source_id, second.source_id);
}

for (const [children, expected] of architectureCases) {
  test(`Architecture groups ${children.length} selected checkout domains`, () => {
    checkArchitecture(checkout.bundle, children, expected);
  });
}

// Test-only questions. These keys are outside the module selection namespace.
const ecmSelections = new Map([
  ["security", ["impacts"]],
  ["integration", ["exposes", "accepts"]],
  ["infrastructure", ["exposes", "targets"]],
]);

// Independent, sorted suffixes for each selection, including both equal-byte revisions.
const ecmCases = {
  security: {
    claims: ["impacts-r1"],
    entities: ["process-r1", "security-r1"],
    evidence: ["protection"],
    sources: ["design-r1"],
  },
  integration: {
    claims: ["accepts-r1", "exposes-r1"],
    entities: ["api-r1", "application-r1", "data-r1"],
    evidence: ["boundary", "confirmation", "document"],
    sources: ["design-r1", "design-r2"],
  },
  infrastructure: {
    claims: ["exposes-r1", "targets-r1"],
    entities: ["api-r1", "application-r1", "deployment-r1"],
    evidence: ["boundary", "confirmation", "target"],
    sources: ["design-r1", "design-r2"],
  },
  "security integration": {
    claims: ["accepts-r1", "exposes-r1", "impacts-r1"],
    entities: ["api-r1", "application-r1", "data-r1", "process-r1", "security-r1"],
    evidence: ["boundary", "confirmation", "document", "protection"],
    sources: ["design-r1", "design-r2"],
  },
  "security infrastructure": {
    claims: ["exposes-r1", "impacts-r1", "targets-r1"],
    entities: ["api-r1", "application-r1", "deployment-r1", "process-r1", "security-r1"],
    evidence: ["boundary", "confirmation", "protection", "target"],
    sources: ["design-r1", "design-r2"],
  },
  "integration infrastructure": {
    claims: ["accepts-r1", "exposes-r1", "targets-r1"],
    entities: ["api-r1", "application-r1", "data-r1", "deployment-r1"],
    evidence: ["boundary", "confirmation", "document", "target"],
    sources: ["design-r1", "design-r2"],
  },
  "security integration infrastructure": {
    claims: ["accepts-r1", "exposes-r1", "impacts-r1", "targets-r1"],
    entities: ["api-r1", "application-r1", "data-r1", "deployment-r1", "process-r1", "security-r1"],
    evidence: ["boundary", "confirmation", "document", "protection", "target"],
    sources: ["design-r1", "design-r2"],
  },
};

test("boxed ECM registration scopes all seven selections to canonical design records", () => {
  const bundle = ecm.bundle;
  const [first, second] = bundle.source_revisions;
  assert.equal(first.source_id, second.source_id);
  assert.equal(first.sha256, second.sha256);
  assert.deepEqual(ecmOriginals.get(first.revision_id), ecmOriginals.get(second.revision_id));
  const exposure = bundle.claim_revisions.find((row) => row.revision_id === ecmId("exposes-r1"));
  const fragments = exposure.evidence.map((edge) => edge.fragment_id);
  assert.deepEqual(fragments, [ecmId("boundary"), ecmId("confirmation")]);
  for (const [selection, expected] of Object.entries(ecmCases))
    for (const candidate of [ecm, inventory.candidate])
      checkGroup(candidate.bundle, selection.split(" "), expected, ecmId, ecmSelections);
});
test("boxed ECM selections reject unknown and duplicate keys and preserve module boundaries", () => {
  const selectEcm = (keys) => architectureView(ecm.bundle, keys, ecmSelections);
  for (const unknown of [applicationId, release, "caller"])
    assert.throws(() => selectEcm(["security", unknown]), /UNKNOWN_DOMAIN/);
  assert.throws(() => selectEcm(["integration", "integration"]), /DUPLICATE_SELECTION/);
  assert.throws(() => selectEcm([]), /INVALID_SELECTION/);
  assert.throws(() => views(ecm.bundle, ["security"]), /UNKNOWN_DOMAIN/);
});

test("Architecture refuses invalid child selections", () => {
  for (const [children, error] of [
    [[], /INVALID_SELECTION/],
    [[businessId, release], /UNKNOWN_DOMAIN/],
    [[technologyId, technologyId], /DUPLICATE_SELECTION/],
  ])
    assert.throws(() => architectureView(checkout.bundle, children), error);
});

test("domain selection rejects unknown, duplicate and conflicting requests", () => {
  const bundle = checkout.bundle;
  for (const invalid of [undefined, null, businessId, [], [null], [""]])
    assert.throws(() => views(bundle, invalid), /INVALID_SELECTION/);
  for (const unknown of [release, "Business", "urn:kmm:domain:business:latest"])
    assert.throws(() => views(bundle, [businessId, unknown]), /UNKNOWN_DOMAIN/);
  assert.throws(() => views(bundle, [businessId, businessId]), /DUPLICATE_SELECTION/);
  assert.throws(() => views(bundle, [businessId], []), /INVALID_SELECTION/);
  assert.throws(
    () => views(bundle, [businessId], [[businessId, ["requires"]]]),
    /SELECTION_CONFLICT/,
  );
  assert.throws(
    () => views(bundle, [businessId], [...selections, ...selections]),
    /DUPLICATE_SELECTION/,
  );
  const conflict = [businessId, selections.get(applicationId)];
  assert.throws(() => views(bundle, [businessId], [...selections, conflict]), /SELECTION_CONFLICT/);
  assert.throws(() => views(bundle, [businessId], [conflict]), /SELECTION_CONFLICT/);
});

function select(requested, forward, reverse) {
  if (requested !== release) throw Error("UNSUPPORTED_RELEASE");
  if (forward !== compatibility || reverse !== compatibility)
    throw Error("UNSUPPORTED_COMPATIBILITY");
  return { profileBytes, profilePin, prior, originals };
}

function selectDomains(requested, allowed, rules) {
  if (!Array.isArray(requested) || !requested.length) throw Error("INVALID_SELECTION");
  const resolved = new Map();
  for (const [moduleId, names] of rules) {
    const expected = allowed.get(moduleId);
    if (!expected) throw Error("UNKNOWN_DOMAIN");
    if (
      !Array.isArray(names) ||
      names.length !== expected.length ||
      !expected.every((name) => names.includes(name))
    )
      throw Error("SELECTION_CONFLICT");
    if (resolved.has(moduleId)) throw Error("DUPLICATE_SELECTION");
    resolved.set(moduleId, new Set(names.map((name) => triples[name][1])));
  }
  const selected = new Map();
  for (const moduleId of requested) {
    if (typeof moduleId !== "string" || !moduleId) throw Error("INVALID_SELECTION");
    if (!allowed.has(moduleId)) throw Error("UNKNOWN_DOMAIN");
    if (selected.has(moduleId)) throw Error("DUPLICATE_SELECTION");
    if (!resolved.has(moduleId)) throw Error("INVALID_SELECTION");
    selected.set(moduleId, resolved.get(moduleId));
  }
  return selected;
}

// Project structurally valid synthetic bundles only. Admission also checks types and history.
function views(bundle, requested, rules = selections) {
  return project(bundle, selectDomains(requested, selections, rules));
}

function project(bundle, relations) {
  if (graphFindings(bundle).length) throw Error("CORE_GRAPH_REJECT");
  const identities = new Map();
  for (const [kind, field] of [
    ["entity_revisions", "entity_id"],
    ["claim_revisions", "claim_id"],
    ["source_revisions", "source_id"],
  ]) {
    for (const row of bundle[kind]) {
      if (identities.has(row[field]) && identities.get(row[field]) !== kind)
        throw Error("IDENTITY_CONFLICT");
      identities.set(row[field], kind);
    }
  }
  const locations = new Set();
  for (const { source_revision_id, locator } of bundle.evidence_fragments) {
    const key = JSON.stringify([source_revision_id, locator.kind, locator.start, locator.end]);
    if (locations.has(key)) throw Error("EVIDENCE_ALIAS");
    locations.add(key);
  }
  const byRevision = (a, b) => compareIds(a.revision_id, b.revision_id);
  const fragments = bundle.evidence_fragments.toSorted((a, b) =>
    compareIds(a.fragment_id, b.fragment_id),
  );
  const sources = bundle.source_revisions.toSorted(byRevision);
  const entities = bundle.entity_revisions.toSorted(byRevision);
  const revisions = bundle.claim_revisions.toSorted(byRevision);
  const result = new Map();
  for (const moduleId of [...relations.keys()].sort(compareIds)) {
    const relationIds = relations.get(moduleId);
    const claims = revisions.filter((row) => relationIds.has(row.relation_type_id));
    const endpoints = new Set(
      claims.flatMap((row) => [row.subject_revision_id, row.object_revision_id]),
    );
    const references = new Set(
      claims.flatMap((row) => row.evidence.map((edge) => edge.fragment_id)),
    );
    const evidence = fragments.filter((row) => references.has(row.fragment_id));
    const sourceIds = new Set(evidence.map((row) => row.source_revision_id));
    result.set(moduleId, {
      claims,
      entities: entities.filter((row) => endpoints.has(row.revision_id)),
      sources: sources.filter((row) => sourceIds.has(row.revision_id)),
      evidence,
    });
  }
  return result;
}

test("closed domain declarations retain exactly the Architecture intersection", () => {
  const profile = JSON.parse(profileBytes);
  assert.equal(profile.profile_id, release);
  assert.deepEqual(profile.properties, []);
  const typeIds = profile.types.map((row) => row.type_id);
  assert.deepEqual(typeIds, Object.values(types).sort());
  const expected = Object.values(triples).map(([from, relation_type_id, to]) => ({
    relation_type_id,
    domain_type_id: types[from],
    range_type_id: types[to],
  }));
  expected.sort((a, b) => a.relation_type_id.localeCompare(b.relation_type_id));
  assert.deepEqual(profile.relations, expected);
  const shared = profile.relations.filter(
    (row) => row.relation_type_id === exposes.relation_type_id,
  );
  assert.deepEqual(shared, [exposes]);
  const placementRelations = profile.relations.filter(
    (row) => row.domain_type_id === application && row.range_type_id === types.deployment,
  );
  assert.deepEqual(
    placementRelations.map((row) => row.relation_type_id),
    [triples.targets[1]],
  );
  assert.ok(!profile.relations.some((row) => row.relation_type_id === reads.relation_type_id));
  assert.throws(
    () => select(architecture.profile_id, compatibility, compatibility),
    /UNSUPPORTED_RELEASE/,
  );
  assert.throws(() => select(release, "compatible", compatibility), /UNSUPPORTED_COMPATIBILITY/);
  assert.throws(() => select(release, compatibility, "compatible"), /UNSUPPORTED_COMPATIBILITY/);
});

test("views share exact revisions and evidence, with no placement inferred", () => {
  assert.equal(
    createHash("sha256").update(JSON.stringify(prior)).digest("hex"),
    "7f91c17c462ad2d01653f394077c8e7715ed606b46cd0e6e469bc8b5aded454d",
  );
  const bundle = prior.bundle;
  const selected = views(bundle, domainIds);
  for (const view of selected.values()) {
    assert.equal(view.sources.length, 1);
    assert.equal(view.sources[0], source_revisions[0]);
    assert.equal(view.evidence.length, 1);
    assert.equal(view.evidence[0], evidence_fragments[0]);
    const implementation = view.claims.find((row) => row.revision_id === rev("implementedBy"));
    const service = view.entities.find((row) => row.revision_id === rev("application"));
    assert.equal(implementation, bundle.claim_revisions[1]);
    assert.equal(service, bundle.entity_revisions[2]);
  }
  assert.equal(selected.get(applicationId).claims.at(-1), selected.get(technologyId).claims.at(-1));
  for (const [moduleId, names] of [
    [businessId, ["impacts", "implementedBy", "requires"]],
    [applicationId, ["accepts", "exposes", "implementedBy", "targets"]],
    [technologyId, ["impacts", "implementedBy", "targets"]],
  ]) {
    const ids = selected.get(moduleId).claims.map((row) => row.revision_id);
    assert.deepEqual(ids, names.map(rev));
  }
  for (const view of views({ ...bundle, claim_revisions: [] }, domainIds).values())
    assert.deepEqual(view, { claims: [], entities: [], evidence: [], sources: [] });
});

test("checkout refuses dangling fragment and source references before projection", () => {
  for (const group of ["evidence_fragments", "source_revisions"]) {
    const bundle = structuredClone(checkout.bundle);
    bundle[group].shift();
    assert.throws(() => views(bundle, [applicationId]), /CORE_GRAPH_REJECT/);
  }
});

if (process.argv[2]) {
  test("Draft 2019-09 admission, identity and design boundaries", () => {
    const deps = createRequire(resolve(process.argv[2], "package.json"));
    const Ajv = deps("ajv/dist/2019").default;
    const version = deps("ajv/package.json").version;
    assert.equal(version, process.argv[3] === "--local" ? "8.12.0" : "8.20.0");
    const trusted = select(release, compatibility, compatibility);
    const admit = configureSyntheticAdmission(Ajv, trusted);
    const checkExcerpts = ({ candidate, originals }, passages, recordId, prior = candidate) => {
      const resolveExcerpt = configureSyntheticAdmission(Ajv, { ...trusted, prior, originals });
      for (const [name, [, excerpt]] of Object.entries(passages)) {
        const result = resolveExcerpt(candidate, recordId(name));
        assert.equal(result.status, "ACCEPT_EXCERPT");
        assert.equal(result.excerpt, excerpt);
      }
      return resolveExcerpt;
    };
    const resolveExcerpt = checkExcerpts(inventory, inventoryPassages, ecmId, ecm);
    const { bundle } = inventory.candidate;
    assert.deepEqual(bundle.claim_revisions, ecm.bundle.claim_revisions);
    assert.deepEqual(bundle.entity_revisions, ecm.bundle.entity_revisions);
    const target = bundle.claim_revisions.at(-1);
    assert.equal(target.object_revision_id, ecmId("deployment-r1"));
    assert.deepEqual(target.evidence, [{ fragment_id: ecmId("target"), stance: "supports" }]);
    assert.equal(bundle.entity_revisions.at(-1).label, "North cluster");
    const designFragment = bundle.evidence_fragments.at(-2);
    assert.equal(designFragment.source_revision_id, ecmId("design-r2"));
    assert.deepEqual(designFragment.locator, { kind: "utf8-byte-range", start: 155, end: 207 });
    assert.deepEqual(bundle.evidence_fragments.at(-1), {
      fragment_id: ecmId("placement"),
      source_revision_id: ecmId("inventory-r1"),
      locator: { kind: "utf8-byte-range", start: 0, end: 59 },
    });
    assert.equal(bundle.source_revisions.at(-1).source_id, ecmId("inventory"));
    const attempted = structuredClone(inventory.candidate);
    attempted.bundle.entity_revisions.push({
      entity_id: ecmId("south"),
      revision_id: ecmId("south-r1"),
      type_id: types.deployment,
      label: "South cluster",
    });
    attempted.bundle.claim_revisions.push({
      claim_id: ecmId("observed"),
      revision_id: ecmId("observed-r1"),
      subject_revision_id: ecmId("application-r1"),
      object_revision_id: ecmId("south-r1"),
      relation_type_id: "urn:kmm:example:observedAt",
      evidence: [{ fragment_id: ecmId("placement"), stance: "supports" }],
    });
    assert.equal(resolveExcerpt(attempted, ecmId("placement")).status, "RELATION_UNDECLARED");
    const rebound = structuredClone(inventory.candidate);
    const edge = { fragment_id: ecmId("placement"), stance: "contradicts" };
    rebound.bundle.claim_revisions.at(-1).evidence.push(edge);
    assert.equal(resolveExcerpt(rebound, ecmId("target")).status, "CORE_HISTORY_REJECT");
    rebound.bundle.evidence_fragments.at(-1).source_revision_id = ecmId("missing");
    assert.equal(resolveExcerpt(rebound, ecmId("target")).status, "CORE_GRAPH_REJECT");
    checkExcerpts({ candidate: checkout, originals: checkoutOriginals }, passages, checkoutId);
    for (const [children, expected] of architectureCases)
      checkArchitecture(checkout.bundle, children, expected);
    const withoutFirst = new Map(checkoutOriginals);
    withoutFirst.delete(checkoutId("plan-r1"));
    const missing = { ...trusted, prior: checkout, originals: withoutFirst };
    const unavailable = configureSyntheticAdmission(Ajv, missing);
    const unresolved = unavailable(checkout, checkoutId("implementation"));
    assert.equal(unresolved.status, "HISTORY_VALID_NO_EXCERPT");
    const old = configureSyntheticAdmission(Ajv, {
      ...trusted,
      profileBytes: read("./fixtures/composition-61/composite.json", prototypePin),
      profilePin: prototypePin,
    });
    assert.equal(old(prior, fragment_id).status, "TYPE_UNDECLARED");
    const review = (candidate) => {
      const result = admit(candidate, fragment_id);
      if (result.status !== "ACCEPT_EXCERPT") throw Error(result.status);
      return { result, selected: views(candidate.bundle, domainIds) };
    };
    const { result, selected } = review(prior);
    const implementation = (moduleId) =>
      selected.get(moduleId).claims.find((row) => row.revision_id === rev("implementedBy"));
    assert.equal(implementation(businessId), prior.bundle.claim_revisions[1]);
    assert.equal(implementation(technologyId), implementation(businessId));
    assert.equal(result.status, "ACCEPT_EXCERPT");
    assert.equal(result.excerpt, original.toString().trimEnd());
    assert.equal(result.profileId, release);
    const check = (status, mutate) => {
      const candidate = structuredClone(prior);
      mutate(candidate.bundle);
      assert.equal(admit(candidate, fragment_id).status, status);
    };
    check("RELATION_UNDECLARED", (b) => {
      b.claim_revisions[3].relation_type_id = reads.relation_type_id;
    });
    check("RELATION_UNDECLARED", (b) => {
      b.claim_revisions[4].relation_type_id = "urn:kmm:example:observedAt";
    });
    check("RELATION_RANGE", (b) => {
      b.claim_revisions[4].object_revision_id = rev("security");
    });
    check("RELATION_DOMAIN", (b) => {
      b.claim_revisions[3].subject_revision_id = rev("application");
    });
    check("TYPE_UNDECLARED", (b) => {
      b.entity_revisions[2].type_id = fixture.bundle.entity_revisions[2].type_id;
    });
    check("CORE_GRAPH_REJECT", (b) => {
      b.claim_revisions[0].revision_id = rev("application");
    });
    check("CORE_GRAPH_REJECT", (b) => {
      b.entity_revisions.push(b.entity_revisions[2]);
    });
    check("CORE_GRAPH_REJECT", (b) => {
      b.evidence_fragments.push(b.evidence_fragments[0]);
    });
    check("TYPED_STRUCTURE_REJECT", (b) => {
      delete b.claim_revisions[4].object_revision_id;
    });
    check("CORE_HISTORY_REJECT", (b) => {
      b.entity_revisions[2].label = "Rebound";
    });
    check("CORE_HISTORY_REJECT", (b) => {
      b.claim_revisions[1].evidence[0].stance = "contradicts";
    });
    check("EMBEDDED_CORE_VERSION_UNSUPPORTED", (b) => {
      b.core_version = "latest";
    });
    const collision = structuredClone(prior);
    collision.bundle.claim_revisions[0].claim_id = id("application");
    collision.bundle.claim_revisions[0].revision_id = rev("conflicting-claim");
    assert.throws(() => review(collision), /IDENTITY_CONFLICT/);
    const alias = structuredClone(prior);
    alias.bundle.evidence_fragments.push({ ...evidence_fragments[0], fragment_id: id("alias") });
    assert.equal(admit(alias, fragment_id).status, "ACCEPT_EXCERPT");
    assert.throws(() => review(alias), /EVIDENCE_ALIAS/);
    const drift = configureSyntheticAdmission(Ajv, {
      ...trusted,
      profileBytes: Buffer.from(
        JSON.stringify({ ...JSON.parse(profileBytes), profile_id: "latest" }),
      ),
    });
    assert.equal(drift(prior, fragment_id).status, "PROFILE_DIGEST_MISMATCH");
  });
}
