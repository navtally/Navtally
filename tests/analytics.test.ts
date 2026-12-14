import assert from "node:assert/strict";
import test from "node:test";

import { buildDashboardData, buildTradeView } from "../lib/analytics";
import type {
  JournalSettings,
  TradeRecord,
} from "../lib/types";

const settings: JournalSettings = {
  initialBalance: 10_000,
  currency: "USD",
  language: "en",
  theme: "dark",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

let sequence = 0;

function record(overrides: Partial<TradeRecord> = {}): TradeRecord {
  sequence += 1;
  return {
    id: `trade-${sequence}`,
    symbol: "BTCUSDT",
    side: "Long",
    status: "Closed",
    entryDate: "2026-01-01",
    entryTime: "00:00",
    exitDate: "2026-01-01",
    exitTime: "01:00",
    entryPrice: 100,
    exitPrice: 110,
    markPrice: null,
    margin: 1_000,
    leverage: 5,
    tradingFees: 0,
    fundingFees: 0,
    stopLoss: null,
    takeProfit: null,
    strategy: "Trend",
    notes: "",
    positionSize: 5_000,
    quantity: 50,
    createdAt: `2026-01-01T00:00:${String(sequence).padStart(2, "0")}.000Z`,
    updatedAt: `2026-01-01T00:00:${String(sequence).padStart(2, "0")}.000Z`,
    ...overrides,
  };
}

function closedLoss(overrides: Partial<TradeRecord> = {}): TradeRecord {
  return record({
    side: "Short",
    entryDate: "2026-01-02",
    entryTime: "00:00",
    exitDate: "2026-01-02",
    exitTime: "02:00",
    margin: 1_000,
    leverage: 2,
    strategy: "Mean reversion",
    ...overrides,
  });
}

function breakeven(overrides: Partial<TradeRecord> = {}): TradeRecord {
  return record({
    entryDate: "2026-01-03",
    entryTime: "00:00",
    exitDate: "2026-01-03",
    exitTime: "03:00",
    margin: 1_000,
    leverage: 1,
    exitPrice: 101,
    tradingFees: 10,
    ...overrides,
  });
}

const openTrade = (overrides: Partial<TradeRecord> = {}): TradeRecord =>
  record({
    status: "Open",
    entryDate: "2026-01-04",
    entryTime: "00:00",
    exitDate: null,
    exitTime: null,
    exitPrice: null,
    markPrice: 125,
    margin: 100,
    leverage: 2,
    strategy: "Breakout",
    ...overrides,
  });

test("dashboard recalculates realized metrics, open equity, and strategies", () => {
  const data = buildDashboardData(
    settings,
    [
      record(),
      closedLoss(),
      breakeven(),
      openTrade(),
    ],
    "2026-01-10",
  );

  assert.equal(data.summary.realizedPnl, 300);
  assert.equal(data.summary.realizedBalance, 10_300);
  assert.equal(data.summary.openUnrealizedPnl, 50);
  assert.equal(data.summary.accountEquity, 10_350);
  assert.equal(data.summary.openMargin, 100);
  assert.equal(data.summary.openPositions, 1);
  assert.equal(data.summary.totalTrades, 4);
  assert.equal(data.summary.closedTrades, 3);
  assert.equal(data.summary.wins, 1);
  assert.equal(data.summary.losses, 1);
  assert.equal(data.summary.breakevens, 1);
  assert.ok(Math.abs(data.summary.winRate - 33.3333) < 0.01);
  assert.equal(data.summary.grossProfit, 500);
  assert.equal(data.summary.grossLoss, 200);
  assert.equal(data.summary.profitFactor, 2.5);
  assert.equal(data.summary.averageWin, 500);
  assert.equal(data.summary.averageLoss, -200);
  assert.equal(data.summary.averageHoldMinutes, 120);
  assert.equal(data.summary.bestTrade, 500);
  assert.equal(data.summary.worstTrade, -200);
  assert.equal(data.summary.bestDay, 500);
  assert.equal(data.summary.worstDay, -200);
  assert.equal(data.summary.currentStreak, null);
  assert.ok(Math.abs(data.summary.maxDrawdown - 1.9048) < 0.01);
  assert.equal(data.summary.maxDrawdownDays, 1);

  assert.equal(data.strategies[0].strategy, "Trend");
  assert.equal(data.strategies[0].pnl, 500);
  assert.equal(data.strategies[0].trades, 2);
  assert.equal(data.strategies[0].wins, 1);
});

test("equity curve starts at initial capital and compounds closed PnL", () => {
  const data = buildDashboardData(
    settings,
    [record(), closedLoss(), breakeven()],
    "2026-01-05",
  );

  const jan1 = data.equityCurve.find((point) => point.date === "2026-01-01");
  const jan2 = data.equityCurve.find((point) => point.date === "2026-01-02");
  const jan3 = data.equityCurve.find((point) => point.date === "2026-01-03");
  const jan5 = data.equityCurve.find((point) => point.date === "2026-01-05");

  assert.ok(jan1);
  assert.ok(jan2);
  assert.ok(jan3);
  assert.ok(jan5);
  assert.equal(jan1.equity, 10_500);
  assert.equal(jan2.equity, 10_300);
  assert.equal(jan3.equity, 10_300);
  assert.equal(jan5.equity, 10_300);
  assert.equal(jan5.dailyPnl, 0);
  assert.equal(data.equityCurve[0].date, "2025-12-31");
  assert.equal(data.equityCurve[0].equity, 10_000);
});

test("maximum drawdown uses peak-to-trough realized equity", () => {
  const data = buildDashboardData(
    settings,
    [
      record(),
      record({
        entryDate: "2026-01-02",
        entryTime: "00:00",
        exitDate: "2026-01-02",
        exitTime: "01:00",
        margin: 1_000,
        leverage: 10,
        exitPrice: 90,
      }),
      record({
        entryDate: "2026-01-03",
        entryTime: "00:00",
        exitDate: "2026-01-03",
        exitTime: "01:00",
        margin: 1_000,
        leverage: 10,
        exitPrice: 102,
      }),
    ],
    "2026-01-05",
  );

  assert.equal(data.summary.realizedPnl, -300);
  assert.equal(data.summary.realizedBalance, 9_700);
  assert.ok(Math.abs(data.summary.maxDrawdown - 9.5238) < 0.01);
  assert.equal(data.summary.maxDrawdownDays, 1);
});

test("empty journal has a clean zero state", () => {
  const data = buildDashboardData(settings, [], "2026-01-10");

  assert.deepEqual(data.equityCurve, []);
  assert.equal(data.summary.realizedBalance, 10_000);
  assert.equal(data.summary.accountEquity, 10_000);
  assert.equal(data.summary.totalTrades, 0);
  assert.equal(data.summary.winRate, 0);
  assert.equal(data.summary.profitFactor, null);
  assert.equal(data.summary.maxDrawdown, 0);
  assert.deepEqual(data.strategies, []);
  assert.deepEqual(data.summary.sparklines.equity, [10_000]);
});

test("open-only journal keeps realized balance flat and adds unrealized equity", () => {
  const data = buildDashboardData(settings, [openTrade()], "2026-01-10");

  assert.equal(data.summary.realizedBalance, 10_000);
  assert.equal(data.summary.realizedPnl, 0);
  assert.equal(data.summary.openUnrealizedPnl, 50);
  assert.equal(data.summary.accountEquity, 10_050);
  assert.equal(data.summary.closedTrades, 0);
  assert.deepEqual(data.equityCurve, []);
});

test("win rate includes breakeven trades in the closed denominator", () => {
  const data = buildDashboardData(
    settings,
    [record(), breakeven()],
    "2026-01-10",
  );

  assert.equal(data.summary.winRate, 50);
  assert.equal(data.summary.profitFactor, null);
});

test("current streak counts consecutive matching outcomes", () => {
  const data = buildDashboardData(
    settings,
    [
      record({ exitDate: "2026-01-01", exitTime: "01:00" }),
      record({ exitDate: "2026-01-02", exitTime: "01:00" }),
      closedLoss({ exitDate: "2026-01-03", exitTime: "01:00" }),
      closedLoss({ exitDate: "2026-01-04", exitTime: "01:00" }),
      closedLoss({ exitDate: "2026-01-05", exitTime: "01:00" }),
    ],
    "2026-01-10",
  );

  assert.deepEqual(data.summary.currentStreak, { outcome: "Loss", count: 3 });
});

test("trade view computes outcome and duration for closed trades", () => {
  const view = buildTradeView(record());

  assert.equal(view.netPnl, 500);
  assert.equal(view.outcome, "Win");
  assert.equal(view.durationMinutes, 60);
  assert.equal(view.quantity, 50);
});
