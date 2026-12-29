import {
  dateTimeMs,
  isValidIsoDate,
  isValidTime,
  todayIsoUtc,
} from "@/lib/format";
import type {
  AppLanguage,
  Currency,
  ThemePreference,
  TradeInput,
  TradeSide,
  TradeStatus,
} from "@/lib/types";
import { isAppLanguage, isThemePreference } from "@/lib/preferences";

export interface ValidationResult {
  value: TradeInput | null;
  errors: Record<string, string>;
}

function readText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// Expand tiny prices printed in exponential notation for plain-decimal fields.
export function decimalText(value: number): string {
  const text = String(value);
  if (!text.includes("e")) return text;
  const [mantissa, exponent] = Math.abs(value).toString().split("e");
  const digits = mantissa.replace(".", "");
  const point = 1 + Number(exponent);
  const sign = value < 0 ? "-" : "";
  if (point <= 0) return sign + "0." + "0".repeat(-point) + digits;
  if (point >= digits.length) return sign + digits.padEnd(point, "0");
  return sign + digits.slice(0, point) + "." + digits.slice(point);
}

export function parseNumeric(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string" || value.trim() === "") return null;
  const cleaned = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (parsed === 0 && /[1-9]/.test(cleaned)) return null;
  return Number.isFinite(parsed) ? parsed : null;
}

function isProvided(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value !== "";
  return true;
}

function normalizeSide(value: unknown): TradeSide | null {
  const text = readText(value).toLowerCase();
  if (text === "long") return "Long";
  if (text === "short") return "Short";
  return null;
}

function normalizeStatus(value: unknown): TradeStatus | null {
  const text = readText(value).toLowerCase();
  if (text === "open") return "Open";
  if (text === "closed") return "Closed";
  return null;
}

export function normalizeCurrency(value: unknown): Currency | null {
  const text = readText(value).toUpperCase();
  if (text === "USD" || text === "USDT") return text;
  return null;
}

/**
 * `today` is the latest UTC calendar date accepted for a stored timestamp.
 * Callers validating local form input pass their local calendar date instead.
 */
