import assert from "node:assert/strict";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import test, { after } from "node:test";

const testDirectory = path.join(
  process.cwd(),
  ".test-data",
  `migration-${process.pid}-${Date.now()}`,
);
mkdirSync(testDirectory, { recursive: true });
const legacyPath = path.join(testDirectory, "legacy.db");

/**
 * Build a v1.0.0-era database by hand: a settings table WITHOUT the language and
 * theme columns, plus one legacy trade that must survive the migration.
 */
const legacy = new DatabaseSync(legacyPath);
legacy.exec(`
  CREATE TABLE settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    initial_balance REAL NOT NULL CHECK (initial_balance > 0),
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'USDT')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE trades (
    id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('Long', 'Short')),
    status TEXT NOT NULL CHECK (status IN ('Open', 'Closed')),
    entry_date TEXT NOT NULL,
    entry_time TEXT NOT NULL,
    exit_date TEXT,
    exit_time TEXT,
    entry_price REAL NOT NULL CHECK (entry_price > 0),
    exit_price REAL,
    mark_price REAL,
    margin REAL NOT NULL CHECK (margin > 0),
    leverage REAL NOT NULL CHECK (leverage >= 1),
    trading_fees REAL NOT NULL CHECK (trading_fees >= 0),
    funding_fees REAL NOT NULL,
    stop_loss REAL,
    take_profit REAL,
    strategy TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  INSERT INTO settings (id, initial_balance, currency, created_at, updated_at)
    VALUES (1, 12345, 'USDT', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
  INSERT INTO trades (
    id, symbol, side, status, entry_date, entry_time, exit_date, exit_time,
    entry_price, exit_price, mark_price, margin, leverage, trading_fees,
    funding_fees, stop_loss, take_profit, strategy, notes, created_at, updated_at
  ) VALUES (
    'legacy-1', 'BTCUSDT', 'Long', 'Closed', '2026-01-02', '10:00', '2026-01-02', '12:00',
    100, 110, NULL, 1000, 5, 1, 0, NULL, NULL, 'Legacy', '', '2026-01-02T10:00:00.000Z', '2026-01-02T12:00:00.000Z'
  );
`);
legacy.close();

process.env.NORTHSTAR_DB_PATH = legacyPath;

import {
  closeDatabase,
  getDatabase,
  getSettings,
  listTrades,
  updateSettings,
} from "../lib/db";

after(() => {
  closeDatabase();
  rmSync(testDirectory, { recursive: true, force: true });
});

function columnNames(): string[] {
  const db = getDatabase();
  const rows = db
    .prepare("PRAGMA table_info(settings)")
    .all() as unknown as Array<{ name: string }>;
  return rows.map((row) => row.name);
}

test("migration adds language and theme columns to a v1 database", () => {
  const settings = getSettings();
  assert.equal(settings.initialBalance, 12345);
  assert.equal(settings.currency, "USDT");
  // Legacy rows receive the safe defaults.
  assert.equal(settings.language, "en");
  assert.equal(settings.theme, "dark");
  assert.ok(columnNames().includes("language"));
  assert.ok(columnNames().includes("theme"));
});

test("migration preserves existing trades", () => {
  const trades = listTrades();
  assert.equal(trades.length, 1);
  assert.equal(trades[0].id, "legacy-1");
  assert.equal(trades[0].symbol, "BTCUSDT");
});

test("migration is idempotent", () => {
  // Re-running migrate (via a fresh getDatabase call) must not throw.
  closeDatabase();
  const settings = getSettings();
  assert.equal(settings.language, "en");
  assert.equal(settings.theme, "dark");
  // Still exactly one settings row and one trade.
  assert.equal(listTrades().length, 1);
});

test("preferences persist after migration", () => {
  const updated = updateSettings({
    initialBalance: 20000,
    currency: "USD",
    language: "fa",
    theme: "light",
  });
  assert.equal(updated.language, "fa");
  assert.equal(updated.theme, "light");
  assert.equal(getSettings().language, "fa");
  assert.equal(getSettings().theme, "light");
});
