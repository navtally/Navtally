import assert from "node:assert/strict";
import test from "node:test";

import {
  guardApiRequest,
  isAllowedFetchSite,
  isAllowedOrigin,
  isJsonContentType,
  readJsonBody,
  requestHostname,
} from "../lib/api-security";
import { buildTradeView } from "../lib/analytics";
import {
  buildBackup,
  CSV_VERSION_COLUMN,
  escapeSpreadsheetText,
  isSpreadsheetFormula,
  parseBackup,
  parseTradesCsv,
  restoreSpreadsheetText,
  tradesToCsv,
} from "../lib/csv";
import {
  isWithinByteLimit,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_REQUEST_BYTES,
  utf8ByteLength,
} from "../lib/import-limits";
import type { JournalSettings, TradeRecord } from "../lib/types";

function request(
  init: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    url?: string;
  } = {},
): Request {
  const { method = "GET", headers = {}, body, url = "http://localhost:3100/api/trades" } =
    init;
  return new Request(url, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : body,
  });
}

const localHeaders = {
  host: "localhost:3100",
  origin: "http://localhost:3100",
  "content-type": "application/json",
  "sec-fetch-site": "same-origin",
};

test("loopback Host values are accepted for the local API", () => {
  for (const host of ["localhost:3100", "127.0.0.1:3100", "[::1]:3100", "localhost"]) {
    assert.equal(
      requestHostname(request({ headers: { host } })),
      host.includes("::1") ? "::1" : host.split(":")[0],
    );
    assert.equal(
      guardApiRequest(request({ headers: { host } }), { mutation: false }),
      null,
    );
  }
});

test("non-loopback and missing Host values are rejected", () => {
  for (const host of [
    "evil.example",
    "evil.example:3100",
    "evil.localhost",
    "localhost.evil.example",
    "192.168.1.10:3100",
    "127.0.0.1.evil.example",
    "localhost:notaport",
  ]) {
    const blocked = guardApiRequest(request({ headers: { host } }), {
      mutation: false,
    });
    assert.ok(blocked, `expected Host ${host} to be rejected`);
    assert.equal(blocked.status, 403);
  }

  const missing = guardApiRequest(request(), { mutation: false });
  assert.ok(missing);
  assert.equal(missing.status, 403);
});

test("forwarded headers are not trusted for Host validation", () => {
  const allowed = guardApiRequest(
    request({ headers: { host: "localhost:3100", "x-forwarded-host": "evil.example" } }),
    { mutation: false },
  );
  assert.equal(allowed, null);

  const blocked = guardApiRequest(
    request({ headers: { host: "evil.example", "x-forwarded-host": "localhost" } }),
    { mutation: false },
  );
  assert.ok(blocked);
  assert.equal(blocked.status, 403);
});

test("same-origin local mutations are allowed", () => {
  const blocked = guardApiRequest(
    request({ method: "POST", headers: localHeaders, body: "{}" }),
    { mutation: true, json: true },
  );
  assert.equal(blocked, null);
});

