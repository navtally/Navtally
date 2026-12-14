import assert from "node:assert/strict";
import test from "node:test";

import { buildDashboardData } from "../lib/analytics";
import {
  formatStoredDateTime,
  localDateTimeExists,
  localDateTimeToUtc,
  localDateTimeToUtcPreserving,
  utcDateTimeToLocal,
} from "../lib/format";
import {
  DRAWDOWN_WARNING_THRESHOLD,
  drawdownWarning,
} from "../lib/presentation";
import type { JournalSettings, TradeRecord } from "../lib/types";

/*
 * Financial & Functional Correctness 005.
 *
 * Expected drawdown values come from the reference cases in the task, not from
 * the implementation: 1000 starting capital, then +1000 / −500 gives a 2000
 * peak, 1500 final balance, and 25% peak-to-trough. Every fixture below uses
 * margin 1000, leverage 10, and entry 100, so quantity is exactly 100 and a
 * price move of 1.00 changes net P&L by 100.
 */

let sequence = 0;

function settingsFor(initialBalance: number): JournalSettings {
  return {
    initialBalance,
    currency: "USD",
    language: "en",
    theme: "dark",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function closedTrade(
  netPnl: number,
  overrides: Partial<TradeRecord> = {},
): TradeRecord {
  sequence += 1;
  return {
    id: `trade-${String(sequence).padStart(3, "0")}`,
    symbol: "BTCUSDT",
    side: "Long",
    status: "Closed",
    entryDate: "2026-01-01",
    entryTime: "00:00",
    exitDate: "2026-01-01",
    exitTime: "01:00",
    entryPrice: 100,
    exitPrice: 100 + netPnl / 100,
    markPrice: null,
    margin: 1_000,
    leverage: 10,
    tradingFees: 0,
    fundingFees: 0,
    stopLoss: null,
    takeProfit: null,
    strategy: "Reference",
    notes: "",
    positionSize: 10_000,
    quantity: 100,
    createdAt: `2026-01-01T00:00:${String(sequence).padStart(2, "0")}.000Z`,
    updatedAt: `2026-01-01T00:00:${String(sequence).padStart(2, "0")}.000Z`,
    ...overrides,
  };
}

function openTrade(netPnl: number): TradeRecord {
  sequence += 1;
  return closedTrade(netPnl, {
    status: "Open",
    exitDate: null,
    exitTime: null,
    exitPrice: null,
    markPrice: 100 + netPnl / 100,
    entryDate: "2026-01-03",
    entryTime: "00:00",
  });
}

test("maximum drawdown follows individual trades, including same-day sequences", () => {
  const caseA = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { exitTime: "01:00" }),
      closedTrade(-500, { exitTime: "02:00" }),
    ],
    "2026-01-01",
  );
  assert.equal(caseA.summary.realizedBalance, 1_500);
  assert.equal(caseA.summary.maxDrawdown, 25);
  assert.equal(caseA.summary.maxDrawdownDays, 0);

  const caseB = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { exitTime: "01:00" }),
      closedTrade(-1_500, { exitTime: "02:00" }),
    ],
    "2026-01-01",
  );
  assert.equal(caseB.summary.realizedBalance, 500);
  assert.equal(caseB.summary.maxDrawdown, 75);
  assert.equal(caseB.summary.maxDrawdownDays, 0);
});

test("daily chart points preserve aggregation while drawdown uses the trade path", () => {
  const data = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { exitTime: "01:00" }),
      closedTrade(-500, { exitTime: "02:00" }),
    ],
    "2026-01-01",
  );

  const first = data.equityCurve.find((point) => point.date === "2026-01-01");
  assert.ok(first);
  assert.equal(first.dailyPnl, 500);
  assert.equal(first.tradeCount, 2);
  assert.equal(first.equity, 1_500);
  assert.equal(first.drawdown, 25);

  const baseline = data.equityCurve.find(
    (point) => point.date === "2025-12-31",
  );
  assert.ok(baseline);
  assert.equal(baseline.equity, 1_000);
  assert.equal(baseline.drawdown, 0);
});

