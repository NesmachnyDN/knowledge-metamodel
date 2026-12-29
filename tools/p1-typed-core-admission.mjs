/** Public synthetic typed candidate only: no legacy routing or default profile. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { graphFindings, preservesKnownHistory, resolveOriginal } from "./p1-core-integrity.mjs";

const pin = (raw) => createHash("sha256").update(raw).digest("hex");
const schemas = {
  "typed-candidate": "151b2a83c33c20155b62b22bf190c00b638503037580064ddd3ce9a96112f1ec",
  "synthetic-profile": "b322b445942c137b624b819f628d153f0baef67b94d21ca28326d6c124439aa3",
};
function parseSchema(raw) {
  const schema = JSON.parse(raw);
  if (schema.$schema !== "https://json-schema.org/draft/2019-09/schema")
    throw Error("TYPED_SCHEMA_DIALECT_MISMATCH");
  return schema;
}

function strictRegistry(Ajv) {
  const ajv = new Ajv({ strict: true, allErrors: true, coerceTypes: false });
  for (const keyword of ["version", "metamodel_version"])
    ajv.addKeyword({ keyword, schemaType: "string" });
  return ajv;
}

function compile(Ajv, name) {
  const raw = readFileSync(
    new URL("../model/p1-typed-core/" + name + ".schema.json", import.meta.url),
  );
  if (pin(raw) !== schemas[name]) throw Error("TYPED_SCHEMA_PIN_MISMATCH");
  return strictRegistry(Ajv).compile(parseSchema(raw));
}

const SUPPORTED_MANIFEST_PINS = new Set([
  "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46",
  "d7f4d833d968709f571708a9a32d93557fe2889ea9d6c16dc4f8930edcabcd57",
  "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8",
  "c269c20bb47c5ddde2dedb3bff8e8ff28b338ccdb72c46b0fa7ed6ea6760cfc0",
]);

function snapshot(raw, limit) {
  if (!Buffer.isBuffer(raw) || raw.length > limit) throw Error("PACKAGE_BYTES_UNAVAILABLE");
  return Buffer.from(raw);
}

function verifiedPackage(bytes, trustedPin) {
  if (typeof trustedPin !== "string" || !/^[a-f0-9]{64}$/.test(trustedPin))
    throw Error("PACKAGE_TRUST_PIN_MISSING");
  const raw = snapshot(bytes.manifest, 64 * 1024);
  if (pin(raw) !== trustedPin) throw Error("PACKAGE_MANIFEST_DIGEST_MISMATCH");
  if (!SUPPORTED_MANIFEST_PINS.has(trustedPin)) throw Error("PACKAGE_MANIFEST_UNSUPPORTED");
  const manifest = JSON.parse(raw);
  const fields = ["typedCore", "syntheticProfile", "profileBase"];
  const members = fields.map((field, index) => {
    const member = snapshot(bytes[field], 1024 * 1024);
    if (pin(member) !== manifest.members[index].sha256)
      throw Error("PACKAGE_MEMBER_DIGEST_MISMATCH");
    return member;
  });
  return { manifest, members };
}

/** Consume an exact in-memory byte snapshot; the caller owns the disk admission boundary. */
export function configurePackageAdmission(
  Ajv,
  bytes,
  trustedManifestPin,
  trusted,
  withTrace = false,
) {
  const { manifest, members } = verifiedPackage(bytes, trustedManifestPin);
  const ajv = strictRegistry(Ajv);
  for (const raw of members.slice(0, 2)) ajv.addSchema(parseSchema(raw));
  const validateCandidate = ajv.getSchema(manifest.core.resource);
  const validateProfile = ajv.getSchema(manifest.profile.resource);
  if (typeof validateCandidate !== "function" || typeof validateProfile !== "function")
    throw Error("PACKAGE_SCHEMA_COMPILE_FAILED");
  return configureInlet(
    trusted,
    members[2],
    manifest.members[2].sha256,
    validateCandidate,
    validateProfile,
    manifest.members[0].sha256,
    withTrace,
  );
}

