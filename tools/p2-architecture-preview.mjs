/** D06/D07 synthetic research only: explicit forward preview, not package replacement or apply. */
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { configurePackageAdmission } from "./p1-typed-core-admission.mjs";

// Independent fixed trust coordinates for this one approved research pair, not a compatibility grant.
const SOURCE_PIN = "5c16afc1249f1518020c5efcb99c4f0b8484e8b23213dd9b1df0a4dc3e8d00b8";
const TARGET_PIN = "fcaff9ee43a7e9c690a6c2779687b0d99b9bb5bc97f3652968e19f8fce1acf46";
const SOURCE_VERSION = "0.1.0-typed-candidate.1";
const TARGET_VERSION = "0.1.0-typed-candidate.2";
const candidateId = (version) => "urn:kmm:research:typed:candidate:" + version;
const reject = (reason) => ({ status: "REJECT", reason, staged: null });
const digest = (raw) => createHash("sha256").update(raw).digest("hex");

function snapshot(raw) {
  if (!Buffer.isBuffer(raw) || raw.length === 0 || raw.length > 1024 * 1024)
    throw Error("PREVIEW_INPUT_UNAVAILABLE");
  return Buffer.from(raw);
}

function parse(raw, formatted = false) {
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw);
  const candidate = JSON.parse(text);
  // Only JSON formatting whitespace outside quoted strings may be discarded.
  // Comparing the complete token representation rejects duplicate members at
  // any depth, noncanonical escapes/numbers and other lossy interpretations.
  const tokens = formatted
    ? text.replace(/"(?:[^"\\]|\\.)*"|[ \t\r\n]+/gu, (part) => (part.startsWith('"') ? part : ""))
    : text;
  if (tokens !== JSON.stringify(candidate)) throw Error("PREVIEW_NONCANONICAL_JSON");
  return candidate;
}

function coordinates(candidate, version) {
  return (
    candidate !== null &&
    typeof candidate === "object" &&
    candidate.candidate_version === version &&
    candidate.candidate_id === candidateId(version) &&
    candidate.bundle?.core_version === "0.1.0-candidate.1"
  );
}

function admit(Ajv, bytes, pin, trusted, candidate, fragmentId) {
  try {
    return configurePackageAdmission(Ajv, bytes, pin, trusted)(candidate, fragmentId);
  } catch {
    // Refuse malformed/unknown/tampered package or unavailable validator.
    return null;
  }
}

function pinnedOriginal(bytes, pin) {
  try {
    const raw = snapshot(bytes);
    if (digest(raw) !== pin) return reject("ORIGINAL_PIN");
    return { candidate: parse(raw, true) };
  } catch {
    return reject("ORIGINAL_BYTES");
  }
}

function stagedCandidate(expected, bytes) {
  if (bytes === undefined) return structuredClone(expected);
  const raw = snapshot(bytes);
  return parse(raw);
}

/**
 * The caller supplies both exact package snapshots and an independently trusted
 * original digest; the witness never resolves versions, paths or "latest".
 * An optional canonical staged byte snapshot exercises target/identity refusal.
 * Only an in-memory proposal is returned; the caller owns any later authorization.
 */
export function previewArchitecturePair(Ajv, request) {
  if (!request || request.sourcePin !== SOURCE_PIN || request.targetPin !== TARGET_PIN)
    return reject("DIRECTION_OR_PIN");
  const { sourcePin, targetPin, originalPin, fragmentId } = request;
  const input = pinnedOriginal(request.originalBytes, originalPin);
  if (input.status === "REJECT") return input;
  const original = input.candidate;
  if (!coordinates(original, SOURCE_VERSION)) return reject("SOURCE_RELEASE");
  const source = admit(
    Ajv,
    request.sourcePackage,
    sourcePin,
    request.sourceTrusted,
    original,
    fragmentId,
  );
  if (source?.status !== "ACCEPT_EXCERPT") return reject("SOURCE_ADMISSION");

  // Source was admitted before staging. The only approved change is to the
  // typed candidate release envelope, not semantic/revision identity or evidence.
  const expected = structuredClone(original);
  expected.candidate_version = TARGET_VERSION;
  expected.candidate_id = candidateId(TARGET_VERSION);
  let staged;
  try {
    staged = stagedCandidate(expected, request.stagedBytes);
  } catch {
    return reject("STAGED_BYTES");
  }
  if (!coordinates(staged, TARGET_VERSION)) return reject("TARGET_RELEASE");
  const target = admit(
    Ajv,
    request.targetPackage,
    targetPin,
    request.targetTrusted,
    staged,
    fragmentId,
  );
  if (target?.status !== "ACCEPT_EXCERPT") return reject("TARGET_ADMISSION");
  if (!isDeepStrictEqual(staged, expected) || source.excerpt !== target.excerpt)
    return reject("SEMANTIC_OR_ORIGINAL_CHANGE");
  return { status: "PREVIEW_ACCEPT", sourcePin, targetPin, originalPin, staged };
}