test("non-browser local clients are allowed without Origin or Sec-Fetch-Site", () => {
  const blocked = guardApiRequest(
    request({
      method: "POST",
      headers: { host: "127.0.0.1:3100", "content-type": "application/json" },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.equal(blocked, null);
});

test("cross-origin and mismatched localhost origins are rejected", () => {
  assert.equal(
    isAllowedOrigin("http://localhost:3100", { hostname: "localhost", port: "3100" }, "http:"),
    true,
  );
  // Same host and port but a different scheme is a different origin.
  assert.equal(
    isAllowedOrigin("https://localhost:3100", {
      hostname: "localhost",
      port: "3100",
    }, "http:"),
    false,
  );
  assert.equal(
    isAllowedOrigin("https://localhost:3100", {
      hostname: "localhost",
      port: "3100",
    }, "https:"),
    true,
  );
  assert.equal(
    isAllowedOrigin("http://127.0.0.1:3100", {
      hostname: "127.0.0.1",
      port: "3100",
    }, "http:"),
    true,
  );
  assert.equal(
    isAllowedOrigin("http://127.0.0.1:3100", {
      hostname: "localhost",
      port: "3100",
    }, "http:"),
    false,
  );
  // Another local app on a different port is a different origin.
  assert.equal(
    isAllowedOrigin("http://localhost:3000", {
      hostname: "localhost",
      port: "3100",
    }, "http:"),
    false,
  );
  assert.equal(
    isAllowedOrigin("http://localhost", { hostname: "localhost", port: null }, "http:"),
    true,
  );
  assert.equal(
    isAllowedOrigin("http://localhost:3100", {
      hostname: "localhost",
      port: null,
    }, "http:"),
    false,
  );
  assert.equal(
    isAllowedOrigin("https://evil.example", {
      hostname: "localhost",
      port: "3100",
    }, "http:"),
    false,
  );
  assert.equal(
    isAllowedOrigin("null", { hostname: "localhost", port: "3100" }, "http:"),
    false,
  );
  assert.equal(
    isAllowedOrigin("not a url", { hostname: "localhost", port: "3100" }, "http:"),
    false,
  );

  const blocked = guardApiRequest(
    request({
      method: "POST",
      headers: { ...localHeaders, origin: "https://evil.example" },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(blocked);
  assert.equal(blocked.status, 403);
});

test("a mismatched origin scheme is rejected before mutation", () => {
  // http listener, https origin: same host and port, different origin.
  const blocked = guardApiRequest(
    request({
      method: "POST",
      headers: { ...localHeaders, origin: "https://localhost:3100" },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(blocked);
  assert.equal(blocked.status, 403);

  // The matching http origin is still allowed.
  assert.equal(
    guardApiRequest(
      request({ method: "POST", headers: localHeaders, body: "{}" }),
      { mutation: true, json: true },
    ),
    null,
  );
});

test("forwarded headers cannot widen the origin policy", () => {
  const schemeSpoof = guardApiRequest(
    request({
      method: "POST",
      headers: {
        ...localHeaders,
        origin: "https://localhost:3100",
        "x-forwarded-proto": "https",
      },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(schemeSpoof);
  assert.equal(schemeSpoof.status, 403);

  const hostSpoof = guardApiRequest(
    request({
      method: "POST",
      headers: {
        host: "localhost:3100",
        origin: "http://evil.example",
        "content-type": "application/json",
        "x-forwarded-host": "evil.example",
      },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(hostSpoof);
  assert.equal(hostSpoof.status, 403);
});

test("cross-site fetch metadata is rejected for mutations", () => {
  assert.equal(isAllowedFetchSite(null), true);
  assert.equal(isAllowedFetchSite("same-origin"), true);
  assert.equal(isAllowedFetchSite("none"), true);
  assert.equal(isAllowedFetchSite("same-site"), false);
  assert.equal(isAllowedFetchSite("cross-site"), false);

  const blocked = guardApiRequest(
    request({
      method: "POST",
      headers: { ...localHeaders, "sec-fetch-site": "cross-site" },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(blocked);
  assert.equal(blocked.status, 403);
});

test("mutations with a body require a JSON content type", () => {
  assert.equal(isJsonContentType("application/json"), true);
  assert.equal(isJsonContentType("application/json; charset=utf-8"), true);
  assert.equal(isJsonContentType("Application/JSON"), true);
  assert.equal(isJsonContentType("text/plain"), false);
  assert.equal(isJsonContentType("application/json-patch+json"), false);
  assert.equal(isJsonContentType(null), false);

  const blocked = guardApiRequest(
    request({
      method: "POST",
      headers: { ...localHeaders, "content-type": "text/plain" },
      body: "{}",
    }),
    { mutation: true, json: true },
  );
  assert.ok(blocked);
  assert.equal(blocked.status, 415);
});

test("bodyless mutations such as DELETE do not require a content type", () => {
  const blocked = guardApiRequest(
    request({
      method: "DELETE",
      headers: {
        host: "localhost:3100",
        origin: "http://localhost:3100",
        "sec-fetch-site": "same-origin",
      },
    }),
    { mutation: true },
  );
  assert.equal(blocked, null);
});

test("readJsonBody parses valid JSON within the byte limit", async () => {
  const ok = await readJsonBody(
    request({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: '{"a":1234}',
    }),
    10,
  );
  assert.equal(ok.ok, true);
  if (ok.ok) assert.deepEqual(ok.value, { a: 1234 });
});

test("readJsonBody enforces an inclusive byte boundary", async () => {
  const atLimit = await readJsonBody(
    request({ method: "POST", body: '{"a":1234}' }),
    10,
  );
  assert.equal(atLimit.ok, true);

  const overLimit = await readJsonBody(
    request({ method: "POST", body: '{"a":12345}' }),
    10,
  );
  assert.equal(overLimit.ok, false);
  if (!overLimit.ok) assert.equal(overLimit.response.status, 413);
});

test("readJsonBody rejects oversized streams even when Content-Length lies", async () => {
  const lying = await readJsonBody(
    request({
      method: "POST",
      headers: { "content-length": "2" },
      body: '{"a":12345}',
    }),
    10,
  );
  assert.equal(lying.ok, false);
  if (!lying.ok) assert.equal(lying.response.status, 413);
});

test("readJsonBody rejects malformed JSON and malformed Content-Length", async () => {
  const malformed = await readJsonBody(
    request({ method: "POST", body: '{"a":' }),
  );
  assert.equal(malformed.ok, false);
  if (!malformed.ok) assert.equal(malformed.response.status, 400);

  const badLength = await readJsonBody(
    request({
      method: "POST",
      headers: { "content-length": "abc" },
      body: "{}",
    }),
  );
  assert.equal(badLength.ok, false);
  if (!badLength.ok) assert.equal(badLength.response.status, 400);
});

test("import limits are byte-based and inclusive", () => {
  assert.equal(utf8ByteLength("abcd"), 4);
  assert.equal(utf8ByteLength("é"), 2);
  assert.equal(utf8ByteLength("₮"), 3);
  assert.equal(isWithinByteLimit("abcd", 4), true);
  assert.equal(isWithinByteLimit("abcde", 4), false);
  assert.equal(isWithinByteLimit("é", 2), true);
  assert.equal(isWithinByteLimit("é", 1), false);
  assert.equal(MAX_IMPORT_BYTES, 8_000_000);
});

test("the JSON envelope covers the six-byte worst case of JSON.stringify", () => {
  // Every control character is serialized as a six-byte \u00XX escape, so the
  // envelope bound must allow 6 bytes per decoded byte, not 2.
  const worstCase = "\u0000".repeat(100_000);
  assert.equal(utf8ByteLength(worstCase), 100_000);
  const envelope = JSON.stringify({ kind: "csv", content: worstCase, mode: "append" });
  assert.equal(utf8ByteLength(envelope), 600_000 + utf8ByteLength('{"kind":"csv","content":"","mode":"append"}'));
  assert.ok(
    utf8ByteLength(envelope) >= 6 * utf8ByteLength(worstCase),
    "a lone control character expands to six envelope bytes",
  );

  // The policy constant must still accept a fully escaped maximum content.
  assert.ok(MAX_IMPORT_REQUEST_BYTES >= 6 * MAX_IMPORT_BYTES);
  assert.ok(MAX_IMPORT_REQUEST_BYTES - 6 * MAX_IMPORT_BYTES >= 65_536);
  assert.ok(MAX_IMPORT_REQUEST_BYTES > 2 * MAX_IMPORT_BYTES);
});

test("formula-like text is neutralized including leading whitespace", () => {
  for (const value of [
    "=SUM(A1)",
    "+cmd|' /C calc'!A0",
    "-1+1",
    "@SUM(A1)",
    "\t=cmd",
    "\r=cmd",
    "  =cmd",
    "\u00a0=cmd",
    "\u200b=cmd",
  ]) {
    assert.equal(isSpreadsheetFormula(value), true, value);
    assert.equal(escapeSpreadsheetText(value), `''${value}`, value);
  }

  for (const value of ["Breakout", "BTCUSDT", "line 1", "a-b", "user@example.com"]) {
    assert.equal(isSpreadsheetFormula(value), false, value);
    assert.equal(escapeSpreadsheetText(value), value);
  }
});

test("versioned encoding is reversible for text that resembles the marker", () => {
  assert.equal(escapeSpreadsheetText("=cmd"), "''=cmd");
  assert.equal(restoreSpreadsheetText("''=cmd"), "=cmd");
  assert.equal(escapeSpreadsheetText("plain"), "plain");
  assert.equal(restoreSpreadsheetText("plain"), "plain");
  // A single apostrophe is user text, not a marker: never rewritten.
  assert.equal(escapeSpreadsheetText("'=cmd"), "'=cmd");
  assert.equal(restoreSpreadsheetText("'=cmd"), "'=cmd");
  // Text that already looks like a marker gets one more marker, so the pair is
  // still an exact inverse rather than a lossy heuristic.
  assert.equal(escapeSpreadsheetText("''=cmd"), "''''=cmd");
  assert.equal(restoreSpreadsheetText("''''=cmd"), "''=cmd");
  assert.equal(escapeSpreadsheetText("''ordinary"), "''''ordinary");
  assert.equal(restoreSpreadsheetText("''''ordinary"), "''ordinary");

  for (const value of [
    "=cmd",
    "'=cmd",
    "''=cmd",
    "''''",
    "'",
    "''",
    "-5",
    "=SUM(A1)",
    "'=HYPERLINK(\"a\")",
  ]) {
    assert.equal(restoreSpreadsheetText(escapeSpreadsheetText(value)), value, value);
  }
});

test("legacy CSV without a version column keeps apostrophes exactly", () => {
  // Legacy exports predate the version column and are imported verbatim:
  // single and doubled leading apostrophes are data, never decoded.
  const legacy =
    'symbol,side,entry_date,entry_price,margin,leverage,strategy,notes\n' +
    'BTCUSDT,Long,2026-12-01,100,1000,5,"\'Trend,retest","\'=HYPERLINK(""a"",""b"")"\n' +
    'ETHUSDT,Short,2026-12-02,2000,500,2,"\'\'=literal","\'\'quoted"\n';
  const result = parseTradesCsv(legacy, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades[0].strategy, "'Trend,retest");
  assert.equal(result.trades[0].notes, "'=HYPERLINK(\"a\",\"b\")");
  assert.equal(result.trades[1].strategy, "''=literal");
  assert.equal(result.trades[1].notes, "''quoted");
});

test("versioned CSV round-trips marker-like text, Persian and negatives", () => {
  const tricky: TradeRecord = {
    ...record,
    strategy: "''quoted strategy",
    notes: "''=literal marker\n'=single\n=SUM(A1)\nسود و زیان، ۱۰٪",
  };
  const csv = tradesToCsv([buildTradeView(tricky)]);

  assert.match(csv.split("\n")[0] ?? "", new RegExp(`,${CSV_VERSION_COLUMN}$`));
  assert.ok(csv.includes(`''''=literal marker`));

  const result = parseTradesCsv(csv, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades.length, 1);
  assert.equal(result.trades[0].strategy, tricky.strategy);
  assert.equal(result.trades[0].notes, tricky.notes);
  assert.equal(result.trades[0].fundingFees, -1);
});

test("versioned CSV keeps formula neutralization reversible", () => {
  const csv = tradesToCsv([
    buildTradeView({ ...record, strategy: "=SUM(A1)", notes: "plain note" }),
  ]);
  assert.ok(csv.includes("''=SUM(A1)"));

  const result = parseTradesCsv(csv, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades[0].strategy, "=SUM(A1)");
  assert.equal(result.trades[0].notes, "plain note");
});

test("invalid or inconsistent CSV version markers are rejected", () => {
  const header =
    "symbol,side,entry_date,entry_price,margin,leverage,strategy,notes,navtally_csv_version";

  for (const marker of ["1", "", "3", "2.0", "v2"]) {
    const csv = [header, `BTCUSDT,Long,2026-12-01,100,1000,5,Breakout,ok,${marker}`].join("\n");
    const result = parseTradesCsv(csv, "2026-12-12");
    assert.deepEqual(result.trades, [], marker);
    assert.match(result.errors.join(" "), /Unsupported CSV version marker/, marker);
  }

  const mixed = [
    header,
    "BTCUSDT,Long,2026-12-01,100,1000,5,Breakout,ok,2",
    "ETHUSDT,Short,2026-12-02,2000,500,2,Sweep,ok,",
  ].join("\n");
  const mixedResult = parseTradesCsv(mixed, "2026-12-12");
  assert.deepEqual(mixedResult.trades, []);
  assert.match(mixedResult.errors.join(" "), /Unsupported CSV version marker/);
});

const settings: JournalSettings = {
  initialBalance: 10_000,
  currency: "USDT",
  language: "en",
  theme: "dark",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const record: TradeRecord = {
  id: "trade-1",
  symbol: "BTCUSDT",
  side: "Long",
  status: "Closed",
  entryDate: "2026-12-01",
  entryTime: "09:30",
  exitDate: "2026-12-01",
  exitTime: "12:00",
  entryPrice: 100,
  exitPrice: 110,
  markPrice: null,
  margin: 1_000,
  leverage: 5,
  tradingFees: 2,
  fundingFees: -1,
  stopLoss: 95,
  takeProfit: 120,
  strategy: "+Breakout, retest",
  notes: '=HYPERLINK("http://evil.example","click")\nSecond line "quoted"',
  positionSize: 5_000,
  quantity: 50,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

test("CSV export neutralizes formulas and still round-trips the original text", () => {
  const csv = tradesToCsv([buildTradeView(record)]);

  // The exported cell carries the neutralization marker, but the raw value is
  // still stored unchanged for the JSON backup and the database.
  assert.ok(csv.includes("''+Breakout, retest"));
  assert.ok(csv.includes("''=HYPERLINK("));
  assert.equal(record.notes.startsWith("=HYPERLINK"), true);

  const result = parseTradesCsv(csv, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades.length, 1);
  assert.equal(result.trades[0].strategy, record.strategy);
  assert.equal(result.trades[0].notes, record.notes);
  // Legitimate negative numbers are not escaped or altered.
  assert.equal(result.trades[0].fundingFees, -1);
  assert.equal(result.trades[0].entryPrice, 100);
  assert.ok(csv.includes(",-1,"));
});

test("multiline and quoted text still round-trips through CSV", () => {
  const result = parseTradesCsv(
    'symbol,side,entry_date,entry_price,margin,leverage,strategy,notes\n' +
      'BTCUSDT,Long,2026-12-01,100,1000,5,"a, b","line 1\nline 2 ""quoted"""\n',
    "2026-12-12",
  );
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades[0].strategy, "a, b");
  assert.equal(result.trades[0].notes, 'line 1\nline 2 "quoted"');
});

test("buildBackup keeps the legacy application identity and raw values", () => {
  const backup = buildBackup(settings, [record]);
  assert.equal(backup.app, "Northstar Trading Journal");
  assert.equal(backup.version, 1);
  assert.equal(backup.trades[0].notes, record.notes);
  assert.equal(backup.trades[0].strategy, record.strategy);
});

test("complete v1 backups restore without errors", () => {
  const text = JSON.stringify(buildBackup(settings, [record]));
  const result = parseBackup(text, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.ok(result.settings);
  assert.equal(result.settings.initialBalance, 10_000);
  assert.equal(result.trades.length, 1);
  assert.equal(result.trades[0].notes, record.notes);
});

test("legacy v1 backups without an app identity remain compatible", () => {
  const legacy = buildBackup(settings, [record]) as unknown as Record<
    string,
    unknown
  >;
  delete legacy.app;
  const result = parseBackup(JSON.stringify(legacy), "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades.length, 1);
});

test("incompatible backup identities and versions are rejected", () => {
  const foreign = JSON.stringify({
    ...buildBackup(settings, [record]),
    app: "Some Other Journal",
  });
  const foreignResult = parseBackup(foreign, "2026-12-12");
  assert.deepEqual(foreignResult.trades, []);
  assert.equal(foreignResult.settings, null);
  assert.match(foreignResult.errors.join(" "), /not a supported backup/);

  const futureVersion = JSON.stringify({
    ...buildBackup(settings, [record]),
    version: 2,
  });
  const versionResult = parseBackup(futureVersion, "2026-12-12");
  assert.deepEqual(versionResult.trades, []);
  assert.match(versionResult.errors.join(" "), /Unsupported backup version/);
});

test("malformed backups are rejected before any restore", () => {
  assert.match(parseBackup("{not json").errors.join(" "), /not valid JSON/);
  assert.match(
    parseBackup(JSON.stringify({ version: 1 })).errors.join(" "),
    /no trades array/,
  );

  const invalidTrade = JSON.stringify({
    ...buildBackup(settings, []),
    trades: [{ symbol: "BTCUSDT" }],
  });
  const invalidResult = parseBackup(invalidTrade, "2026-12-12");
  assert.equal(invalidResult.settings, null);
  assert.deepEqual(invalidResult.trades, []);
  assert.ok(invalidResult.errors.length > 0);
});
