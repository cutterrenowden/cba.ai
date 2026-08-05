/**
 * Canonical serialisation and content digests.
 *
 * The harness makes three claims that are worth nothing unless they can be
 * CHECKED rather than asserted:
 *
 *   "the same forecast was used"      -> forecast.inputsDigest
 *   "the same configuration was used" -> agentConfig.configDigest
 *   "this record came from that run"  -> preExecution.manifestDigest
 *
 * A field-by-field comparison at each call site would silently stop covering
 * whichever field was added last. A digest over the whole object cannot be
 * under-inclusive that way, so a configuration that gains a knob and does not
 * gain a comparison still fails the comparison.
 *
 * Pure and deterministic: object keys are sorted, so two structurally equal
 * objects digest identically whatever order they were built in, and no clock
 * or random source is read anywhere in this file or the directory around it.
 */
import { createHash } from "node:crypto";

/**
 * JSON with object keys sorted at every depth. Arrays keep their order —
 * array order is meaning, not formatting.
 *
 * `undefined` members of objects are dropped, which matches JSON.stringify
 * and matters here: a record that omits a field and a record that sets it to
 * undefined are the same record and must digest the same.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalise(value));
}

/**
 * The same key-sorted structure, un-serialised. Used by the store so a
 * committed record file has stable key order and a diff between two runs
 * shows what actually changed rather than how the object was built.
 */
export function canonicalValue(value: unknown): unknown {
  return canonicalise(value);
}

function canonicalise(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalise);
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const out: Record<string, unknown> = {};
    for (const [key, item] of entries) out[key] = canonicalise(item);
    return out;
  }
  return value;
}

/** Digest length. 32 hex characters is 128 bits — ample for equality. */
const DIGEST_LENGTH = 32;

export function digestOf(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value), "utf8").digest("hex").slice(0, DIGEST_LENGTH);
}