function declare(profile) {
  const index = {};
  for (const [group, field] of [
    ["types", "type_id"],
    ["properties", "property_id"],
    ["relations", "relation_type_id"],
  ]) {
    const known = new Map();
    for (const row of profile[group]) {
      const id = row[field];
      if (known.has(id))
        return {
          fault: isDeepStrictEqual(known.get(id), row) ? "PROFILE_DUPLICATE" : "PROFILE_CONFLICT",
        };
      known.set(id, row);
    }
    index[group] = known;
  }
  for (const row of index.properties.values())
    if (!index.types.has(row.owner_type_id)) return { fault: "PROFILE_TYPE_REFERENCE" };
  for (const row of index.relations.values())
    if (!index.types.has(row.domain_type_id) || !index.types.has(row.range_type_id))
      return { fault: "PROFILE_TYPE_REFERENCE" };
  return index;
}

function propertiesByRevision(rows) {
  const known = new Map();
  for (const { entity_revision_id, property_id, integer_value } of rows) {
    if (!known.has(entity_revision_id)) known.set(entity_revision_id, new Map());
    const fields = known.get(entity_revision_id);
    if (fields.has(property_id)) return null;
    fields.set(property_id, integer_value);
  }
  return known;
}

function instanceFinding(candidate, definitions) {
  const types = new Map(
    candidate.bundle.entity_revisions.map(({ revision_id, type_id }) => [revision_id, type_id]),
  );
  for (const kind of types.values()) if (!definitions.types.has(kind)) return "TYPE_UNDECLARED";
  for (const row of candidate.property_values) {
    if (!types.has(row.entity_revision_id)) return "PROPERTY_ENTITY_MISSING";
    const definition = definitions.properties.get(row.property_id);
    if (!definition) return "PROPERTY_UNDECLARED";
    if (definition.owner_type_id !== types.get(row.entity_revision_id))
      return "PROPERTY_OWNER_TYPE";
    if (definition.scalar_kind !== "integer" || !Number.isSafeInteger(row.integer_value))
      return "PROPERTY_SCALAR_KIND";
  }
  for (const row of candidate.bundle.claim_revisions) {
    const relation = definitions.relations.get(row.relation_type_id);
    if (!relation) return "RELATION_UNDECLARED";
    if (relation.domain_type_id !== types.get(row.subject_revision_id)) return "RELATION_DOMAIN";
    if (relation.range_type_id !== types.get(row.object_revision_id)) return "RELATION_RANGE";
  }
  return null;
}

function preservesTypedSample(candidate, supplied, trustedPrior) {
  // Compares only the known typed context, never derives typed history from legacy Core.
  const accepted = new Set(trustedPrior.bundle.entity_revisions.map((row) => row.revision_id));
  const prior = propertiesByRevision(trustedPrior.property_values);
  if (!prior) throw Error("INVALID_TRUSTED_TYPED_HISTORY");
  return candidate.bundle.entity_revisions.every(
    ({ revision_id }) =>
      !accepted.has(revision_id) ||
      isDeepStrictEqual(
        supplied.get(revision_id) ?? new Map(),
        prior.get(revision_id) ?? new Map(),
      ),
  );
}

function verifyProfile(profileBytes, expectedProfilePin, validateProfile) {
  if (
    typeof expectedProfilePin !== "string" ||
    expectedProfilePin.length !== 64 ||
    !/^[a-f0-9]+$/.test(expectedProfilePin)
  )
    return { fault: "PROFILE_PIN_MISSING" };
  if (!profileBytes) return { fault: "PROFILE_UNAVAILABLE" };
  if (pin(profileBytes) !== expectedProfilePin) return { fault: "PROFILE_DIGEST_MISMATCH" };
  let profile;
  try {
    profile = JSON.parse(profileBytes);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { fault: "PROFILE_STRUCTURE_REJECT" };
  }
  if (!validateProfile(profile)) return { fault: "PROFILE_STRUCTURE_REJECT" };
  return { profile };
}

