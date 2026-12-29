import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";

import { POST as upload } from "../app/api/import/route";
import { POST as create } from "../app/api/trades/route";
import { PUT as edit } from "../app/api/trades/[id]/route";
import { ApiError, apiRequest } from "../lib/client";
import { buildTradeView } from "../lib/analytics";
import { parseBackup, tradesToCsv } from "../lib/csv";
import {
  appendTrades, closeDatabase, createTrade, databasePath,
  getSettings, listTrades, replaceJournal, updateTrade,
} from "../lib/db";
import { calculatePosition } from "../lib/finance";
import type { TradeInput } from "../lib/types";
import { validateTradeInput } from "../lib/validation";

const dir = mkdtempSync(path.join(tmpdir(), "navtally-review-"));
process.env.NAVTALLY_DB_PATH = path.join(dir, "synthetic.db");
assert.equal(databasePath(), path.join(dir, "synthetic.db"));
after(() => {
  closeDatabase();
  rmSync(dir, { recursive: true, force: true });
});

const trade: TradeInput = {
  symbol: "ETHUSDT", side: "Long", status: "Closed",
  entryDate: "2024-01-01", entryTime: "10:00", entryPrice: 100,
  exitDate: "2024-01-01", exitTime: "10:01", exitPrice: 200,
  markPrice: null, margin: 100, leverage: 1, tradingFees: 0, fundingFees: 0,
  stopLoss: null, takeProfit: null, strategy: "Synthetic", notes: "",
};
const settings = { initialBalance: 100, currency: "USDT" as const };
const origin = "http://localhost:3100";
const headers = { host: "localhost:3100", origin, "content-type": "application/json" };
function request(body: unknown, method = "POST") {
  return new Request(origin + "/api/import", { method, headers, body: JSON.stringify(body) });
}
function restore(body: string) {
  return upload(new Request(origin + "/api/import", {
    method: "POST", headers: { ...headers, "x-navtally-backup": "1" }, body,
  }));
}

test("409 refreshes changed indexes, blocks an unconfirmed retry and skips only current matches", async (t) => {
  replaceJournal({ trades: [trade] });
  const first = buildTradeView(listTrades()[0]);
  const second = { ...first, notes: "second" };
  const incoming = tradesToCsv([first, second, { ...first, notes: "third" }]);
  const pending = { kind: "csv", content: incoming, mode: "append" };
  // Another tab changed which trade matches, without changing the match count.
  replaceJournal({ trades: [second, { ...trade, notes: "unrelated" }] });
  const before = listTrades();
  t.mock.method(globalThis, "fetch", (_url: string, init: RequestInit) =>
    upload(new Request(origin + "/api/import", { ...init, headers })));
  const send = (preview: number[], duplicates: "skip" | "retain" | null) =>
    apiRequest<{ imported: number }>("/api/import", {
      method: "POST",
      body: JSON.stringify({ ...pending, preview, duplicates, reviewRequired: true }),
    });
  const conflict = await send([0], "retain").catch((error: unknown) => error);
  assert.ok(conflict instanceof ApiError);
  assert.equal(conflict.status, 409);
  assert.ok(conflict.preview);
  assert.deepEqual(conflict.preview, [1]);
  assert.deepEqual(listTrades(), before);
  await assert.rejects(send(conflict.preview, null), { status: 409 });
  assert.deepEqual(listTrades(), before);
  assert.equal((await send(conflict.preview, "skip")).imported, 2);
  const saved = listTrades();
  assert.deepEqual(saved.map((row) => row.notes).sort(), ["", "second", "third", "unrelated"]);
  assert.deepEqual(saved.filter((row) => before.some((old) => old.id === row.id)), before);
});

test("disappearing matches still require fresh consent, including in replacement mode", async () => {
  replaceJournal({ trades: [trade] });
  const view = buildTradeView(listTrades()[0]);
  const content = tradesToCsv([{ ...view, notes: "different" }]);
  for (const mode of ["append", "replace"]) {
    const before = listTrades();
    const data = { kind: "csv", content, mode, reviewRequired: true };
    const stale = await upload(request({ ...data, preview: [0], duplicates: "skip" }));
    assert.equal(stale.status, 409);
    const { preview } = await stale.json();
    assert.deepEqual(preview, []);
    assert.equal((await upload(request({ ...data, preview }))).status, 409);
    assert.deepEqual(listTrades(), before);
    assert.equal((await upload(request({ ...data, preview, duplicates: "retain" }))).status, 200);
    assert.equal(listTrades().length, mode === "append" ? 2 : 1);
    replaceJournal({ trades: [trade] });
  }
});

