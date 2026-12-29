/** D05 research-only reversible Properties subset; not a host adapter or validator. */
export const D02_PIN = "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46";
const LIMIT = 256;
const MAPPING_VERSION = "d05-research.1";
// These coordinates belong to the exact D02 manifest identified by D02_PIN.
const D02_CORE = {
  candidate_id: "urn:kmm:research:typed:candidate:0.1.0-typed-candidate.2",
  candidate_version: "0.1.0-typed-candidate.2",
  core_version: "0.1.0-candidate.1",
};
const kinds = {
  bundle: [
    "candidate_id",
    "candidate_version",
    "core_version",
    "entity_count",
    "source_count",
    "fragment_count",
    "claim_count",
    "property_count",
  ],
  entity: ["entity_id", "revision_id", "type_id", "label"],
  source: ["source_id", "revision_id", "sha256"],
  fragment: ["fragment_id", "source_revision_id", "locator_kind", "locator_start", "locator_end"],
  claim: [
    "claim_id",
    "revision_id",
    "subject_revision_id",
    "relation_type_id",
    "object_revision_id",
    "evidence_fragments",
    "evidence_stances",
  ],
  property: ["entity_revision_id", "property_id", "integer_value"],
};
const collections = {
  entity: "entity_revisions",
  source: "source_revisions",
  fragment: "evidence_fragments",
  claim: "claim_revisions",
};
const refs = {
  fragment: { source_revision_id: "source" },
  claim: {
    subject_revision_id: "entity",
    object_revision_id: "entity",
    evidence_fragments: "fragment",
  },
  property: { entity_revision_id: "entity" },
};
const integerFields = new Set([
  "ordinal",
  "locator_start",
  "locator_end",
  "integer_value",
  ...kinds.bundle.filter((field) => field.endsWith("_count")),
]);
const listFields = new Set(["evidence_fragments", "evidence_stances"]);
const metadata = ["kind", "ordinal", "package_sha256", "mapping_version"];

function requireMapping(ok, reason) {
  if (!ok) throw Error("MAPPING_" + reason);
}

function keys(value, expected) {
  requireMapping(
    value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).length === expected.length &&
      expected.every((k) => Object.hasOwn(value, k)),
    "FIELDS",
  );
}

function text(value) {
  return (
    typeof value === "string" &&
    value.length <= 4096 &&
    value.isWellFormed() &&
    !Array.from(value).some((c) => {
      const n = c.charCodeAt(0);
      return (
        n < 32 ||
        (n >= 127 && n <= 159) ||
        n === 0x2028 ||
        n === 0x2029 ||
        n === 0xfeff ||
        n === 0xfffe ||
        n === 0xffff
      );
    })
  );
}

function integer(value) {
  return Number.isSafeInteger(value) && !Object.is(value, -0);
}

function boundedList(value) {
  return (
    Array.isArray(value) &&
    value.length <= LIMIT &&
    Array.from({ length: value.length }, (_, i) => Object.hasOwn(value, i)).every(Boolean) &&
    Object.keys(value).length === value.length
  );
}

function validateFields(row) {
  requireMapping(Object.hasOwn(kinds, row.kind), "KIND");
  keys(row, [...metadata, ...kinds[row.kind]]);
  requireMapping(row.package_sha256 === D02_PIN, "PACKAGE");
  requireMapping(row.mapping_version === MAPPING_VERSION, "VERSION");
  for (const [k, v] of Object.entries(row)) {
    const valid = integerFields.has(k)
      ? integer(v)
      : listFields.has(k)
        ? boundedList(v) && v.every(text)
        : text(v);
    requireMapping(valid, "VALUE");
  }
  requireMapping(row.ordinal >= 0 && row.ordinal < LIMIT, "ORDINAL");
  if (row.kind === "bundle") {
    requireMapping(
      Object.entries(D02_CORE).every(([key, value]) => row[key] === value),
      "RELEASE_COORDINATES",
    );
  }
  if (row.kind === "claim") {
    requireMapping(row.evidence_fragments.length === row.evidence_stances.length, "EVIDENCE_PAIR");
    requireMapping(
      new Set(row.evidence_fragments).size === row.evidence_fragments.length,
      "DUPLICATE_REFERENCE",
    );
  }
}