export function validateTradeInput(
  raw: unknown,
  today = todayIsoUtc(),
): ValidationResult {
  const input = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const addError = (field: string, message: string) => {
    if (!errors[field]) errors[field] = message;
  };

  for (const field of [
    "entryPrice", "exitPrice", "markPrice", "margin", "leverage",
    "tradingFees", "fundingFees", "stopLoss", "takeProfit",
  ]) {
    if (isProvided(input[field]) && parseNumeric(input[field]) === null) {
      addError(field, "Use a decimal number with a dot and no grouping separators.");
    }
  }

  const symbol = readText(input.symbol).toUpperCase().replace(/\s+/g, "");
  if (!symbol) {
    addError("symbol", "Symbol is required.");
  } else if (!/^[A-Z0-9][A-Z0-9./_-]{1,19}$/.test(symbol)) {
    addError(
      "symbol",
      "Use 2–20 characters: letters, numbers, ., /, _ or -.",
    );
  }

  const side = normalizeSide(input.side);
  if (!side) addError("side", "Choose Long or Short.");

  const status = normalizeStatus(input.status);
  if (!status) addError("status", "Choose Open or Closed.");

  const entryDate = readText(input.entryDate);
  const entryTime = readText(input.entryTime) || "00:00";
  if (!isValidIsoDate(entryDate)) {
    addError("entryDate", "Enter a valid entry date.");
  } else if (entryDate > today) {
    addError("entryDate", "Entry date cannot be in the future.");
  }
  if (!isValidTime(entryTime)) {
    addError("entryTime", "Enter a valid entry time.");
  }

  const isClosed = status === "Closed";
  let exitDate = readText(input.exitDate);
  let exitTime = readText(input.exitTime) || "00:00";

  if (isClosed) {
    if (!isValidIsoDate(exitDate)) {
      addError("exitDate", "Closed trades need an exit date.");
    } else if (exitDate > today) {
      addError("exitDate", "Exit date cannot be in the future.");
    }
    if (!isValidTime(exitTime)) {
      addError("exitTime", "Enter a valid exit time.");
    }
    if (
      isValidIsoDate(entryDate) &&
      isValidIsoDate(exitDate) &&
      dateTimeMs(exitDate, exitTime) < dateTimeMs(entryDate, entryTime)
    ) {
      addError("exitDate", "Exit must be at or after the entry time.");
    }
  }

  const entryPrice = parseNumeric(input.entryPrice);
  if (entryPrice === null) {
    addError("entryPrice", "Entry price is required.");
  } else if (entryPrice <= 0) {
    addError("entryPrice", "Entry price must be greater than zero.");
  }

  let exitPrice: number | null = null;
  if (isClosed) {
    exitPrice = parseNumeric(input.exitPrice);
    if (exitPrice === null) {
      addError("exitPrice", "Exit price is required for closed trades.");
    } else if (exitPrice <= 0) {
      addError("exitPrice", "Exit price must be greater than zero.");
    }
  }

  let markPrice: number | null = null;
  if (!isClosed) {
    markPrice = parseNumeric(input.markPrice);
    if (isProvided(input.markPrice) && markPrice === null) {
      addError("markPrice", "Mark price must be a number.");
    } else {
      if (markPrice === null) {
        markPrice = entryPrice;
      }
      if (markPrice !== null && markPrice <= 0) {
        addError("markPrice", "Mark price must be greater than zero.");
      }
    }
  }

  const margin = parseNumeric(input.margin);
  if (margin === null) {
    addError("margin", "Margin is required.");
  } else if (margin <= 0) {
    addError("margin", "Margin must be greater than zero.");
  } else if (margin > 1_000_000_000) {
    addError("margin", "Margin is above the supported limit.");
  }

  const leverage = parseNumeric(input.leverage);
  if (leverage === null) {
    addError("leverage", "Leverage is required.");
  } else if (!Number.isInteger(leverage)) {
    addError("leverage", "Leverage must be a whole number.");
  } else if (leverage < 1 || leverage > 125) {
    addError("leverage", "Leverage must be between 1× and 125×.");
  }

  const tradingFees = parseNumeric(input.tradingFees);
  if (tradingFees === null) {
    addError("tradingFees", "Trading fees are required (use 0 if none).");
  } else if (tradingFees < 0) {
    addError("tradingFees", "Trading fees cannot be negative.");
  } else if (tradingFees > 1_000_000_000) {
    addError("tradingFees", "Trading fees are above the supported limit.");
  }

  // Funding can be negative: a negative amount is a credit received.
  let fundingFees = 0;
  const parsedFunding = parseNumeric(input.fundingFees);
  if (isProvided(input.fundingFees)) {
    if (parsedFunding === null) {
      addError("fundingFees", "Funding fees must be a number.");
    } else {
      fundingFees = parsedFunding;
    }
  }
  if (Math.abs(fundingFees) > 1_000_000_000) {
    addError("fundingFees", "Funding fees are above the supported limit.");
  }

  const stopLoss = parseNumeric(input.stopLoss);
  if (isProvided(input.stopLoss) && stopLoss === null) {
    addError("stopLoss", "Stop loss must be a number.");
  } else if (stopLoss !== null) {
    if (stopLoss <= 0) {
      addError("stopLoss", "Stop loss must be greater than zero.");
    } else if (side === "Long" && entryPrice !== null && stopLoss >= entryPrice) {
      addError("stopLoss", "Long stop loss must be below the entry price.");
    } else if (
      side === "Short" &&
      entryPrice !== null &&
      stopLoss <= entryPrice
    ) {
      addError("stopLoss", "Short stop loss must be above the entry price.");
    }
  }

  const takeProfit = parseNumeric(input.takeProfit);
  if (isProvided(input.takeProfit) && takeProfit === null) {
    addError("takeProfit", "Take profit must be a number.");
  } else if (takeProfit !== null) {
    if (takeProfit <= 0) {
      addError("takeProfit", "Take profit must be greater than zero.");
    } else if (
      side === "Long" &&
      entryPrice !== null &&
      takeProfit <= entryPrice
    ) {
      addError("takeProfit", "Long take profit must be above the entry price.");
    } else if (
      side === "Short" &&
      entryPrice !== null &&
      takeProfit >= entryPrice
    ) {
      addError("takeProfit", "Short take profit must be below the entry price.");
    }
  }

  // Guard against inconsistent position values before they reach the database.
  if (
    entryPrice !== null &&
    margin !== null &&
    leverage !== null &&
    margin > 0 &&
    leverage > 0
  ) {
    const notional = margin * leverage;
    if (!Number.isFinite(notional) || notional <= 0 || notional > 1e12) {
      addError("margin", "Position notional is outside the supported range.");
    }
  }

  const strategy = readText(input.strategy);
  if (!strategy) {
    addError("strategy", "Strategy is required.");
  } else if (strategy.length > 60) {
    addError("strategy", "Strategy must be 60 characters or fewer.");
  }

  const notes = typeof input.notes === "string" ? input.notes.trim() : "";
  if (notes.length > 2000) {
    addError("notes", "Notes must be 2,000 characters or fewer.");
  }

  if (Object.keys(errors).length > 0) {
    return { value: null, errors };
  }

  if (!isClosed) {
    exitDate = "";
    exitTime = "";
  }

  return {
    value: {
      symbol,
      side: side as TradeSide,
      status: status as TradeStatus,
      entryDate,
      entryTime,
      exitDate: isClosed ? exitDate : null,
      exitTime: isClosed ? exitTime : null,
      entryPrice: entryPrice as number,
      exitPrice: isClosed ? exitPrice : null,
      markPrice: isClosed ? null : markPrice,
      margin: margin as number,
      leverage: leverage as number,
      tradingFees: tradingFees as number,
      fundingFees,
      stopLoss,
      takeProfit,
      strategy,
      notes,
    },
    errors: {},
  };
}

