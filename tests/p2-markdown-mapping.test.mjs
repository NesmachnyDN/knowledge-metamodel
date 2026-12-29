import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { D02_PIN, decodeMapping, encodeMapping } from "../tools/p2-markdown-mapping.mjs";

function candidate() {
  const value = JSON.parse(
    readFileSync(new URL("./fixtures/p2-architecture/candidate.json", import.meta.url)),
  );
  value.candidate_version = "0.1.0-typed-candidate.2";
  value.candidate_id = "urn:kmm:research:typed:candidate:" + value.candidate_version;
  return value;
}

function mutate(notes, name, change) {
  const output = new Map(notes);
  output.set(name, change(output.get(name)));
  return output;
}

test("D05 exact mapping preserves candidate identity, references, typed values and stance", () => {
  const original = candidate();
  original.bundle.entity_revisions[0].label = 'Сервис: "A"';
  original.bundle.claim_revisions[0].evidence.push({
    fragment_id: original.bundle.evidence_fragments[1].fragment_id,
    stance: "contradicts",
  });
  const before = structuredClone(original);
  const notes = encodeMapping(original, D02_PIN);
  assert.equal(notes.size, 10);
  assert.deepEqual(decodeMapping(notes, D02_PIN), before);
  assert.deepEqual(original, before);
  assert.deepEqual(encodeMapping(decodeMapping(notes, D02_PIN), D02_PIN), notes);
  const text = notes.get("claim-0.md");
  assert.match(text, /evidence_fragments: \["\[\[fragment-0\]\]","\[\[fragment-1\]\]"\]/u);
  assert.match(text, /evidence_stances: \["supports","contradicts"\]/u);
  assert.match(notes.get("property-0.md"), /integer_value: 1\n/u);
});

test("D05 renaming updates only path coordinates, not semantic IDs", () => {
  const original = candidate();
  const notes = encodeMapping(original, D02_PIN);
  const renamed = new Map(
    [...notes].map(([path, note]) => [
      path === "entity-0.md" ? "architecture/renamed.md" : path,
      note.replaceAll("[[entity-0]]", "[[architecture/renamed]]"),
    ]),
  );
  assert.deepEqual(decodeMapping(renamed, D02_PIN), original);
  const dangling = new Map(renamed);
  dangling.delete("architecture/renamed.md");
  assert.throws(() => decodeMapping(dangling, D02_PIN), /DANGLING_OR_WRONG_LINK/u);
});

test("D05 rejects loss, duplicate identity, malformed syntax, wrong link or pin", () => {
  const original = candidate();
  const notes = encodeMapping(original, D02_PIN);
  const cases = [
    ["fragment-0.md", (s) => s.replace("[[source-0]]", "[[entity-0]]"), /DANGLING_OR_WRONG_LINK/u],
    ["claim-0.md", (s) => s.replace("[[entity-0]]", "[[missing]]"), /DANGLING_OR_WRONG_LINK/u],
    ["claim-0.md", (s) => s.replace("[[entity-0]]", "entity-0"), /LINK_SYNTAX/u],
    ["claim-0.md", (s) => s.replace('["supports"]', "[]"), /EVIDENCE_PAIR/u],
    [
      "claim-0.md",
      (s) =>
        s
          .replace('["[[fragment-0]]"]', '["[[fragment-0]]","[[fragment-0]]"]')
          .replace('["supports"]', '["supports","supports"]'),
      /DUPLICATE_REFERENCE/u,
    ],
    ["entity-1.md", (s) => s.replace("interface-r1", "application-r1"), /DUPLICATE_ID/u],
    ["entity-1.md", (s) => s.replace("ordinal: 1", "ordinal: 0"), /DUPLICATE_ORDINAL/u],
    ["entity-1.md", (s) => s.replace("ordinal: 1", "ordinal: 3"), /ORDINAL_GAP/u],
    ["entity-0.md", (s) => s.replace("ordinal: 0", "ordinal: 0\nordinal: 0"), /DUPLICATE_KEY/u],
    ["entity-0.md", (s) => s.replace("ordinal: 0", "ordinal: 0\nextra: 1"), /FIELDS/u],
    ["entity-0.md", (s) => s.replace("ordinal: 0", "ordinal: 0\nextra: &alias 1"), SyntaxError],
    ["entity-0.md", (s) => s + "unsupported body", /SYNTAX/u],
    ["property-0.md", (s) => s.replace("integer_value: 1", 'integer_value: "1"'), /VALUE/u],
    ["property-0.md", (s) => s.replace("integer_value: 1", "integer_value: 1.0"), /SYNTAX/u],
    ["bundle-0.md", (s) => s.replace(D02_PIN, "0".repeat(64)), /PACKAGE/u],
    ["bundle-0.md", (s) => s.replace("d05-research.1", "d05-research.2"), /VERSION/u],
    ["bundle-0.md", (s) => s.replace('kind: "bundle"', 'kind: "unknown"'), /KIND/u],
  ];
  for (const [path, change, error] of cases)
    assert.throws(() => decodeMapping(mutate(notes, path, change), D02_PIN), error);
  assert.throws(() => decodeMapping(notes, "other"), /PACKAGE/u);
  const invalidPath = new Map(notes).set("../bad.md", notes.get("bundle-0.md"));
  assert.throws(() => decodeMapping(invalidPath, D02_PIN), /PATH/u);
  assert.throws(() => decodeMapping(new Map(), D02_PIN), /SIZE/u);
  const omitted = new Map(notes);
  omitted.delete("property-0.md");
  assert.throws(() => decodeMapping(omitted, D02_PIN), /COLLECTION_COUNT/u);
  const caseCollision = new Map(notes).set("ENTITY-0.md", notes.get("entity-0.md"));
  assert.throws(() => decodeMapping(caseCollision, D02_PIN), /AMBIGUOUS_PATH/u);
  const noBundle = new Map(notes);
  noBundle.delete("bundle-0.md");
  assert.throws(() => decodeMapping(noBundle, D02_PIN), /BUNDLE/u);
  const long = mutate(notes, "bundle-0.md", () => "x".repeat(32769));
  assert.throws(() => decodeMapping(long, D02_PIN), /NOTE_SIZE/u);
  assert.throws(() => encodeMapping({ ...original, unknown: true }, D02_PIN), /FIELDS/u);
  assert.throws(() => encodeMapping(original, "other"), /PACKAGE/u);
  const sparse = structuredClone(original);
  delete sparse.property_values[0];
  assert.throws(() => encodeMapping(sparse, D02_PIN), /COLLECTION/u);
  original.property_values[0].integer_value = true;
  assert.throws(() => encodeMapping(original, D02_PIN), /VALUE/u);
  original.property_values[0].integer_value = 1;
  original.bundle.claim_revisions[0].subject_revision_id = "missing";
  assert.throws(() => encodeMapping(original, D02_PIN), /DANGLING_OR_WRONG_LINK/u);
  for (const invalid of ["\u0000", "\u0085", "\u2028", "\u2029", "\ufeff"]) {
    original.bundle.entity_revisions[0].label = invalid;
    assert.throws(() => encodeMapping(original, D02_PIN), /VALUE/u);
  }
});

