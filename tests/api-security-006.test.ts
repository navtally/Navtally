import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";

// Isolation is established before any database module is used. The path points
// into .test-data, never at the human-owned data/northstar.db.
const testDirectory = path.join(
  process.cwd(),
  ".test-data",
  `security-${process.pid}-${Date.now()}`,
);
mkdirSync(testDirectory, { recursive: true });
process.env.NORTHSTAR_DB_PATH = path.join(testDirectory, "journal.db");

import { GET as exportGet } from "../app/api/export/route";
import { POST as importPost } from "../app/api/import/route";
import { PUT as settingsPut } from "../app/api/settings/route";
import { POST as tradesPost } from "../app/api/trades/route";
import { DELETE as tradeDelete } from "../app/api/trades/[id]/route";
import { closeDatabase, databasePath, getSettings, listTrades } from "../lib/db";
import { MAX_JSON_BODY_BYTES } from "../lib/import-limits";

const primaryDatabase = path.join(process.cwd(), "data", "northstar.db");
const isolatedDatabase = databasePath();

assert.ok(
  isolatedDatabase.startsWith(path.join(process.cwd(), ".test-data")),
  `expected a synthetic database path, received ${isolatedDatabase}`,
);
assert.notEqual(isolatedDatabase, primaryDatabase);

after(() => {
  closeDatabase();
  rmSync(testDirectory, { recursive: true, force: true });
});

const localHeaders = {
  host: "localhost:3100",
  origin: "http://localhost:3100",
  "content-type": "application/json",
  "sec-fetch-site": "same-origin",
};

const validTrade = {
  symbol: "BTCUSDT",
  side: "Long",
  status: "Open",
  entryDate: "2026-12-01",
  entryTime: "10:00",
  entryPrice: 100,
  margin: 1_000,
  leverage: 5,
  tradingFees: 1,
  fundingFees: -2,
  strategy: "Breakout",
  notes: "=cmd formula in notes",
};

function jsonRequest(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request(url, {
    method: "POST",
    headers: { ...localHeaders, ...headers },
    body: JSON.stringify(body),
  });
}

function tradeCount(): number {
  return listTrades().length;
}

test("a legitimate local mutation is accepted and persisted", async () => {
  const response = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade),
  );
  assert.equal(response.status, 201);
  assert.equal(tradeCount(), 1);
  assert.equal(listTrades()[0]?.symbol, "BTCUSDT");
});

test("unauthorized Host mutations are rejected before persistence", async () => {
  const before = tradeCount();

  const responses = await Promise.all([
    tradesPost(
      jsonRequest("http://localhost:3100/api/trades", validTrade, {
        host: "evil.example",
      }),
    ),
    tradesPost(
      jsonRequest("http://localhost:3100/api/trades", validTrade, {
        host: "evil.localhost",
      }),
    ),
    tradesPost(
      new Request("http://localhost:3100/api/trades", {
        method: "POST",
        headers: {
          ...localHeaders,
          host: "evil.example",
          "x-forwarded-host": "localhost",
        },
        body: JSON.stringify(validTrade),
      }),
    ),
  ]);

  for (const response of responses) {
    assert.equal(response.status, 403);
  }
  assert.equal(tradeCount(), before);
});

test("cross-origin and cross-site mutations are rejected", async () => {
  const before = tradeCount();

  const crossOrigin = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      origin: "https://evil.example",
    }),
  );
  assert.equal(crossOrigin.status, 403);

  const mismatchedLoopback = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      origin: "http://127.0.0.1:3100",
    }),
  );
  assert.equal(mismatchedLoopback.status, 403);

  const otherLocalPort = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      origin: "http://localhost:3000",
    }),
  );
  assert.equal(otherLocalPort.status, 403);

  const nullOrigin = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      origin: "null",
    }),
  );
  assert.equal(nullOrigin.status, 403);

  const crossSite = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      "sec-fetch-site": "cross-site",
    }),
  );
  assert.equal(crossSite.status, 403);

  assert.equal(tradeCount(), before);
});

test("invalid content types are rejected without mutation", async () => {
  const before = tradeCount();

  const formPost = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade, {
      "content-type": "application/x-www-form-urlencoded",
    }),
  );
  assert.equal(formPost.status, 415);

  const missingType = await tradesPost(
    new Request("http://localhost:3100/api/trades", {
      method: "POST",
      headers: {
        host: "localhost:3100",
        origin: "http://localhost:3100",
        "sec-fetch-site": "same-origin",
      },
      body: JSON.stringify(validTrade),
    }),
  );
  assert.equal(missingType.status, 415);
  assert.equal(tradeCount(), before);
});

test("malformed and oversized bodies are rejected without mutation", async () => {
  const before = tradeCount();

  const malformed = await tradesPost(
    new Request("http://localhost:3100/api/trades", {
      method: "POST",
      headers: localHeaders,
      body: '{"symbol":',
    }),
  );
  assert.equal(malformed.status, 400);

  const oversized = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", {
      ...validTrade,
      notes: "a".repeat(MAX_JSON_BODY_BYTES),
    }),
  );
  assert.equal(oversized.status, 413);
  assert.equal(tradeCount(), before);
});

