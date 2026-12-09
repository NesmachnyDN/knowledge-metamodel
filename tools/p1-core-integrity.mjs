import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

const records = [
  ["entity_revisions", "revision_id"],
  ["source_revisions", "revision_id"],
  ["claim_revisions", "revision_id"],
  ["evidence_fragments", "fragment_id"],
];

function indexRevisions(bundle, group, field) {
  return new Set(bundle[group].map((row) => row[field]));
}

/** Apply only to structurally valid candidates, before any lossy graph projection. */
export function graphFindings(bundle) {
  const [entities, sources, claims, fragments] = records.map(([group, field]) =>
    indexRevisions(bundle, group, field),
  );
  const uniqueRevisions = new Set([...entities, ...sources, ...claims]);
  const duplicateRevision =
    uniqueRevisions.size !==
    bundle.entity_revisions.length + bundle.source_revisions.length + bundle.claim_revisions.length;
  const checks = [
    duplicateRevision,
    fragments.size !== bundle.evidence_fragments.length,
    bundle.evidence_fragments.some((row) => !sources.has(row.source_revision_id)),
    bundle.claim_revisions.some(
      (row) => !entities.has(row.subject_revision_id) || !entities.has(row.object_revision_id),
    ),
    bundle.claim_revisions.some((row) =>
      row.evidence.some((edge) => !fragments.has(edge.fragment_id)),
    ),
    bundle.claim_revisions.some(
      (row) => new Set(row.evidence.map((edge) => edge.fragment_id)).size !== row.evidence.length,
    ),
    bundle.evidence_fragments.some(({ locator }) => locator.start >= locator.end),
  ];
  return checks.flatMap((failed, index) => (failed ? [`G0${index + 1}`] : []));
}

function canonicalRecord(row) {
  if (!Object.hasOwn(row, "evidence")) return row;
  const evidence = [...row.evidence].sort((a, b) => a.fragment_id.localeCompare(b.fragment_id));
  return { ...row, evidence };
}

function historicalBindings(bundle, groups) {
  return groups.flatMap(([group, field]) =>
    bundle[group].map((row) => [row[field], { group, record: canonicalRecord(row) }]),
  );
}

function preservesBindings(bundle, prior, groups) {
  const known = new Map(historicalBindings(prior, groups));
  return historicalBindings(bundle, groups).every(
    ([id, binding]) => !known.has(id) || isDeepStrictEqual(known.get(id), binding),
  );
}

/** A trusted prior snapshot is required. Omission does not establish lifecycle state. */
export function preservesKnownHistory(bundle, prior) {
  // Revision IDs share a cross-kind namespace; fragment IDs have their own.
  return (
    preservesBindings(bundle, prior, records.slice(0, -1)) &&
    preservesBindings(bundle, prior, records.slice(-1))
  );
}

/** Resolve by exact revision against caller-supplied trusted bytes; no I/O or latest fallback. */
export function resolveOriginal(bundle, originals, fragment) {
  const raw = originals.get(fragment.source_revision_id);
  if (!raw) return { status: "UNAVAILABLE", excerpt: null };
  const source = bundle.source_revisions.find(
    (row) => row.revision_id === fragment.source_revision_id,
  );
  const { start, end } = fragment.locator;
  if (
    !source ||
    (Object.hasOwn(source, "sha256") &&
      createHash("sha256").update(raw).digest("hex") !== source.sha256) ||
    start < 0 ||
    start >= end ||
    end > raw.length
  ) {
    return { status: "REJECT", excerpt: null };
  }
  const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  try {
    utf8.decode(raw.subarray(0, start));
    return { status: "ACCEPT", excerpt: utf8.decode(raw.subarray(start, end)) };
  } catch {
    return { status: "REJECT", excerpt: null };
  }
}