test("drawdown edge cases: no trades, first loss, cross-day, recovery, open trades", () => {
  const empty = buildDashboardData(settingsFor(1_000), [], "2026-01-01");
  assert.equal(empty.summary.maxDrawdown, 0);
  assert.equal(empty.summary.maxDrawdownDays, 0);
  assert.deepEqual(empty.summary.sparklines.drawdown, [0]);

  const firstLoss = buildDashboardData(
    settingsFor(1_000),
    [closedTrade(-100)],
    "2026-01-01",
  );
  assert.equal(firstLoss.summary.maxDrawdown, 10);
  assert.equal(firstLoss.summary.maxDrawdownDays, 0);

  const crossDay = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { exitDate: "2026-01-01", exitTime: "01:00" }),
      closedTrade(-500, { exitDate: "2026-01-02", exitTime: "01:00" }),
    ],
    "2026-01-03",
  );
  assert.equal(crossDay.summary.maxDrawdown, 25);
  assert.equal(crossDay.summary.maxDrawdownDays, 1);

  const recovery = buildDashboardData(
    settingsFor(1_000),
    [closedTrade(-500), closedTrade(1_000, { exitTime: "02:00" })],
    "2026-01-01",
  );
  assert.equal(recovery.summary.realizedBalance, 1_500);
  assert.equal(recovery.summary.maxDrawdown, 50);

  const withOpen = buildDashboardData(
    settingsFor(1_000),
    [closedTrade(-500), openTrade(-5_000)],
    "2026-01-03",
  );
  assert.equal(withOpen.summary.maxDrawdown, 50);
  assert.equal(withOpen.summary.accountEquity, 500 - 5_000);
});

test("drawdown stays meaningful at zero and negative realized equity", () => {
  const zero = buildDashboardData(
    settingsFor(1_000),
    [closedTrade(-1_000)],
    "2026-01-01",
  );
  assert.equal(zero.summary.realizedBalance, 0);
  assert.equal(zero.summary.maxDrawdown, 100);

  const negative = buildDashboardData(
    settingsFor(1_000),
    [closedTrade(-1_000), closedTrade(-2_000, { exitTime: "02:00" })],
    "2026-01-01",
  );
  assert.equal(negative.summary.realizedBalance, -2_000);
  assert.equal(negative.summary.maxDrawdown, 300);
});

test("identical closing timestamps resolve by creation time, then id", () => {
  const sameTimestamp = { exitDate: "2026-01-01", exitTime: "01:00" };
  const winFirst = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, {
        ...sameTimestamp,
        createdAt: "2026-01-01T00:00:01.000Z",
      }),
      closedTrade(-500, {
        ...sameTimestamp,
        createdAt: "2026-01-01T00:00:02.000Z",
      }),
    ],
    "2026-01-01",
  );
  assert.equal(winFirst.summary.maxDrawdown, 25);

  const lossFirst = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, {
        ...sameTimestamp,
        createdAt: "2026-01-01T00:00:02.000Z",
      }),
      closedTrade(-500, {
        ...sameTimestamp,
        createdAt: "2026-01-01T00:00:01.000Z",
      }),
    ],
    "2026-01-01",
  );
  assert.equal(lossFirst.summary.maxDrawdown, 50);

  const sameCreated = "2026-01-01T00:00:01.000Z";
  const idFirst = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { ...sameTimestamp, createdAt: sameCreated, id: "a" }),
      closedTrade(-500, { ...sameTimestamp, createdAt: sameCreated, id: "b" }),
    ],
    "2026-01-01",
  );
  assert.equal(idFirst.summary.maxDrawdown, 25);
});

test("drawdown sparkline keeps an intraday peak-then-recovery drawdown", () => {
  const data = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(1_000, { exitTime: "01:00" }),
      closedTrade(-500, { exitTime: "02:00" }),
      closedTrade(1_000, { exitTime: "03:00" }),
    ],
    "2026-01-01",
  );

  assert.equal(data.summary.realizedBalance, 2_500);
  assert.equal(data.summary.maxDrawdown, 25);
  const lastPoint = data.equityCurve.find(
    (point) => point.date === "2026-01-01",
  );
  assert.ok(lastPoint);
  assert.equal(lastPoint.drawdown, 0);
  assert.ok(
    data.summary.sparklines.drawdown.includes(25),
    "sparkline must reflect the intraday drawdown that maxDrawdown reports",
  );
});

test("drawdown warning uses the fixed 20% threshold without implying enforcement", () => {
  assert.equal(DRAWDOWN_WARNING_THRESHOLD, 20);
  assert.deepEqual(drawdownWarning(19.9), { active: false, state: "below" });
  assert.deepEqual(drawdownWarning(20), { active: true, state: "at" });
  assert.deepEqual(drawdownWarning(25), { active: true, state: "above" });
});

// ── UTC timestamp contract ───────────────────────────────────────────────────

test("local wall clock converts to the correct UTC instant", () => {
  assert.deepEqual(
    localDateTimeToUtc("2026-06-15", "04:14", "Asia/Tehran"),
    { date: "2026-06-15", time: "00:44" },
  );
  assert.deepEqual(localDateTimeToUtc("2026-06-15", "12:00", "UTC"), {
    date: "2026-06-15",
    time: "12:00",
  });
  assert.deepEqual(
    localDateTimeToUtc("2026-01-15", "20:00", "America/New_York"),
    { date: "2026-01-16", time: "01:00" },
  );
  assert.deepEqual(
    localDateTimeToUtc("2026-01-01", "00:30", "Asia/Tehran"),
    { date: "2025-12-31", time: "21:00" },
  );
});

