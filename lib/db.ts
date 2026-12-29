import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import type { RestoredTrade } from "@/lib/csv";
import { assertSupportedPositions } from "@/lib/validation";
import { calculatePosition } from "@/lib/finance";
import { coerceLanguage, coerceTheme } from "@/lib/preferences";
import type {
  AppLanguage,
  Currency,
  JournalSettings,
  ThemePreference,
  TradeInput,
  TradeRecord,
} from "@/lib/types";

interface TradeRow {
  id: string;
  symbol: string;
  side: TradeInput["side"];
  status: TradeInput["status"];
  entry_date: string;
  entry_time: string;
  exit_date: string | null;
  exit_time: string | null;
  entry_price: number;
  exit_price: number | null;
  mark_price: number | null;
  margin: number;
  leverage: number;
  trading_fees: number;
  funding_fees: number;
  stop_loss: number | null;
  take_profit: number | null;
  strategy: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface SettingsRow {
  initial_balance: number;
  currency: Currency;
  language: string;
  theme: string;
  created_at: string;
  updated_at: string;
}

const globalDatabase = globalThis as unknown as {
  __navtallyDatabase?: DatabaseSync;
  __navtallyDatabasePath?: string;
};

/**
 * Resolve the SQLite file to use.
 *
 * `NAVTALLY_DB_PATH` is the preferred override and `NORTHSTAR_DB_PATH` is kept
 * as a backward-compatible fallback. With no override, the default is
 * `data/navtally.db`; if that file does not exist yet but a `data/northstar.db`
 * from an earlier release does, the legacy file is reused so an upgrade never
 * abandons an existing journal.
 */
export function databasePath(): string {
  const override =
    process.env.NAVTALLY_DB_PATH || process.env.NORTHSTAR_DB_PATH;
  if (override) return override;

  const defaultPath = path.join(process.cwd(), "data", "navtally.db");
  const legacyPath = path.join(process.cwd(), "data", "northstar.db");
  if (!existsSync(defaultPath) && existsSync(legacyPath)) {
    return legacyPath;
  }
  return defaultPath;
}

function migrate(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      initial_balance REAL NOT NULL CHECK (initial_balance > 0),
      currency TEXT NOT NULL CHECK (currency IN ('USD', 'USDT')),
      language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fa')),
      theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark', 'system')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trades (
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

    CREATE INDEX IF NOT EXISTS trades_status_idx ON trades(status);
    CREATE INDEX IF NOT EXISTS trades_entry_idx ON trades(entry_date DESC, entry_time DESC);
    CREATE INDEX IF NOT EXISTS trades_strategy_idx ON trades(strategy);
  `);

  ensureSettingsColumns(db);

  const now = new Date().toISOString();
  db.prepare(
    `INSERT OR IGNORE INTO settings
       (id, initial_balance, currency, language, theme, created_at, updated_at)
     VALUES (1, 25000, 'USD', 'en', 'dark', ?, ?)`,
  ).run(now, now);
}

/**
 * Idempotently add the `language` and `theme` columns to an existing settings
 * table created by an older release. Fresh databases already have them from the
 * CREATE above, in which case this is a no-op.
 */
function ensureSettingsColumns(db: DatabaseSync): void {
  const columns = new Set(
    (
      db.prepare("PRAGMA table_info(settings)").all() as unknown as Array<{
        name: string;
      }>
    ).map((column) => column.name),
  );

  if (!columns.has("language")) {
    db.exec(
      "ALTER TABLE settings ADD COLUMN language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'fa'))",
    );
  }
  if (!columns.has("theme")) {
    db.exec(
      "ALTER TABLE settings ADD COLUMN theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark', 'system'))",
    );
  }
}

export function getDatabase(): DatabaseSync {
  const dbPath = databasePath();

  if (
    globalDatabase.__navtallyDatabase &&
    globalDatabase.__navtallyDatabasePath === dbPath
  ) {
    return globalDatabase.__navtallyDatabase;
  }

  if (globalDatabase.__navtallyDatabase) {
    globalDatabase.__navtallyDatabase.close();
  }

  mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  migrate(db);

  globalDatabase.__navtallyDatabase = db;
  globalDatabase.__navtallyDatabasePath = dbPath;
  return db;
}

export function closeDatabase(): void {
  if (globalDatabase.__navtallyDatabase) {
    globalDatabase.__navtallyDatabase.close();
    globalDatabase.__navtallyDatabase = undefined;
    globalDatabase.__navtallyDatabasePath = undefined;
  }
}

function mapSettings(row: SettingsRow): JournalSettings {
  return {
    initialBalance: row.initial_balance,
    currency: row.currency,
    language: coerceLanguage(row.language),
    theme: coerceTheme(row.theme),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTrade(row: TradeRow): TradeRecord {
  const input: TradeInput = {
    symbol: row.symbol,
    side: row.side,
    status: row.status,
    entryDate: row.entry_date,
    entryTime: row.entry_time,
    exitDate: row.exit_date,
    exitTime: row.exit_time,
    entryPrice: row.entry_price,
    exitPrice: row.exit_price,
    markPrice: row.mark_price,
    margin: row.margin,
    leverage: row.leverage,
    tradingFees: row.trading_fees,
    fundingFees: row.funding_fees,
    stopLoss: row.stop_loss,
    takeProfit: row.take_profit,
    strategy: row.strategy,
    notes: row.notes,
  };
  const metrics = calculatePosition(input);

  return {
    ...input,
    id: row.id,
    positionSize: metrics.positionSize,
    quantity: metrics.quantity,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getSettings(): JournalSettings {
  const db = getDatabase();
  const row = db
    .prepare(
      `SELECT initial_balance, currency, language, theme, created_at, updated_at
       FROM settings WHERE id = 1`,
    )
    .get() as unknown as SettingsRow | undefined;

  if (!row) {
    throw new Error("Journal settings are missing.");
  }

  return mapSettings(row);
}

export function updateSettings(input: {
  initialBalance: number;
  currency: Currency;
  language: AppLanguage;
  theme: ThemePreference;
}): JournalSettings {
  const db = getDatabase();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE settings
     SET initial_balance = ?, currency = ?, language = ?, theme = ?, updated_at = ?
     WHERE id = 1`,
  ).run(
    input.initialBalance,
    input.currency,
    input.language,
    input.theme,
    now,
  );