test("D05 rejects duplicate property pairs regardless of ordinals, not distinct properties", () => {
  const original = candidate();
  const notes = encodeMapping(original, D02_PIN);
  const two = new Map(notes);
  two.set("bundle-0.md", two.get("bundle-0.md").replace("property_count: 1", "property_count: 2"));
  two.set("property-1.md", two.get("property-0.md").replace("ordinal: 0", "ordinal: 1"));
  assert.throws(() => decodeMapping(two, D02_PIN), /DUPLICATE_PROPERTY/u);
  original.property_values.push({ ...original.property_values[0] });
  assert.throws(() => encodeMapping(original, D02_PIN), /DUPLICATE_PROPERTY/u);
  original.property_values[1].property_id += "-other";
  assert.deepEqual(decodeMapping(encodeMapping(original, D02_PIN), D02_PIN), original);
});

test("D05 rendering orders fields canonically regardless of insertion order", () => {
  function reverseFields(value) {
    if (Array.isArray(value)) return value.map(reverseFields);
    if (value !== null && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value)
          .reverse()
          .map(([k, v]) => [k, reverseFields(v)]),
      );
    return value;
  }
  const original = candidate();
  const reordered = reverseFields(original);
  assert.deepEqual(reordered, original);
  assert.deepEqual(encodeMapping(reordered, D02_PIN), encodeMapping(original, D02_PIN));
});

test("D05 rejects YAML nonprintable U+FFFE and U+FFFF in both directions", () => {
  const original = candidate();
  const notes = encodeMapping(original, D02_PIN);
  for (const invalid of ["\ufffe", "\uffff"]) {
    original.bundle.entity_revisions[0].label = invalid;
    assert.throws(() => encodeMapping(original, D02_PIN), /VALUE/u);
    const changed = mutate(notes, "entity-0.md", (s) =>
      s.replace(/^label: .*$/mu, "label: " + JSON.stringify(invalid)),
    );
    assert.throws(() => decodeMapping(changed, D02_PIN), /VALUE/u);
  }
});

test("D05 enforces the exact pinned release coordinates in both directions", () => {
  const historical = JSON.parse(
    readFileSync(new URL("./fixtures/p2-architecture/candidate.json", import.meta.url)),
  );
  const manifest = JSON.parse(
    readFileSync(new URL("../profiles/architecture-d02-research/manifest.json", import.meta.url)),
  );
  const original = candidate();
  assert.equal(original.candidate_id, manifest.core.release);
  assert.equal(original.candidate_version, manifest.core.version);
  assert.equal(original.bundle.core_version, manifest.core.embedded_version);
  const notes = encodeMapping(original, D02_PIN);
  assert.throws(() => encodeMapping(historical, D02_PIN), /RELEASE_COORDINATES/u);
  const historicalHeader = (s) =>
    s
      .replace(JSON.stringify(original.candidate_id), JSON.stringify(historical.candidate_id))
      .replace(
        JSON.stringify(original.candidate_version),
        JSON.stringify(historical.candidate_version),
      );
  assert.throws(
    () => decodeMapping(mutate(notes, "bundle-0.md", historicalHeader), D02_PIN),
    /RELEASE_COORDINATES/u,
  );
  for (const [field, originalValue, wrong] of [
    ["candidate_id", manifest.core.release, historical.candidate_id],
    ["candidate_version", manifest.core.version, historical.candidate_version],
    ["core_version", manifest.core.embedded_version, "0.1.0-candidate.2"],
  ]) {
    const changed = structuredClone(original);
    (field === "core_version" ? changed.bundle : changed)[field] = wrong;
    assert.throws(() => encodeMapping(changed, D02_PIN), /RELEASE_COORDINATES/u);
    const changedHeader = (s) =>
      s.replace(field + ": " + JSON.stringify(originalValue), field + ": " + JSON.stringify(wrong));
    assert.throws(
      () => decodeMapping(mutate(notes, "bundle-0.md", changedHeader), D02_PIN),
      /RELEASE_COORDINATES/u,
    );
  }
  assert.deepEqual(decodeMapping(notes, D02_PIN), original);
});
