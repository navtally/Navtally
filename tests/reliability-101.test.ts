import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";

import { GET as download } from "../app/api/export/route";
import { POST as upload } from "../app/api/import/route";
import { POST as create } from "../app/api/trades/route";
import { PUT as edit } from "../app/api/trades/[id]/route";
import { buildTradeView } from "../lib/analytics";
import { duplicateIndexes, parseBackup, parseTradesCsv, tradesToCsv } from "../lib/csv";
import { closeDatabase, databasePath, getSettings, listTrades, replaceJournal } from "../lib/db";
import { calculatePosition } from "../lib/finance";
import { loadJournal } from "../lib/journal";
import type { TradeInput } from "../lib/types";
import { validateSettingsInput, validateTradeInput } from "../lib/validation";

const dir = mkdtempSync(path.join(tmpdir(), "navtally-101-"));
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
async function backup() {
  const res = await download(new Request(origin + "/api/export?format=json", { headers }));
  assert.equal(res.status, 200);
  return res.text();
}

test("actual v1 export restores >20,000 rows and >8 MB, with atomic failure recovery", async () => {
  const trades = Array.from({ length: 20_001 }, (_, index) => ({
    ...trade, notes: "سطر " + index, status: "Open" as const,
    exitDate: null, exitTime: null, exitPrice: null, markPrice: 101,
  }));
  replaceJournal({ settings, trades });
  const file = await backup();
  assert.ok(Buffer.byteLength(file) > 8_000_000);
  replaceJournal({ settings: { initialBalance: 250, currency: "USD" }, trades: [trade] });
  const before = listTrades();
  const invalid = JSON.parse(file);
  invalid.trades[20_000].margin = "1,5";
  assert.equal((await restore(JSON.stringify(invalid))).status, 400);
  assert.deepEqual(listTrades(), before);
  assert.equal(getSettings().initialBalance, 250);
  const response = await restore(file);
  assert.equal(response.status, 200);
  await response.body?.cancel();
  const exported = JSON.parse(await backup());
  assert.deepEqual(exported.settings, settings);
  assert.deepEqual(exported.trades, JSON.parse(file).trades);
  assert.throws(() => replaceJournal({ trades: [before[0], before[0]] }));
  assert.throws(() => replaceJournal({ trades: [trade], settings: { ...settings, initialBalance: 5 } }, () => {
    throw new Error("Synthetic response failure");
  }), /Synthetic response failure/);
  assert.equal(getSettings().initialBalance, 100);
  assert.equal(listTrades().length, 20_001);
});

test("tied creation and exit times preserve the equity path, drawdown and streak", async () => {
  const timestamp = "2024-01-01T10:00:00.000Z";
  const trades = [200, 50, 60].map((exitPrice, index) => ({
    ...trade, exitPrice, id: "tie-" + index, createdAt: timestamp, updatedAt: timestamp,
  }));
  replaceJournal({ settings, trades });
  const original = loadJournal("2024-01-02", "UTC");
  assert.equal(original.summary.maxDrawdown, 45);
  const file = await backup();
  for (let i = 0; i < 2; i++) {
    replaceJournal({ trades: [] });
    assert.equal((await restore(file)).status, 200);
    const result = loadJournal("2024-01-02", "UTC");
    assert.deepEqual(result.trades, original.trades);
    assert.deepEqual(result.equityCurve, original.equityCurve);
    assert.deepEqual(result.summary, original.summary);
  }
  const bad = JSON.parse(file);
  bad.trades[1].id = bad.trades[0].id;
  assert.equal((await restore(JSON.stringify(bad))).status, 400);
  assert.deepEqual(loadJournal("2024-01-02", "UTC").trades, original.trades);
});

test("legacy v1 envelope without app, IDs or timestamps follows file order", async () => {
  const content = JSON.stringify({ version: 1, settings, trades: [trade, { ...trade, exitPrice: 50 }] });
  for (let i = 0; i < 2; i++) {
    assert.equal((await upload(request({ kind: "json", content }))).status, 200);
    assert.equal(loadJournal("2024-01-02", "UTC").summary.maxDrawdown, 25);
  }
});

test("round once after costs, including half cents and signed funding", () => {
  const result = calculatePosition({ ...trade, exitPrice: 100.014, tradingFees: 0.006 });
  assert.equal(result.netPnl, 0.01);
  assert.equal(result.roi, 0.008);
  assert.equal(calculatePosition({ ...trade, exitPrice: 100.005 }).netPnl, 0.01);
  assert.equal(calculatePosition({ ...trade, side: "Short", exitPrice: 100.005 }).netPnl, -0.01);
  assert.equal(calculatePosition({ ...trade, exitPrice: 100.004, fundingFees: -0.004 }).netPnl, 0.01);
  assert.equal(calculatePosition({ ...trade, exitPrice: 100.006, tradingFees: 0.004 }).netPnl, 0);
});

test("shared form, create/edit, CSV and backup validation reject ambiguous decimals", async () => {
  replaceJournal({ trades: [trade] });
  const before = listTrades();
  for (const margin of ["1,5", "1 2", "0x10", "1e2", "$2", "2USDT", "1.2.3"]) {
    const row = { ...trade, margin };
    assert.match(validateTradeInput(row).errors.margin, /decimal/);
    assert.match(validateSettingsInput({ ...settings, initialBalance: margin }).errors.initialBalance, /decimal/);
    assert.ok(parseBackup(JSON.stringify({ version: 1, settings, trades: [row] })).errors.length);
    assert.ok(parseTradesCsv('symbol,side,entry_date,entry_price,margin,leverage,strategy\nETHUSDT,Long,2024-01-01,100,"' + margin + '",1,Synthetic').errors.length);
    assert.equal((await create(request(row))).status, 400);
    assert.equal((await edit(request(row, "PUT"), { params: Promise.resolve({ id: before[0].id }) })).status, 400);
  }
  assert.deepEqual(listTrades(), before);
  assert.equal(validateTradeInput({ ...trade, fundingFees: "-0.003" }).value?.fundingFees, -0.003);
});

test("CSV previews journal and file duplicates, requires consent, preserves identical trades", async () => {
  replaceJournal({ trades: [trade] });
  const view = buildTradeView(listTrades()[0]);
  const other = { ...view, notes: "different" };
  const content = tradesToCsv([view, other, other]);
  const rows = parseTradesCsv(content).trades;
  const preview = duplicateIndexes(rows, listTrades());
  assert.deepEqual(preview, [0, 2]);
  const payload = { kind: "csv", content, preview };
  assert.equal((await upload(request(payload))).status, 409);
  assert.equal(listTrades().length, 1);
  assert.equal((await upload(request({ ...payload, duplicates: "skip" }))).status, 200);
  assert.equal(listTrades().length, 2);
  assert.equal((await upload(request({ ...payload, duplicates: "retain" }))).status, 409);
  const repeated = { ...payload, preview: [0, 1, 2] };
  assert.equal((await upload(request({ ...repeated, duplicates: "skip" }))).status, 200);
  assert.equal(listTrades().length, 2);
  assert.equal((await upload(request({ ...repeated, duplicates: "retain" }))).status, 200);
  assert.equal(listTrades().length, 5);
  assert.deepEqual(duplicateIndexes(rows, []), [2]);
  assert.equal((await upload(request({ ...payload, mode: "replace", preview: [2], duplicates: "skip" }))).status, 200);
  assert.equal(listTrades().length, 2);
});
