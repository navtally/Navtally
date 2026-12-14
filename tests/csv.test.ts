import assert from "node:assert/strict";
import test from "node:test";

import { buildTradeView } from "../lib/analytics";
import {
  buildBackup,
  parseBackup,
  parseTradesCsv,
  tradesToCsv,
} from "../lib/csv";
import type { JournalSettings, TradeRecord } from "../lib/types";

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
  strategy: "Breakout, retest",
  notes: 'Line 1, "quoted"\nLine 2',
  positionSize: 5_000,
  quantity: 50,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

test("CSV export round-trips trades, including quoted notes", () => {
  const csv = tradesToCsv([buildTradeView(record)]);
  const result = parseTradesCsv(csv, "2026-12-12");

  assert.deepEqual(result.errors, []);
  assert.equal(result.trades.length, 1);
  assert.equal(result.trades[0].symbol, "BTCUSDT");
  assert.equal(result.trades[0].strategy, "Breakout, retest");
  assert.equal(result.trades[0].notes, 'Line 1, "quoted"\nLine 2');
  assert.equal(result.trades[0].entryPrice, 100);
  assert.equal(result.trades[0].exitPrice, 110);
  assert.equal(result.trades[0].fundingFees, -1);
});

test("CSV import defaults optional times and infers open status", () => {
  const csv = [
    "symbol,side,entry_date,entry_price,margin,leverage,strategy,mark_price",
    "ETHUSDT,Short,2026-12-02,2000,500,2,Sweep,1900",
  ].join("\n");

  const result = parseTradesCsv(csv, "2026-12-12");
  assert.deepEqual(result.errors, []);
  assert.equal(result.trades[0].status, "Open");
  assert.equal(result.trades[0].entryTime, "00:00");
  assert.equal(result.trades[0].markPrice, 1900);
});

test("invalid CSV reports row errors and returns no trades", () => {
  const csv = [
    "symbol,side,status,entry_date,entry_time,exit_date,exit_time,entry_price,exit_price,margin,leverage,trading_fees,funding_fees,strategy",
    "BTCUSDT,Long,Closed,2026-12-01,09:30,2026-12-01,12:00,100,,1000,5,0,0,Breakout",
  ].join("\n");

  const result = parseTradesCsv(csv, "2026-12-12");
  assert.equal(result.trades.length, 0);
  assert.ok(result.errors.length > 0);
  assert.match(result.errors[0], /Row 2/);
});

test("JSON backup round-trips settings and trades", () => {
  const backup = buildBackup(settings, [record]);
  const parsed = parseBackup(JSON.stringify(backup), "2026-12-12");

  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.settings, {
    initialBalance: 10_000,
    currency: "USDT",
  });
  assert.equal(parsed.trades.length, 1);
  assert.equal(parsed.trades[0].symbol, "BTCUSDT");
  assert.equal(parsed.trades[0].notes, record.notes);
});

test("unsupported JSON backup versions are rejected", () => {
  const parsed = parseBackup(
    JSON.stringify({ ...buildBackup(settings, [record]), version: 99 }),
    "2026-12-12",
  );

  assert.equal(parsed.trades.length, 0);
  assert.match(parsed.errors[0], /Unsupported backup version/);
});

test("empty CSV export still contains a header", () => {
  const csv = tradesToCsv([]);
  assert.match(csv, /^symbol,side,status/);
  assert.equal(csv.trim().split("\n").length, 1);
});
