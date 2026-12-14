import assert from "node:assert/strict";
import test from "node:test";

import {
  calculatePosition,
  holdingMinutes,
  outcomeFromPnl,
} from "../lib/finance";

test("long position at 1x calculates PnL from notional size", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 110,
    margin: 1_000,
    leverage: 1,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.positionSize, 1_000);
  assert.equal(result.quantity, 10);
  assert.equal(result.grossPnl, 100);
  assert.equal(result.netPnl, 100);
  assert.equal(result.roi, 10);
});

test("long 5x leverage is applied once, not twice", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 110,
    margin: 1_000,
    leverage: 5,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.positionSize, 5_000);
  assert.equal(result.quantity, 50);
  assert.equal(result.grossPnl, 500);
  assert.equal(result.netPnl, 500);
  assert.equal(result.roi, 50);
  // A double leverage bug would produce 2,500 PnL and 250% ROI.
  assert.notEqual(result.netPnl, 2_500);
});

test("short 3x profits when price falls", () => {
  const result = calculatePosition({
    side: "Short",
    status: "Closed",
    entryPrice: 200,
    exitPrice: 180,
    margin: 600,
    leverage: 3,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.positionSize, 1_800);
  assert.equal(result.quantity, 9);
  assert.equal(result.grossPnl, 180);
  assert.equal(result.netPnl, 180);
  assert.equal(result.roi, 30);
});

test("short 2x loses when price rises", () => {
  const result = calculatePosition({
    side: "Short",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 110,
    margin: 500,
    leverage: 2,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.grossPnl, -100);
  assert.equal(result.netPnl, -100);
  assert.equal(result.roi, -20);
});

test("fees, funding, and break-even are included in net PnL", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 105,
    margin: 1_000,
    leverage: 2,
    tradingFees: 4,
    fundingFees: 2,
  });

  assert.equal(result.positionSize, 2_000);
  assert.equal(result.quantity, 20);
  assert.equal(result.grossPnl, 100);
  assert.equal(result.netPnl, 94);
  assert.equal(result.roi, 9.4);
  assert.equal(result.breakEvenPrice, 100.3);
});

test("negative funding is a credit to the trader", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 105,
    margin: 1_000,
    leverage: 2,
    tradingFees: 4,
    fundingFees: -3,
  });

  assert.equal(result.netPnl, 99);
  assert.equal(result.breakEvenPrice, 100.05);
});

test("breakeven after fees produces a zero result", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 100,
    exitPrice: 100.3,
    margin: 1_000,
    leverage: 2,
    tradingFees: 6,
    fundingFees: 0,
  });

  assert.equal(result.grossPnl, 6);
  assert.equal(result.netPnl, 0);
  assert.equal(result.breakEvenPrice, 100.3);
  assert.equal(outcomeFromPnl(result.netPnl), "Breakeven");
});

test("open positions use mark price for unrealized PnL", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Open",
    entryPrice: 100,
    markPrice: 125,
    margin: 100,
    leverage: 2,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.positionSize, 200);
  assert.equal(result.quantity, 2);
  assert.equal(result.grossPnl, 50);
  assert.equal(result.netPnl, 50);
  assert.equal(result.roi, 50);
});

test("open short uses mark price in the correct direction", () => {
  const result = calculatePosition({
    side: "Short",
    status: "Open",
    entryPrice: 100,
    markPrice: 90,
    margin: 1_000,
    leverage: 1,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.equal(result.grossPnl, 100);
  assert.equal(result.netPnl, 100);
});

test("invalid sizing inputs return a safe zero result", () => {
  const result = calculatePosition({
    side: "Long",
    status: "Closed",
    entryPrice: 0,
    exitPrice: 10,
    margin: 0,
    leverage: 5,
    tradingFees: 0,
    fundingFees: 0,
  });

  assert.deepEqual(result, {
    positionSize: 0,
    quantity: 0,
    grossPnl: 0,
    netPnl: 0,
    roi: 0,
    returnOnNotional: 0,
    breakEvenPrice: 0,
  });
});

test("outcome boundaries treat tiny values as breakeven", () => {
  assert.equal(outcomeFromPnl(0.01), "Win");
  assert.equal(outcomeFromPnl(-0.01), "Loss");
  assert.equal(outcomeFromPnl(0), "Breakeven");
});

test("holding time is calculated from entry and exit timestamps", () => {
  assert.equal(
    holdingMinutes("2026-01-01", "10:00", "2026-01-01", "12:30"),
    150,
  );
  assert.equal(holdingMinutes("2026-01-01", "10:00", null, null), null);
});