  return getSettings();
}

export function listTrades(): TradeRecord[] {
  const db = getDatabase();
  const rows = db
    .prepare(
      `SELECT * FROM trades
       ORDER BY entry_date DESC, entry_time DESC, created_at DESC, id DESC`,
    )
    .all() as unknown as TradeRow[];

  return rows.map(mapTrade);
}

export function getTrade(id: string): TradeRecord | null {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM trades WHERE id = ?")
    .get(id) as unknown as TradeRow | undefined;

  return row ? mapTrade(row) : null;
}

function insertParams(
  id: string,
  input: TradeInput,
  createdAt: string,
  updatedAt: string,
): Array<string | number | null> {
  return [
    id,
    input.symbol,
    input.side,
    input.status,
    input.entryDate,
    input.entryTime,
    input.exitDate,
    input.exitTime,
    input.entryPrice,
    input.exitPrice,
    input.markPrice,
    input.margin,
    input.leverage,
    input.tradingFees,
    input.fundingFees,
    input.stopLoss,
    input.takeProfit,
    input.strategy,
    input.notes,
    createdAt,
    updatedAt,
  ];
}

const INSERT_SQL = `
  INSERT INTO trades (
    id, symbol, side, status, entry_date, entry_time, exit_date, exit_time,
    entry_price, exit_price, mark_price, margin, leverage, trading_fees,
    funding_fees, stop_loss, take_profit, strategy, notes, created_at, updated_at
  ) VALUES (
    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
  )
`;

export function createTrade(
  input: TradeInput,
  id = randomUUID(),
): TradeRecord {
  assertSupportedPositions([input]);
  const db = getDatabase();
  const now = new Date().toISOString();
  db.prepare(INSERT_SQL).run(...insertParams(id, input, now, now));
  const created = getTrade(id);
  if (!created) throw new Error("Trade could not be created.");
  return created;
}

export function updateTrade(id: string, input: TradeInput): TradeRecord | null {
  const previous = getTrade(id);
  if (!previous) return null;
  assertSupportedPositions([input], previous);
  const db = getDatabase();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE trades SET
      symbol = ?, side = ?, status = ?, entry_date = ?, entry_time = ?,
      exit_date = ?, exit_time = ?, entry_price = ?, exit_price = ?,
      mark_price = ?, margin = ?, leverage = ?, trading_fees = ?,
      funding_fees = ?, stop_loss = ?, take_profit = ?, strategy = ?,
      notes = ?, updated_at = ?
     WHERE id = ?`,
  ).run(
    input.symbol,
    input.side,
    input.status,
    input.entryDate,
    input.entryTime,
    input.exitDate,
    input.exitTime,
    input.entryPrice,
    input.exitPrice,
    input.markPrice,
    input.margin,
    input.leverage,
    input.tradingFees,
    input.fundingFees,
    input.stopLoss,
    input.takeProfit,
    input.strategy,
    input.notes,
    now,
    id,
  );

  return getTrade(id);
}

export function deleteTrade(id: string): boolean {
  const db = getDatabase();
  const result = db.prepare("DELETE FROM trades WHERE id = ?").run(id);
  return result.changes > 0;
}

export function appendTrades(trades: TradeInput[]): number {
  assertSupportedPositions(trades);
  const db = getDatabase();
  const now = new Date().toISOString();
  const insert = db.prepare(INSERT_SQL);

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const trade of trades) {
      insert.run(...insertParams(randomUUID(), trade, now, now));
    }
    db.exec("COMMIT");
    return trades.length;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

interface Replacement {
  settings?: { initialBalance: number; currency: Currency };
  trades: RestoredTrade[];
}

export function replaceJournal(input: Replacement): void;
export function replaceJournal<T>(input: Replacement, beforeCommit: () => T): T;
export function replaceJournal<T>(input: Replacement, beforeCommit?: () => T) {
  assertSupportedPositions(input.trades, "restore");
  const db = getDatabase();
  const now = new Date().toISOString();
  const insert = db.prepare(INSERT_SQL);

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM trades").run();
    for (const trade of input.trades) {
      const createdAt = trade.createdAt ?? now;
      insert.run(...insertParams(trade.id ?? randomUUID(), trade, createdAt, trade.updatedAt ?? createdAt));
    }
    if (input.settings) {
      db.prepare(
        `UPDATE settings
         SET initial_balance = ?, currency = ?, updated_at = ?
         WHERE id = 1`,
      ).run(
        input.settings.initialBalance,
        input.settings.currency,
        now,
      );
    }
    // A large restore may fail while constructing the journal response.
    // Finish that synchronous work while rollback is still possible.
    const result = beforeCommit?.();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function resetDatabase(): void {
  const db = getDatabase();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM trades").run();
    db.prepare("DELETE FROM settings").run();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  migrate(db);
}

/** Test-only helper: close the connection so a new path can be selected. */
export function resetDatabaseForTests(): void {
  closeDatabase();
}
