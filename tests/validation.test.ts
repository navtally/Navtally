import assert from "node:assert/strict";
import test from "node:test";

import {
  validateSettingsInput,
  validateTradeInput,
} from "../lib/validation";

const TODAY = "2026-12-12";

function validLong(overrides: Record<string, unknown> = {}) {
  return {
    symbol: "btcusdt",
    side: "Long",
    status: "Closed",
    entryDate: "2026-12-01",
    entryTime: "09:30",
    exitDate: "2026-12-01",
    exitTime: "12:00",
    entryPrice: "100",
    exitPrice: "110",
    markPrice: "",
    margin: "1000",
    leverage: "5",
    tradingFees: "2",
    fundingFees: "-1",
    stopLoss: "95",
    takeProfit: "115",
    strategy: "Breakout",
    notes: "Clean setup",
    ...overrides,
  };
}

test("valid long trade normalizes symbol and numbers", () => {
  const result = validateTradeInput(validLong(), TODAY);

  assert.deepEqual(result.errors, {});
  assert.ok(result.value);
  assert.equal(result.value.symbol, "BTCUSDT");
  assert.equal(result.value.side, "Long");
  assert.equal(result.value.status, "Closed");
  assert.equal(result.value.entryPrice, 100);
  assert.equal(result.value.leverage, 5);
  assert.equal(result.value.fundingFees, -1);
  assert.equal(result.value.exitDate, "2026-12-01");
});

test("open trade clears exit data and defaults mark price", () => {
  const result = validateTradeInput(
    validLong({
      status: "Open",
      exitDate: "",
      exitTime: "",
      exitPrice: "",
      markPrice: "",
    }),
    TODAY,
  );

  assert.deepEqual(result.errors, {});
  assert.ok(result.value);
  assert.equal(result.value.status, "Open");
  assert.equal(result.value.exitDate, null);
  assert.equal(result.value.exitPrice, null);
  assert.equal(result.value.markPrice, 100);
});

test("future entry dates are rejected", () => {
  const result = validateTradeInput(
    validLong({ entryDate: "2027-01-01" }),
    TODAY,
  );

  assert.ok(result.errors.entryDate);
  assert.equal(result.value, null);
});

test("closed trades require an exit date and exit price", () => {
  const noDate = validateTradeInput(validLong({ exitDate: "" }), TODAY);
  assert.ok(noDate.errors.exitDate);

  const noPrice = validateTradeInput(validLong({ exitPrice: "" }), TODAY);
  assert.ok(noPrice.errors.exitPrice);
});

test("exit cannot happen before entry", () => {
  const result = validateTradeInput(
    validLong({
      exitDate: "2026-12-01",
      exitTime: "08:00",
    }),
    TODAY,
  );

  assert.equal(
    result.errors.exitDate,
    "Exit must be at or after the entry time.",
  );
});

test("symbol, margin, leverage, and fees are validated", () => {
  assert.ok(validateTradeInput(validLong({ symbol: "!" }), TODAY).errors.symbol);
  assert.ok(validateTradeInput(validLong({ margin: "0" }), TODAY).errors.margin);
  assert.ok(
    validateTradeInput(validLong({ leverage: "0" }), TODAY).errors.leverage,
  );
  assert.ok(
    validateTradeInput(validLong({ leverage: "126" }), TODAY).errors.leverage,
  );
  assert.ok(
    validateTradeInput(validLong({ leverage: "2.5" }), TODAY).errors.leverage,
  );
  assert.ok(
    validateTradeInput(validLong({ tradingFees: "-1" }), TODAY).errors
      .tradingFees,
  );
});

test("long stop loss and take profit must bracket entry", () => {
  assert.ok(
    validateTradeInput(validLong({ stopLoss: "105" }), TODAY).errors.stopLoss,
  );
  assert.ok(
    validateTradeInput(validLong({ takeProfit: "95" }), TODAY).errors.takeProfit,
  );
});

test("short stop loss and take profit must bracket entry in reverse", () => {
  const short = {
    side: "Short",
    stopLoss: "105",
    takeProfit: "95",
  };
  assert.deepEqual(validateTradeInput(validLong(short), TODAY).errors, {});

  assert.ok(
    validateTradeInput(
      validLong({ ...short, stopLoss: "95" }),
      TODAY,
    ).errors.stopLoss,
  );
  assert.ok(
    validateTradeInput(
      validLong({ ...short, takeProfit: "105" }),
      TODAY,
    ).errors.takeProfit,
  );
});

test("funding can be a credit but must be numeric", () => {
  assert.equal(
    validateTradeInput(validLong({ fundingFees: "-12.5" }), TODAY).errors
      .fundingFees,
    undefined,
  );
  assert.ok(
    validateTradeInput(validLong({ fundingFees: "abc" }), TODAY).errors
      .fundingFees,
  );
});

test("strategy and notes limits are enforced", () => {
  assert.ok(
    validateTradeInput(validLong({ strategy: "" }), TODAY).errors.strategy,
  );
  assert.ok(
    validateTradeInput(validLong({ notes: "x".repeat(2001) }), TODAY).errors
      .notes,
  );
});

test("settings require a positive starting balance and known currency", () => {
  assert.deepEqual(
    validateSettingsInput({ initialBalance: "25000", currency: "USDT" }),
    { value: { initialBalance: 25000, currency: "USDT" }, errors: {} },
  );
  assert.ok(
    validateSettingsInput({ initialBalance: "0", currency: "USD" }).errors
      .initialBalance,
  );
  assert.ok(
    validateSettingsInput({ initialBalance: "100", currency: "EUR" }).errors
      .currency,
  );
});
