import { calculatePosition } from "@/lib/finance";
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
  TradeRecord,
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

const PRECISION_ERROR = "Use at most 15 significant digits and 18 decimal places.";

// SQLite REAL and JS numbers share binary64 storage. Count meaningful
// digits, ignoring padding but retaining leading fractional zeros for scale.
function supportedPrecision(text: string): boolean {
  const [mantissa, exponent = "0"] = text.toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  const digits = (whole + fraction).replace(/^[+-]?0*/, "");
  let count = digits.length;
  while (count > 0 && digits[count - 1] === "0") count--;
  const places = fraction.length - Number(exponent) - (digits.length - count);
  return !count || (count <= 15 && places <= 18 && count - places <= 15);
}

// A v1 export uses JSON.stringify's shortest round-tripping binary64 token.
// Keep noncanonical excess digits as text so JSON.parse cannot silently
// collapse a changed value onto the existing number before field validation.
export function parseJournalJson(text: string): unknown {
  return JSON.parse(text, (_key, value, context?: { source?: string }) => {
    if (
      typeof value === "number" && context?.source &&
      !supportedPrecision(context.source) && context.source !== JSON.stringify(value)
    ) {
      return context.source;
    }
    return value;
  });
}

export function parseNumeric(value: unknown, stored?: unknown): number | null {
  // Permit the original binary64 value or its unchanged plain-decimal form.
  // Never compare a newly entered string after coercing it to a double.
  if (typeof stored === "number" && Number.isFinite(stored)) {
    const text = decimalText(stored);
    if ((Object.is(value, stored) || value === text) && Object.is(Number(text), stored)) {
      return stored;
    }
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && supportedPrecision(String(value)) ? value : null;
  }
  if (typeof value !== "string" || value.trim() === "") return null;
  const cleaned = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(cleaned)) return null;
  if (!supportedPrecision(cleaned)) return null;
  const parsed = Number(cleaned);
  if (parsed === 0 && /[1-9]/.test(cleaned)) return null;
  return Number.isFinite(parsed) ? parsed : null;
}