test("derived failures give field errors before create, edit, CSV or v1 restore changes data", async () => {
  replaceJournal({ settings, trades: [trade] });
  const before = listTrades();
  const invalid = { ...trade, exitPrice: 1e14 };
  for (const result of [
    await create(request(invalid)),
    await edit(request(invalid, "PUT"), { params: Promise.resolve({ id: before[0].id }) }),
  ]) {
    assert.equal(result.status, 400);
    assert.match((await result.json()).fieldErrors.exitPrice, /precision/);
  }
  const csv = tradesToCsv([buildTradeView(before[0]), buildTradeView({ ...before[0], ...invalid })]);
  for (const mode of ["append", "replace"]) {
    const res = await upload(request({ kind: "csv", content: csv, mode }));
    assert.equal(res.status, 400);
    assert.match((await res.json()).details[0], /Row 3: exitPrice: .*precision/);
  }
  const content = JSON.stringify({
    version: 1, settings: { ...settings, initialBalance: 700 }, trades: [trade, invalid],
  });
  for (const res of [await restore(content), await upload(request({ kind: "json", content }))]) {
    assert.equal(res.status, 400);
    assert.match((await res.json()).details[0], /Trade 2: exitPrice: .*precision/);
  }
  assert.equal(getSettings().initialBalance, 100);
  assert.deepEqual(listTrades(), before);
});

test("batch and direct repository callers reject unsupported calculations before writes", () => {
  replaceJournal({ trades: [trade] });
  const before = listTrades();
  const oversized = { ...trade, entryPrice: 1e-18, exitPrice: 1e-18 };
  assert.throws(() => createTrade(oversized), /entryPrice/);
  assert.throws(() => updateTrade(before[0].id, oversized), /entryPrice/);
  assert.throws(() => appendTrades([trade, oversized]), /entryPrice/);
  assert.throws(() => replaceJournal({ trades: [trade, oversized] }), /entryPrice/);
  assert.deepEqual(listTrades(), before);
});

test("invalid inputs and unsupported reporting precision never become zero or infinity", async () => {
  for (const entryPrice of [Infinity, NaN, 1e-310, "1,5", "1e2", "0.0000000000000000001", "1.0000000000000001"]) {
    assert.ok(validateTradeInput({ ...trade, entryPrice }).errors.entryPrice);
  }
  const unsafe = JSON.stringify({ version: 1, settings, trades: [trade] })
    .replace('"entryPrice":100', '"entryPrice":100.000000000000001');
  assert.match(parseBackup(unsafe).errors.join(" "), /entryPrice.*significant/);
  assert.equal((await restore(unsafe)).status, 400);
  assert.match(validateTradeInput({ ...trade, margin: 1e-12 }).errors.margin, /size/);
  assert.match(validateTradeInput({ ...trade, margin: 1e-6, tradingFees: 1e8 }).errors.margin, /return/);
  assert.match(validateTradeInput({ ...trade, entryPrice: 1e9, exitPrice: 1e9, margin: 10, tradingFees: 1e9 }).errors.entryPrice, /break-even/);
  assert.match(validateTradeInput({
    ...trade, status: "Open", exitPrice: null, markPrice: 1e14,
  }).errors.markPrice, /precision/);
  assert.match(validateTradeInput({ ...trade, margin: 0.00000001, entryPrice: 1e5 }).errors.entryPrice, /quantity/);
});

test("tiny crypto prices, signed funding and exact half cents survive supported precision", async () => {
  replaceJournal({ trades: [] });
  const tiny = { ...trade, entryPrice: 0.00000001, exitPrice: 0.000000011, fundingFees: -0.005 };
  assert.equal((await create(request(tiny))).status, 201);
  const saved = listTrades()[0];
  assert.equal(saved.quantity, 1e10);
  assert.equal(saved.fundingFees, -0.005);
  assert.equal(calculatePosition(saved).netPnl, 10.01);
  assert.equal(calculatePosition({ ...tiny, side: "Short", fundingFees: 0.005 }).netPnl, -10.01);
  assert.equal(calculatePosition({ ...trade, exitPrice: 100.014, tradingFees: 0.006 }).netPnl, 0.01);
  assert.equal(validateTradeInput({ ...tiny, entryPrice: "0.00000001", fundingFees: "-0.005" }).value?.entryPrice, 1e-8);
});