export interface SettingsValidationResult {
  value: { initialBalance: number; currency: Currency } | null;
  errors: Record<string, string>;
}

export function validateSettingsInput(raw: unknown): SettingsValidationResult {
  const input = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const initialBalance = parseNumeric(input.initialBalance);
  const currency = normalizeCurrency(input.currency);

  if (initialBalance === null) {
    errors.initialBalance = isProvided(input.initialBalance)
      ? "Use a decimal number with a dot and no grouping separators."
      : "Initial balance is required.";
  } else if (initialBalance <= 0) {
    errors.initialBalance = "Initial balance must be greater than zero.";
  } else if (initialBalance > 1_000_000_000_000) {
    errors.initialBalance = "Initial balance is above the supported limit.";
  }

  if (!currency) {
    errors.currency = "Choose USD or USDT.";
  }

  if (Object.keys(errors).length > 0 || initialBalance === null || !currency) {
    return { value: null, errors };
  }

  return { value: { initialBalance, currency }, errors: {} };
}

export interface PreferencesValidationResult {
  value: { language: AppLanguage; theme: ThemePreference } | null;
  errors: Record<string, string>;
}

/**
 * Validates the interface language and theme. Kept separate from
 * {@link validateSettingsInput} so the account-settings contract (balance and
 * currency only) is unchanged.
 */
export function validatePreferencesInput(
  raw: unknown,
): PreferencesValidationResult {
  const input = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const language = input.language;
  const theme = input.theme;

  if (!isAppLanguage(language)) {
    errors.language = "Choose English or Persian.";
  }
  if (!isThemePreference(theme)) {
    errors.theme = "Choose light, dark, or system appearance.";
  }

  if (Object.keys(errors).length > 0) {
    return { value: null, errors };
  }

  return {
    value: { language: language as AppLanguage, theme: theme as ThemePreference },
    errors: {},
  };
}