test("DST offsets are applied for the entered date, not a fixed offset", () => {
  assert.deepEqual(
    localDateTimeToUtc("2026-01-15", "12:00", "America/New_York"),
    { date: "2026-01-15", time: "17:00" },
  );
  assert.deepEqual(
    localDateTimeToUtc("2026-07-15", "12:00", "America/New_York"),
    { date: "2026-07-15", time: "16:00" },
  );
});

test("stored UTC values present in local time and round-trip through edit", () => {
  const stored = { date: "2026-06-15", time: "00:44" };
  const local = utcDateTimeToLocal(stored.date, stored.time, "Asia/Tehran");
  assert.deepEqual(local, { date: "2026-06-15", time: "04:14" });
  assert.deepEqual(
    localDateTimeToUtc(local.date, local.time, "Asia/Tehran"),
    stored,
  );

  assert.equal(
    formatStoredDateTime("2026-06-15", "00:44", "en", "Asia/Tehran"),
    "Jun 15 · 04:14",
  );
  assert.equal(
    formatStoredDateTime("2026-01-15", "01:00", "en", "America/New_York"),
    "Jan 14 · 20:00",
  );
});

test("equity chart calendar dates follow local presentation", () => {
  const data = buildDashboardData(
    settingsFor(1_000),
    [
      closedTrade(100, {
        entryDate: "2026-01-01",
        entryTime: "20:00",
        exitDate: "2026-01-01",
        exitTime: "21:00",
      }),
    ],
    "2026-01-02",
    "Asia/Tehran",
  );

  const point = data.equityCurve.find(
    (entry) => entry.date === "2026-01-02",
  );
  assert.ok(point, "21:00Z should bucket into the next local calendar day");
  assert.equal(point.equity, 1_100);
  // Best/Worst Day read the same local-date buckets as the chart.
  assert.equal(point.dailyPnl, 100);
  assert.equal(data.summary.bestDay, 100);
  assert.equal(data.summary.worstDay, 100);
});

// ── DST edge cases (005.1) ───────────────────────────────────────────────────

test("spring-forward gaps are detectable and resolve forward deterministically", () => {
  // New York skips 02:00–03:00 on 2026-03-08.
  const resolved = localDateTimeToUtc(
    "2026-03-08",
    "02:30",
    "America/New_York",
  );
  assert.deepEqual(resolved, { date: "2026-03-08", time: "07:30" });
  assert.deepEqual(
    utcDateTimeToLocal(resolved.date, resolved.time, "America/New_York"),
    { date: "2026-03-08", time: "03:30" },
    "gap resolution must land on the first valid later wall clock",
  );
  assert.equal(
    localDateTimeExists("2026-03-08", "02:30", "America/New_York"),
    false,
  );
  assert.equal(
    localDateTimeExists("2026-03-08", "03:30", "America/New_York"),
    true,
  );
});

test("fall-back ambiguity always chooses the earlier instant", () => {
  // New York 01:30 occurs at 05:30Z (EDT) and 06:30Z (EST).
  assert.deepEqual(
    localDateTimeToUtc("2026-11-01", "01:30", "America/New_York"),
    { date: "2026-11-01", time: "05:30" },
  );
  // Berlin 02:30 occurs at 00:30Z (CEST) and 01:30Z (CET).
  assert.deepEqual(
    localDateTimeToUtc("2026-10-25", "02:30", "Europe/Berlin"),
    { date: "2026-10-25", time: "00:30" },
  );
});

test("editing an unchanged ambiguous timestamp preserves the stored instant", () => {
  const stored = { date: "2026-11-01", time: "06:30" };
  const local = utcDateTimeToLocal(stored.date, stored.time, "America/New_York");
  assert.deepEqual(local, { date: "2026-11-01", time: "01:30" });

  // Re-converting the wall clock alone would pick the earlier occurrence.
  assert.deepEqual(
    localDateTimeToUtc(local.date, local.time, "America/New_York"),
    { date: "2026-11-01", time: "05:30" },
  );

  assert.deepEqual(
    localDateTimeToUtcPreserving(
      local.date,
      local.time,
      stored,
      "America/New_York",
    ),
    stored,
  );
  // A genuinely changed time still follows the earlier-occurrence policy.
  assert.deepEqual(
    localDateTimeToUtcPreserving(
      "2026-11-01",
      "02:00",
      stored,
      "America/New_York",
    ),
    { date: "2026-11-01", time: "07:00" },
  );
});
