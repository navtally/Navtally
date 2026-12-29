import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after } from "node:test";

import { POST as upload } from "../app/api/import/route";
import { POST as create } from "../app/api/trades/route";
import { PUT as edit } from "../app/api/trades/[id]/route";
import { GET as download } from "../app/api/export/route";
import { PUT as editSettings } from "../app/api/settings/route";
import { parseBackup } from "../lib/csv";
import { closeDatabase, databasePath, getSettings, listTrades, replaceJournal } from "../lib/db";
import type { BackupPayload } from "../lib/types";
import { decimalText, validateSettingsInput, validateTradeInput } from "../lib/validation";

const dir = mkdtempSync(path.join(tmpdir(), "navtally-v100-"));
process.env.NAVTALLY_DB_PATH = path.join(dir, "synthetic.db");
assert.equal(databasePath(), path.join(dir, "synthetic.db"));
after(() => {
  closeDatabase();
  rmSync(dir, { recursive: true, force: true });
});

// Unmodified GET /api/export?format=json response from the published v1.0.0
// tag after its settings and trade routes wrote a synthetic SQLite journal.
const fixture = readFileSync(path.join(process.cwd(), "tests/fixtures/v1.0.0-precision.json"), "utf8");
const exported: BackupPayload = JSON.parse(fixture);
const original = exported.trades[0];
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

async function exportJson() {
  const response = await download(new Request(origin + "/api/export?format=json", { headers }));
  assert.equal(response.status, 200);
  return response.text();
}

function put(row: unknown) {
  return edit(request(row, "PUT"), { params: Promise.resolve({ id: original.id }) });
}

test("actual v1.0.0 export restores, edits and re-exports without changing binary64 values", async () => {
  assert.equal(original.tradingFees, 0.1234567890123456);
  assert.deepEqual(parseBackup(fixture).errors, []);
  assert.equal((await restore(fixture)).status, 200);
  const stored = listTrades()[0];
  assert.deepEqual(stored, original);
  assert.equal(getSettings().initialBalance, exported.settings.initialBalance);

  // The form sends plain decimal text through validation, then PUT sends numbers.
  const form = {
    ...stored,
    tradingFees: decimalText(stored.tradingFees),
    fundingFees: decimalText(stored.fundingFees),
    notes: "Only the notes changed",
  };
  const result = validateTradeInput(form, undefined, stored);
  assert.ok(result.value, JSON.stringify(result.errors));
  assert.equal((await put(result.value)).status, 200);
  assert.equal((await put(listTrades()[0])).status, 200);
  const balance = validateSettingsInput({
    ...exported.settings, initialBalance: decimalText(exported.settings.initialBalance),
  }, getSettings().initialBalance);
  assert.ok(balance.value);
  assert.equal((await editSettings(request(balance.value, "PUT"))).status, 200);
  const updated = listTrades()[0];
  assert.deepEqual(updated, { ...original, notes: form.notes, updatedAt: updated.updatedAt });

  const text = await exportJson();
  const saved: BackupPayload = JSON.parse(text);
  assert.deepEqual(saved.trades, [updated]);
  assert.deepEqual(saved.settings, exported.settings);
  assert.ok(text.includes('"tradingFees": 0.1234567890123456'));
  replaceJournal({ trades: [] });
  assert.equal((await upload(request({ kind: "json", content: text }))).status, 200);
  assert.deepEqual(listTrades(), [updated]);
  assert.equal(getSettings().initialBalance, exported.settings.initialBalance);
});

test("only unchanged stored fields qualify on edit and the create path stays strict", async () => {
  assert.equal((await restore(fixture)).status, 200);
  const before = listTrades();
  assert.equal((await create(request(original))).status, 400);
  assert.throws(() => replaceJournal({ trades: [{ ...original, id: undefined }] }), /significant/);
  const changed = { ...original, tradingFees: 0.2234567890123456 };
  assert.ok(validateTradeInput(changed, undefined, before[0]).errors.tradingFees);
  const rejected = await put(changed);
  assert.equal(rejected.status, 400);
  assert.match((await rejected.json()).fieldErrors.tradingFees, /significant/);
  assert.equal((await put({ ...original, fundingFees: original.tradingFees })).status, 400);
  assert.equal((await put({ ...original, tradingFees: "0.12345678901234560" })).status, 400);
  assert.equal((await editSettings(request({ ...exported.settings, initialBalance: 2000.123456789012 }, "PUT"))).status, 400);
  assert.deepEqual(listTrades(), before);
  assert.equal(getSettings().initialBalance, exported.settings.initialBalance);
  assert.equal((await put({ ...original, tradingFees: 0.25 })).status, 200);
  assert.equal(listTrades()[0].tradingFees, 0.25);
  assert.equal(listTrades()[0].fundingFees, original.fundingFees);
});

test("v1 identity cannot authorize lossy numbers, invalid economics or unsupported metrics", async () => {
  assert.equal((await restore(fixture)).status, 200);
  const before = listTrades();
  const { settings } = exported;
  for (const invalid of [
    JSON.stringify({ ...exported, trades: [{ ...original, id: undefined }] }),
    fixture.replace("0.1234567890123456", "0.123456789012345600001"),
    fixture.replace("0.1234567890123456", '"0.1234567890123456"'),
    fixture.replace("0.1234567890123456", "1e400"),
    fixture.replace("0.1234567890123456", "-0.1234567890123456"),
    fixture.replace('"entryPrice": 100', '"entryPrice": 1e-310'),
    fixture.replace('"exitPrice": 102', '"exitPrice": 1e+300'),
    JSON.stringify({ version: 1, settings: { ...settings, initialBalance: 100 }, trades: [original] }),
  ]) {
    assert.ok(parseBackup(invalid).errors.length);
    assert.equal((await restore(invalid)).status, 400);
    assert.deepEqual(listTrades(), before);
    assert.equal(getSettings().initialBalance, settings.initialBalance);
  }
});