function unsupportedEmbeddedRelease(candidate, supported) {
  const version = candidate?.bundle?.core_version;
  return typeof version === "string" && version !== supported;
}

/** Only the provisioning operator configures trusted values; the returned inlet takes no trust claims. */
export function configureSyntheticAdmission(Ajv, trusted) {
  return configureInlet(
    trusted,
    trusted.profileBytes == null ? null : Buffer.from(trusted.profileBytes),
    trusted.profilePin,
    compile(Ajv, "typed-candidate"),
    compile(Ajv, "synthetic-profile"),
    schemas["typed-candidate"],
  );
}

function configureInlet(
  trusted,
  profileBytes,
  expectedProfilePin,
  validateCandidate,
  validateProfile,
  schemaPin,
  withTrace = false,
) {
  const prior = structuredClone(trusted.prior);
  const originals = new Map([...trusted.originals].map(([id, raw]) => [id, Buffer.from(raw)]));
  const supported = validateCandidate.schema.$defs.TypedEmbeddedCore.properties.core_version.const;
  if (typeof supported !== "string") throw Error("TYPED_EMBEDDED_CORE_POLICY_MISSING");
  return (candidate, fragmentId) => {
    const layers = withTrace ? [] : null;
    const record = (stage, outcome = "PASS") => layers?.push({ stage, outcome });
    const finish = (status, excerpt = null, metadata = {}) => {
      const result = { status, excerpt, ...metadata };
      return withTrace ? { result, layers } : result;
    };
    const stop = (stage, status, outcome = "REJECT") => {
      record(stage, outcome);
      return finish(status);
    };
    const { profile, fault } = verifyProfile(profileBytes, expectedProfilePin, validateProfile);
    if (fault) return stop("profile-admission", fault);
    const definitions = declare(profile);
    if (definitions.fault) return stop("profile-admission", definitions.fault);
    record("profile-admission");
    // Identify the incompatible embedded release before touching any evidence or graph input.
    if (unsupportedEmbeddedRelease(candidate, supported))
      return stop("embedded-release-guard", "EMBEDDED_CORE_VERSION_UNSUPPORTED");
    record("embedded-release-guard");
    if (!validateCandidate(candidate)) return stop("structure", "TYPED_STRUCTURE_REJECT");
    record("structure");
    const bundle = candidate.bundle;
    if (graphFindings(bundle).length) return stop("graph", "CORE_GRAPH_REJECT");
    record("graph");
    const issue = instanceFinding(candidate, definitions);
    if (issue) return stop("typed-constraints", issue);
    const values = propertiesByRevision(candidate.property_values);
    if (!values) return stop("typed-constraints", "PROPERTY_VALUE_DUPLICATE");
    record("typed-constraints");
    if (!preservesKnownHistory(bundle, prior.bundle))
      return stop("core-history", "CORE_HISTORY_REJECT");
    record("core-history");
    if (!preservesTypedSample(candidate, values, prior))
      return stop("typed-history", "TYPED_HISTORY_REJECT");
    record("typed-history");
    const fragment = bundle.evidence_fragments.find((row) => row.fragment_id === fragmentId);
    if (!fragment) return stop("fragment-selection", "FRAGMENT_UNAVAILABLE", "UNAVAILABLE");
    record("fragment-selection");
    const result = resolveOriginal(bundle, originals, fragment);
    if (result.status === "UNAVAILABLE")
      return stop("original-resolution", "HISTORY_VALID_NO_EXCERPT", "UNAVAILABLE");
    if (result.status === "REJECT") return stop("original-resolution", "CORE_ORIGINAL_REJECT");
    record("original-resolution");
    return finish("ACCEPT_EXCERPT", result.excerpt, {
      profileId: profile.profile_id,
      profileSha256: expectedProfilePin,
      typedSchemaSha256: schemaPin,
    });
  };
}