function numericError(value: unknown): string {
  if (typeof value === "number" || (typeof value === "string" &&
    /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim()))) {
    return PRECISION_ERROR;
  }
  return "Use a decimal number with a dot and no grouping separators.";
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
  previous?: TradeInput | null,
): ValidationResult {
  const input = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const addError = (field: string, message: string) => {
    if (!errors[field]) errors[field] = message;
  };

  const numeric = (field: keyof TradeInput) =>
    parseNumeric(input[field], previous?.[field]);
  for (const field of [
    "entryPrice", "exitPrice", "markPrice", "margin", "leverage",
    "tradingFees", "fundingFees", "stopLoss", "takeProfit",
  ] as const) {
    if (isProvided(input[field]) && numeric(field) === null) {
      addError(field, numericError(input[field]));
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

  const entryPrice = numeric("entryPrice");
  if (entryPrice === null) {
    addError("entryPrice", "Entry price is required.");
  } else if (entryPrice <= 0) {
    addError("entryPrice", "Entry price must be greater than zero.");
  }

  let exitPrice: number | null = null;
  if (isClosed) {
    exitPrice = numeric("exitPrice");
    if (exitPrice === null) {
      addError("exitPrice", "Exit price is required for closed trades.");
    } else if (exitPrice <= 0) {
      addError("exitPrice", "Exit price must be greater than zero.");
    }
  }

  let markPrice: number | null = null;
  if (!isClosed) {
    markPrice = numeric("markPrice");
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

  const margin = numeric("margin");
  if (margin === null) {
    addError("margin", "Margin is required.");
  } else if (margin <= 0) {
    addError("margin", "Margin must be greater than zero.");
  } else if (margin > 1_000_000_000) {
    addError("margin", "Margin is above the supported limit.");
  }

  const leverage = numeric("leverage");
  if (leverage === null) {
    addError("leverage", "Leverage is required.");
  } else if (!Number.isInteger(leverage)) {
    addError("leverage", "Leverage must be a whole number.");
  } else if (leverage < 1 || leverage > 125) {
    addError("leverage", "Leverage must be between 1× and 125×.");
  }

  const tradingFees = numeric("tradingFees");
  if (tradingFees === null) {
    addError("tradingFees", "Trading fees are required (use 0 if none).");
  } else if (tradingFees < 0) {
    addError("tradingFees", "Trading fees cannot be negative.");
  } else if (tradingFees > 1_000_000_000) {
    addError("tradingFees", "Trading fees are above the supported limit.");
  }

  // Funding can be negative: a negative amount is a credit received.
  let fundingFees = 0;
  const parsedFunding = numeric("fundingFees");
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

  const stopLoss = numeric("stopLoss");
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

  const takeProfit = numeric("takeProfit");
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

  const value: TradeInput = {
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
  };
  const metricErrors = positionErrors(value);
  return Object.keys(metricErrors).length
    ? { value: null, errors: metricErrors }
    : { value, errors: {} };
}

// Check the actual reporting values, including the unrounded size/entry
// ratio: the display helper historically maps infinite quantities to zero.
function positionErrors(input: TradeInput): Record<string, string> {
  const metrics = calculatePosition(input);
  const valuation = input.status === "Closed" ? "exitPrice" : "markPrice";
  const quantity = (input.margin * input.leverage) / input.entryPrice;
  if (!Number.isFinite(metrics.positionSize) || metrics.positionSize <= 0) {
    return { margin: "Position size must remain positive at eight decimal places." };
  }
  if (!Number.isFinite(quantity) || quantity > Number.MAX_SAFE_INTEGER ||
      !Number.isFinite(metrics.quantity) || metrics.quantity <= 0) {
    return { entryPrice: "Calculated quantity is outside the supported range. Check entry price and margin." };
  }
  // Cent and four-place percentage reports need safe scaled integer units.
  if (![metrics.grossPnl, metrics.netPnl].every((n) =>
    Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER / 100
  )) {
    return { [valuation]: "Calculated P&L exceeds cent precision. Check prices, margin and fees." };
  }
  if (![metrics.roi, metrics.returnOnNotional].every((n) =>
    Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER / 10_000
  )) {
    return { margin: "Calculated return exceeds supported precision. Check margin, prices and fees." };
  }
  if (!Number.isFinite(metrics.breakEvenPrice) ||
      Math.abs(metrics.breakEvenPrice) > Number.MAX_SAFE_INTEGER) {
    return { entryPrice: "Calculated break-even price is outside the supported range." };
  }
  return {};
}

// Input-only rows (including CSV replacements) have no stored identity.
export function snapshotBaseline(row: TradeInput & Partial<TradeRecord>): TradeInput | undefined {
  return row?.id && row.createdAt && row.updatedAt ? row : undefined;
}

// Repository callers can bypass the HTTP layer. Preflight the entire batch
// before opening a write transaction, including replacement deletes.
export function assertSupportedPositions(
  trades: TradeInput[],
  source?: TradeInput | "restore",
) {
  for (const trade of trades) {
    // Only the restore path carries validated snapshot numbers. Edits use
    // the original database record; creates and CSV imports have no baseline.
    const previous = source === "restore" ? snapshotBaseline(trade) : source;
    const result = validateTradeInput(trade, undefined, previous);
    if (!result.value) {
      throw new RangeError(Object.entries(result.errors)
        .map(([field, message]) => field + ": " + message).join(" "));
    }
  }
}

export interface SettingsValidationResult {
  value: { initialBalance: number; currency: Currency } | null;
  errors: Record<string, string>;
}

export function validateSettingsInput(raw: unknown, previousBalance?: number): SettingsValidationResult {
  const input = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const initialBalance = parseNumeric(input.initialBalance, previousBalance);
  const currency = normalizeCurrency(input.currency);

  if (initialBalance === null) {
    errors.initialBalance = isProvided(input.initialBalance)
      ? numericError(input.initialBalance)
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
