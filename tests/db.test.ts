import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import test, { after } from "node:test";

const testDirectory = path.join(
  process.cwd(),
  ".test-data",
  `journal-${process.pid}-${Date.now()}`,
);
mkdirSync(testDirectory, { recursive: true });
process.env.NORTHSTAR_DB_PATH = path.join(testDirectory, "journal.db");

import {
  appendTrades,
  closeDatabase,
  createTrade,
  deleteTrade,
  getSettings,
  getTrade,
  listTrades,
  replaceJournal,
  updateSettings,
  updateTrade,
} from "../lib/db";
import type { TradeInput } from "../lib/types";

after(() => {
  closeDatabase();
  rmSync(testDirectory, { recursive: true, force: true });
});

const longTrade: TradeInput = {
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
  strategy: "Breakout",
  notes: "Persistence test",
};

test("fresh database seeds settings without demo trades", () => {
  const settings = getSettings();
  assert.equal(settings.initialBalance, 25_000);
  assert.equal(settings.currency, "USD");
  assert.deepEqual(listTrades(), []);
});

test("trade creation calculates quantity and persists computed fields", () => {
  const created = createTrade(longTrade);

  assert.equal(created.symbol, "BTCUSDT");
  assert.equal(created.positionSize, 5_000);
  assert.equal(created.quantity, 50);
  assert.equal(getTrade(created.id)?.notes, "Persistence test");
  assert.equal(listTrades().length, 1);
});

test("trade editing updates the stored position", () => {
  const [existing] = listTrades();
  assert.ok(existing);

  const updated = updateTrade(existing.id, {
    ...longTrade,
    exitPrice: 120,
    notes: "Edited trade",
  });

  assert.ok(updated);
  assert.equal(updated.exitPrice, 120);
  assert.equal(updated.notes, "Edited trade");
  assert.equal(updateTrade("missing-id", longTrade), null);
});

test("trade deletion removes the row", () => {
  const [existing] = listTrades();
  assert.ok(existing);
  assert.equal(deleteTrade(existing.id), true);
  assert.equal(deleteTrade(existing.id), false);
  assert.deepEqual(listTrades(), []);
});

test("data survives closing and reopening the SQLite connection", () => {
  const created = createTrade(longTrade);
  updateSettings({
    initialBalance: 40_000,
    currency: "USDT",
    language: "fa",
    theme: "light",
  });

  closeDatabase();

  const reloaded = listTrades();
  const settings = getSettings();

  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].id, created.id);
  assert.equal(reloaded[0].symbol, "BTCUSDT");
  assert.equal(settings.initialBalance, 40_000);
  assert.equal(settings.currency, "USDT");
  assert.equal(settings.language, "fa");
  assert.equal(settings.theme, "light");
});

test("append and replace transactions used by import work", () => {
  const appended = appendTrades([
    { ...longTrade, symbol: "ETHUSDT" },
    { ...longTrade, symbol: "SOLUSDT" },
  ]);
  assert.equal(appended, 2);
  assert.equal(listTrades().length, 3);

  replaceJournal({
    settings: { initialBalance: 12_500, currency: "USD" },
    trades: [{ ...longTrade, symbol: "ONLYUSDT" }],
  });

  const trades = listTrades();
  assert.equal(trades.length, 1);
  assert.equal(trades[0].symbol, "ONLYUSDT");
  assert.equal(getSettings().initialBalance, 12_500);
  assert.equal(getSettings().currency, "USD");
});