function flatten(kind, item) {
  if (kind === "fragment") {
    keys(item, ["fragment_id", "source_revision_id", "locator"]);
    const { locator, ...fields } = item;
    keys(locator, ["kind", "start", "end"]);
    return {
      ...fields,
      locator_kind: locator.kind,
      locator_start: locator.start,
      locator_end: locator.end,
    };
  }
  if (kind === "claim") {
    const { evidence, ...fields } = item;
    keys(
      fields,
      kinds.claim.filter((k) => !listFields.has(k)),
    );
    requireMapping(boundedList(evidence), "EVIDENCE");
    for (const association of evidence) keys(association, ["fragment_id", "stance"]);
    return {
      ...fields,
      evidence_fragments: evidence.map((e) => e.fragment_id),
      evidence_stances: evidence.map((e) => e.stance),
    };
  }
  keys(item, kinds[kind]);
  return { ...item };
}

function unflatten(kind, fields) {
  if (kind === "fragment") {
    const { locator_kind, locator_start, locator_end, ...rest } = fields;
    return { ...rest, locator: { kind: locator_kind, start: locator_start, end: locator_end } };
  }
  if (kind === "claim") {
    const { evidence_fragments, evidence_stances, ...rest } = fields;
    return {
      ...rest,
      evidence: evidence_fragments.map((fragment_id, i) => ({
        fragment_id,
        stance: evidence_stances[i],
      })),
    };
  }
  return fields;
}

function fromCandidate(candidate) {
  keys(candidate, ["candidate_id", "candidate_version", "bundle", "property_values"]);
  const { candidate_id, candidate_version, bundle, property_values } = candidate;
  keys(bundle, ["core_version", ...Object.values(collections)]);
  const rows = new Map();
  function add(kind, ordinal, item) {
    requireMapping(rows.size < LIMIT, "SIZE");
    const row = {
      kind,
      ordinal,
      package_sha256: D02_PIN,
      mapping_version: MAPPING_VERSION,
      ...flatten(kind, item),
    };
    validateFields(row);
    rows.set(kind + "-" + ordinal + ".md", row);
  }
  const lists = Object.fromEntries([
    ...Object.entries(collections).map(([kind, field]) => [kind, bundle[field]]),
    ["property", property_values],
  ]);
  const counts = {};
  for (const [kind, list] of Object.entries(lists)) {
    requireMapping(boundedList(list), "COLLECTION");
    counts[kind + "_count"] = list.length;
  }
  add("bundle", 0, {
    candidate_id,
    candidate_version,
    core_version: bundle.core_version,
    ...counts,
  });
  for (const [kind, list] of Object.entries(lists)) list.forEach((value, i) => add(kind, i, value));
  return rows;
}

function id(row) {
  return row.kind === "fragment" ? row.fragment_id : row.revision_id;
}

function identityKey(kind, value) {
  return (kind === "fragment" ? "fragment:" : "revision:") + value;
}

function identities(rows) {
  const found = new Map();
  const positions = new Set();
  for (const [path, row] of rows) {
    const position = row.kind + ":" + row.ordinal;
    requireMapping(!positions.has(position), "DUPLICATE_ORDINAL");
    positions.add(position);
    if (!Object.hasOwn(row, "revision_id") && row.kind !== "fragment") continue;
    const key = identityKey(row.kind, id(row));
    requireMapping(!found.has(key), "DUPLICATE_ID");
    found.set(key, { path, kind: row.kind });
  }
  return found;
}

function uniqueProperties(rows) {
  const keys = new Set();
  for (const row of rows.values()) {
    if (row.kind !== "property") continue;
    const key = JSON.stringify([row.entity_revision_id, row.property_id]);
    requireMapping(!keys.has(key), "DUPLICATE_PROPERTY");
    keys.add(key);
  }
}