test("data reads are limited to loopback hosts", async () => {
  const blocked = await exportGet(
    new Request("http://localhost:3100/api/export?format=json", {
      headers: { host: "evil.example" },
    }),
  );
  assert.equal(blocked.status, 403);

  const allowed = await exportGet(
    new Request("http://localhost:3100/api/export?format=json", {
      headers: { host: "127.0.0.1:3100" },
    }),
  );
  assert.equal(allowed.status, 200);
  assert.match(
    allowed.headers.get("content-disposition") ?? "",
    /navtally-backup-/,
  );
});

test("settings mutations are rejected cross-origin and accepted locally", async () => {
  const before = getSettings();

  const rejected = await settingsPut(
    jsonRequest(
      "http://localhost:3100/api/settings",
      { initialBalance: 99_000, currency: "USD" },
      { origin: "https://evil.example" },
    ),
  );
  assert.equal(rejected.status, 403);
  assert.equal(getSettings().initialBalance, before.initialBalance);

  const accepted = await settingsPut(
    jsonRequest("http://localhost:3100/api/settings", {
      initialBalance: 30_000,
      currency: "USD",
      language: "en",
      theme: "dark",
    }),
  );
  assert.equal(accepted.status, 200);
  assert.equal(getSettings().initialBalance, 30_000);
});

test("delete mutations require a local origin and leave data intact on rejection", async () => {
  const trade = listTrades()[0];
  assert.ok(trade);

  const rejected = await tradeDelete(
    new Request(`http://localhost:3100/api/trades/${trade.id}`, {
      method: "DELETE",
      headers: {
        host: "localhost:3100",
        origin: "https://evil.example",
        "sec-fetch-site": "cross-site",
      },
    }),
    { params: Promise.resolve({ id: trade.id }) },
  );
  assert.equal(rejected.status, 403);
  assert.equal(tradeCount(), 1);

  const accepted = await tradeDelete(
    new Request(`http://localhost:3100/api/trades/${trade.id}`, {
      method: "DELETE",
      headers: {
        host: "localhost:3100",
        origin: "http://localhost:3100",
        "sec-fetch-site": "same-origin",
      },
    }),
    { params: Promise.resolve({ id: trade.id }) },
  );
  assert.equal(accepted.status, 200);
  assert.equal(tradeCount(), 0);
});

test("incompatible backups are rejected without changing existing data", async () => {
  const seed = await tradesPost(
    jsonRequest("http://localhost:3100/api/trades", validTrade),
  );
  assert.equal(seed.status, 201);

  const before = {
    count: tradeCount(),
    settings: getSettings(),
  };

  const foreignBackup = {
    app: "Some Other Journal",
    version: 1,
    settings: { initialBalance: 1, currency: "USD" },
    trades: [],
  };
  const foreign = await importPost(
    jsonRequest("http://localhost:3100/api/import", {
      kind: "json",
      content: JSON.stringify(foreignBackup),
      mode: "replace",
    }),
  );
  assert.equal(foreign.status, 400);

  const future = await importPost(
    jsonRequest("http://localhost:3100/api/import", {
      kind: "json",
      content: JSON.stringify({ ...foreignBackup, app: "Northstar Trading Journal", version: 2 }),
      mode: "replace",
    }),
  );
  assert.equal(future.status, 400);

  const malformed = await importPost(
    jsonRequest("http://localhost:3100/api/import", {
      kind: "json",
      content: "{not json",
      mode: "replace",
    }),
  );
  assert.equal(malformed.status, 400);

  assert.equal(tradeCount(), before.count);
  assert.equal(getSettings().initialBalance, before.settings.initialBalance);
});

test("legacy backups without an app identity still restore", async () => {
  const legacy = {
    version: 1,
    exportedAt: "2026-12-01T00:00:00.000Z",
    settings: { initialBalance: 10_000, currency: "USD" },
    trades: [
      {
        id: "legacy-1",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        ...validTrade,
        entryPrice: 100,
        notes: "+legacy formula-like note",
      },
    ],
  };

  const response = await importPost(
    jsonRequest("http://localhost:3100/api/import", {
      kind: "json",
      content: JSON.stringify(legacy),
      mode: "replace",
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(getSettings().initialBalance, 10_000);
  assert.equal(tradeCount(), 1);
  assert.equal(listTrades()[0]?.notes, "+legacy formula-like note");
});

test("import file content above the 8 MB byte limit is rejected without mutation", async () => {
  const before = tradeCount();
  const oversized = JSON.stringify({
    kind: "csv",
    content: "a".repeat(8_000_001),
    mode: "replace",
  });

  const response = await importPost(
    new Request("http://localhost:3100/api/import", {
      method: "POST",
      headers: localHeaders,
      body: oversized,
    }),
  );
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /too large/);
  assert.equal(tradeCount(), before);
});
