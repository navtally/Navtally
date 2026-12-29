/**
 * CSV import limits are defined once, in bytes, and shared by the browser file
 * picker and the import API route. 8 MB is decimal here (8,000,000 bytes),
 * matching the previous character-count limit while removing the ambiguity
 * between characters and UTF-8 bytes.
 */
export const MAX_IMPORT_BYTES = 8_000_000;

/**
 * The JSON envelope around a CSV import is bounded by the worst case of
 * `JSON.stringify`, not by an average case: every control character in the
 * decoded content (0x00–0x1F) is serialized as a six-byte `\u00XX` escape, so
 * one decoded byte can become six envelope bytes. Quotes and backslashes expand
 * to two. A decoded content of exactly `MAX_IMPORT_BYTES` therefore needs at
 * most `6 × MAX_IMPORT_BYTES`, plus a small allowance for the `kind`/`mode`
 * fields, the surrounding braces and the Content-Length of the message.
 *
 * This is only a transport bound: the authoritative limit remains the decoded
 * content check against `MAX_IMPORT_BYTES` below, and `readJsonBody` still
 * counts the real stream so the request cannot be made unbounded.
 */
export const MAX_IMPORT_REQUEST_BYTES = MAX_IMPORT_BYTES * 6 + 65_536;

/** Body limit for the small JSON payloads used by trade and settings routes. */
export const MAX_JSON_BODY_BYTES = 1_000_000;

export function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Inclusive byte-limit check shared by the client and import route. */
export function isWithinByteLimit(value: string, limit: number): boolean {
  return utf8ByteLength(value) <= limit;
}
