import {
  MAX_JSON_BODY_BYTES,
  utf8ByteLength,
} from "@/lib/import-limits";

/**
 * Request boundary for the local journal API.
 *
 * Navtally is a single-user, local-first application. It has no accounts and no
 * cloud service, so the security boundary is the local HTTP origin: only
 * requests addressed to a loopback host may read or mutate the journal, and
 * browser mutations must come from that same origin.
 *
 * The policy is deliberately simple and layered:
 *  · Host must be a loopback name (blocks DNS-rebinding hostnames);
 *  · a browser Origin, when present, must match the request scheme, host and
 *    port exactly;
 *  · Sec-Fetch-Site, when present, may only be `same-origin` or `none`;
 *  · mutations with a body must be declared as `application/json`.
 *
 * Forwarded headers (`X-Forwarded-Host`, `X-Forwarded-For`, ...) are ignored
 * because they are attacker-controlled when no trusted proxy is configured.
 *
 * Non-browser clients (curl, scripts, tests) are supported by the same local
 * request policy: they must still address a loopback Host and, when sending a
 * body, use `application/json`. They simply omit Origin and Sec-Fetch-Site.
 */

const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

export const HOST_REJECTED_MESSAGE = "Request host is not allowed.";
export const ORIGIN_REJECTED_MESSAGE = "Cross-origin requests are not allowed.";
export const FETCH_SITE_REJECTED_MESSAGE =
  "Cross-site requests are not allowed.";
export const CONTENT_TYPE_REJECTED_MESSAGE =
  "Content-Type must be application/json.";
export const BODY_TOO_LARGE_MESSAGE = "Request body is too large.";
export const BODY_INVALID_MESSAGE = "Request body must be valid JSON.";

function reject(status: number, error: string): Response {
  return Response.json({ error }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function stripBrackets(hostname: string): string {
  return hostname.replace(/^\[/, "").replace(/\]$/, "").toLowerCase();
}

export interface HostAuthority {
  hostname: string;
  /** Explicit Host-header port, or null when the header omits one. */
  port: string | null;
}

/**
 * Parse the Host header into a loopback-checkable authority. The port is kept so
 * the origin check can distinguish another local app on a different port.
 */
export function requestHost(request: Request): HostAuthority | null {
  const header = request.headers.get("host");
  if (header === null) return null;
  const value = header.trim().toLowerCase();
  if (value === "") return null;

  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end === -1) return null;
    const remainder = value.slice(end + 1);
    if (remainder !== "" && !/^:\d{1,5}$/.test(remainder)) return null;
    return {
      hostname: value.slice(1, end),
      port: remainder === "" ? null : remainder.slice(1),
    };
  }

  const colon = value.lastIndexOf(":");
  if (colon !== -1) {
    const port = value.slice(colon + 1);
    if (!/^\d{1,5}$/.test(port)) return null;
    return { hostname: value.slice(0, colon), port };
  }
  return { hostname: value, port: null };
}

export function requestHostname(request: Request): string | null {
  return requestHost(request)?.hostname ?? null;
}

export function isLoopbackHostname(hostname: string | null): boolean {
  return hostname !== null && LOOPBACK_HOSTNAMES.has(hostname);
}

function defaultPort(protocol: string): string {
  return protocol === "https:" ? "443" : "80";
}

/**
 * The scheme the request was actually served over. Derived from the request URL
 * only; forwarded headers such as `X-Forwarded-Proto` are attacker-controlled
 * without a trusted proxy and are deliberately never consulted.
 */
export function requestScheme(request: Request): string {
  try {
    return new URL(request.url).protocol;
  } catch {
    return "http:";
  }
}

/**
 * A browser Origin must be a loopback origin whose scheme, hostname and port
 * match the request exactly. `Origin: null` (sandboxed frames, file URLs) is a
 * cross-origin mutation and is rejected.
 */
export function isAllowedOrigin(
  origin: string | null,
  host: HostAuthority | null,
  scheme: string,
): boolean {
  if (origin === null) return true;
  if (origin === "null" || host === null) return false;
  if (!isLoopbackHostname(host.hostname)) return false;

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  // The scheme must be the one this server is actually serving. An https origin
  // against an http loopback listener (or the reverse) is a different origin and
  // is rejected before any mutation.
  if (url.protocol !== scheme) return false;
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (stripBrackets(url.hostname) !== host.hostname) return false;

  const originPort = url.port === "" ? defaultPort(url.protocol) : url.port;
  const hostPort =
    host.port === null ? defaultPort(url.protocol) : host.port;
  return originPort === hostPort;
}

export function isAllowedFetchSite(site: string | null): boolean {
  if (site === null) return true;
  return site === "same-origin" || site === "none";
}

export function isJsonContentType(value: string | null): boolean {
  if (value === null) return false;
  const mediaType = value.split(";")[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

export interface ApiGuardOptions {
  /** Mutating methods (POST/PUT/DELETE) receive origin and fetch-metadata checks. */
  mutation: boolean;
  /** Whether the method carries a JSON body that requires the JSON media type. */
  json?: boolean;
}

/**
 * Shared guard for every API route. Returns a ready-to-send rejection response,
 * or null when the request may continue to validation and persistence.
 */
export function guardApiRequest(
  request: Request,
  options: ApiGuardOptions,
): Response | null {
  const host = requestHost(request);
  if (!host || !isLoopbackHostname(host.hostname)) {
    return reject(403, HOST_REJECTED_MESSAGE);
  }
  if (!options.mutation) return null;

  if (!isAllowedOrigin(request.headers.get("origin"), host, requestScheme(request))) {
    return reject(403, ORIGIN_REJECTED_MESSAGE);
  }
  if (!isAllowedFetchSite(request.headers.get("sec-fetch-site"))) {
    return reject(403, FETCH_SITE_REJECTED_MESSAGE);
  }
  if (options.json && !isJsonContentType(request.headers.get("content-type"))) {
    return reject(415, CONTENT_TYPE_REJECTED_MESSAGE);
  }
  return null;
}

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; response: Response };

/**
 * Read and parse a JSON body while enforcing a byte limit on the actual stream.
 * Content-Length is checked first when present, but never trusted on its own:
 * the stream is counted as it is consumed and reading stops at the limit, so an
 * oversized or lying request is rejected before it can be parsed or applied.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<JsonBodyResult> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const trimmed = declared.trim();
    if (!/^\d+$/.test(trimmed)) {
      return { ok: false, response: reject(400, BODY_INVALID_MESSAGE) };
    }
    if (Number(trimmed) > maxBytes) {
      return { ok: false, response: reject(413, BODY_TOO_LARGE_MESSAGE) };
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, response: reject(400, BODY_INVALID_MESSAGE) };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, response: reject(413, BODY_TOO_LARGE_MESSAGE) };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, response: reject(400, BODY_INVALID_MESSAGE) };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder("utf-8").decode(bytes);
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: reject(400, BODY_INVALID_MESSAGE) };
  }
}

/** Byte length helper shared with the client-side file check. */
export function bodyByteLength(value: string): number {
  return utf8ByteLength(value);
}
