import assert from "node:assert/strict";
import { test } from "node:test";

import {
  graphFindings,
  preservesKnownHistory,
  resolveOriginal,
} from "../tools/p1-core-integrity.mjs";
import { fixture, mutate } from "./p1-core-vectors.mjs";

const base = fixture("candidate-positive");
const negatives = fixture("negative-cases");
const positives = fixture("positive-counterparts");

test("graph checks identify the designated invariant, not generic invalidity", () => {
  assert.deepEqual(graphFindings(base), []);
  for (const { id, patch } of negatives.filter(({ layer }) => layer === "integrity")) {
    assert.deepEqual(graphFindings(mutate(base, patch)), [id]);
  }
});

test("history recognizes mutations of existing IDs but permits fresh identities", () => {
  assert(preservesKnownHistory(base, base));
  for (const { id, patch } of negatives.filter(({ layer }) => layer === "historical-integrity")) {
    assert(!preservesKnownHistory(mutate(base, patch), base), id);
  }
  for (const { id, patch } of positives) {
    const candidate = mutate(base, patch);
    assert.deepEqual(graphFindings(candidate), [], id);
    assert(preservesKnownHistory(candidate, base), id);
  }
});

function freshOriginals() {
  return new Map(
    fixture("originals").map(({ source_revision_id, utf8 }) => [
      source_revision_id,
      Buffer.from(utf8),
    ]),
  );
}

test("original resolution rejects mismatches without rewriting history or fabricating an excerpt", () => {
  for (const fragment of base.evidence_fragments) {
    assert.equal(resolveOriginal(base, freshOriginals(), fragment).status, "ACCEPT");
  }
  for (const { id, patch } of negatives.filter(({ layer }) => layer.endsWith("resolution"))) {
    const candidate = mutate(base, patch);
    const originals = freshOriginals();
    const fragment = candidate.evidence_fragments.at(id === "I09" ? -1 : 0);
    const revision = fragment.source_revision_id;
    if (id === "I02") originals.set(revision, originals.get(base.source_revisions[1].revision_id));
    if (id === "I04") originals.delete(revision);
    if (id === "I04") assert(preservesKnownHistory(candidate, base));
    assert.deepEqual(
      resolveOriginal(candidate, originals, fragment),
      {
        status: id === "I04" ? "UNAVAILABLE" : "REJECT",
        excerpt: null,
      },
      id,
    );
  }
  const control = positives.find(({ id }) => id === "P-I09");
  const candidate = mutate(base, control.patch);
  assert.deepEqual(
    resolveOriginal(candidate, freshOriginals(), candidate.evidence_fragments.at(-1)),
    {
      status: "ACCEPT",
      excerpt: control.expected_excerpt,
    },
  );
});

test("resolver keeps BOM as content and never silently falls back to another source", () => {
  const candidate = structuredClone(base);
  const row = candidate.source_revisions[0];
  const fragment = candidate.evidence_fragments[0];
  delete row.sha256;
  const bytes = Buffer.from("\uFEFFtext");
  const originals = new Map([[row.revision_id, bytes]]);
  fragment.locator = { start: 0, end: bytes.length };
  assert.deepEqual(resolveOriginal(candidate, originals, fragment), {
    status: "ACCEPT",
    excerpt: "\uFEFFtext",
  });
  candidate.source_revisions.shift();
  assert.deepEqual(resolveOriginal(candidate, originals, fragment), {
    status: "REJECT",
    excerpt: null,
  });
});

test("old revision IDs cannot change record kind after the old row disappears", () => {
  const candidate = structuredClone(base);
  const oldEntity = candidate.entity_revisions.splice(1, 1)[0].revision_id;
  assert.equal(candidate.entity_revisions.length, 2);
  // Changes to the dependent claims use new revisions; the replacement object
  // is an existing immutable entity revision, not the rebound source ID.
  for (const claim of candidate.claim_revisions) {
    if (claim.subject_revision_id === oldEntity || claim.object_revision_id === oldEntity) {
      claim.revision_id += "-fresh";
      if (claim.subject_revision_id === oldEntity)
        claim.subject_revision_id = candidate.entity_revisions[0].revision_id;
      if (claim.object_revision_id === oldEntity)
        claim.object_revision_id = candidate.entity_revisions[0].revision_id;
    }
  }
  const added = {
    ...candidate.source_revisions[0],
    source_id: "urn:kmm:example:p1:independent-new-source",
    revision_id: oldEntity,
  };
  candidate.source_revisions.push(added);
  assert.deepEqual(graphFindings(candidate), []);
  assert(!preservesKnownHistory(candidate, base));
  added.revision_id = "urn:kmm:example:p1:independent-new-source-r1";
  assert.deepEqual(graphFindings(candidate), []);
  assert(preservesKnownHistory(candidate, base));
});

test("original resolution rejects every present malformed digest, but allows omission", () => {
  for (const { id, value } of fixture("digest-regressions")) {
    const candidate = mutate(base, [{ op: "replace", path: "/source_revisions/0/sha256", value }]);
    assert.deepEqual(
      resolveOriginal(candidate, freshOriginals(), candidate.evidence_fragments[0]),
      {
        status: "REJECT",
        excerpt: null,
      },
      id,
    );
  }
  const optional = mutate(base, [{ op: "remove", path: "/source_revisions/0/sha256" }]);
  assert.deepEqual(
    resolveOriginal(optional, freshOriginals(), optional.evidence_fragments[0]),
    resolveOriginal(base, freshOriginals(), base.evidence_fragments[0]),
  );
});