function convertReferences(row, convert) {
  const result = { ...row };
  for (const [name, kind] of Object.entries(refs[row.kind] ?? {})) {
    const value = row[name];
    result[name] = Array.isArray(value) ? value.map((v) => convert(v, kind)) : convert(value, kind);
  }
  return result;
}

function render(row) {
  const lines = [...metadata, ...kinds[row.kind]].map((k) => k + ": " + JSON.stringify(row[k]));
  const result = "---\n" + lines.join("\n") + "\n---\n";
  requireMapping(result.length <= 32768, "NOTE_SIZE");
  return result;
}

function validPath(path) {
  return (
    typeof path === "string" &&
    path.length <= 240 &&
    /^(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.md$/u.test(path)
  );
}

function parse(note) {
  requireMapping(typeof note === "string" && note.length <= 32768, "NOTE_SIZE");
  requireMapping(note.startsWith("---\n") && note.endsWith("\n---\n"), "SYNTAX");
  const row = Object.create(null);
  for (const line of note.slice(4, -5).split("\n")) {
    const match = /^([a-z][a-z0-9_]*): (.+)$/u.exec(line);
    requireMapping(match && !Object.hasOwn(row, match[1]), "SYNTAX_OR_DUPLICATE_KEY");
    const value = JSON.parse(match[2]);
    requireMapping(JSON.stringify(value) === match[2], "SYNTAX");
    row[match[1]] = value;
  }
  validateFields(row);
  return row;
}

/** Pure research mapping of an already admitted candidate, with no writes. */
export function encodeMapping(candidate, pin) {
  requireMapping(pin === D02_PIN, "PACKAGE");
  const rows = fromCandidate(candidate);
  const index = identities(rows);
  uniqueProperties(rows);
  const link = (value, kind) => {
    const target = index.get(identityKey(kind, value));
    requireMapping(target?.kind === kind, "DANGLING_OR_WRONG_LINK");
    return "[[" + target.path.slice(0, -3) + "]]";
  };
  return new Map([...rows].map(([path, row]) => [path, render(convertReferences(row, link))]));
}

function toCandidate(rows) {
  function collection(kind) {
    const list = [...rows.values()]
      .filter((row) => row.kind === kind)
      .sort((a, b) => a.ordinal - b.ordinal);
    return list.map(
      ({ kind: _kind, ordinal, package_sha256: _pin, mapping_version: _version, ...fields }, i) => {
        requireMapping(ordinal === i, "ORDINAL_GAP");
        return unflatten(kind, fields);
      },
    );
  }
  const header = collection("bundle");
  requireMapping(header.length === 1, "BUNDLE");
  const { candidate_id, candidate_version, core_version } = header[0];
  const bundle = { core_version };
  function counted(kind) {
    const values = collection(kind);
    requireMapping(header[0][kind + "_count"] === values.length, "COLLECTION_COUNT");
    return values;
  }
  for (const [kind, field] of Object.entries(collections)) bundle[field] = counted(kind);
  return { candidate_id, candidate_version, bundle, property_values: counted("property") };
}

/** Decode the narrow subset only. Caller still runs canonical admission. */
export function decodeMapping(notes, pin) {
  requireMapping(pin === D02_PIN, "PACKAGE");
  requireMapping(notes instanceof Map && notes.size > 0 && notes.size <= LIMIT, "SIZE");
  const rows = new Map();
  const names = new Set();
  for (const [path, note] of notes) {
    requireMapping(validPath(path), "PATH");
    const folded = path.toLowerCase();
    requireMapping(!names.has(folded), "AMBIGUOUS_PATH");
    names.add(folded);
    rows.set(path, parse(note));
  }
  identities(rows);
  const resolve = (link, kind) => {
    requireMapping(/^\[\[.+\]\]$/u.test(link), "LINK_SYNTAX");
    const path = link.slice(2, -2) + ".md";
    const target = rows.get(path);
    requireMapping(validPath(path) && target?.kind === kind, "DANGLING_OR_WRONG_LINK");
    return id(target);
  };
  const decoded = new Map([...rows].map(([path, row]) => [path, convertReferences(row, resolve)]));
  uniqueProperties(decoded);
  return toCandidate(decoded);
}
