import type { AppLanguage, Currency } from "@/lib/types";

const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  USDT: "₮",
};

export function currencySymbol(currency: Currency): string {
  return CURRENCY_SYMBOL[currency];
}

export function intlLocale(language: AppLanguage): string {
  return language === "fa" ? "fa-IR" : "en-US";
}

/**
 * Left-to-right isolate (U+2066 … U+2069).
 *
 * Signed money and percent strings start with a neutral glyph (`-`, `+`, `$`,
 * `₮`). In an RTL paragraph the bidi algorithm would otherwise move that leading
 * glyph to the far side of the digits, producing `39.19$-` instead of `-$39.19`.
 * Wrapping the already-formatted value in an LRI … PDI pair keeps the exact
 * logical order while leaving the surrounding Persian sentence flowing RTL.
 */
const LRI = "\u2066";
const PDI = "\u2069";

function isolate(value: string, language: AppLanguage): string {
  return language === "fa" ? `${LRI}${value}${PDI}` : value;
}

/**
 * Every display formatter accepts an optional trailing `language`. The default
 * `"en"` path is byte-for-byte identical to the original English formatting, so
 * existing UI and tests are unaffected. Persian (`fa`) uses `Intl` with the
 * `fa-IR` locale, which yields Persian digits and Jalali calendar dates.
 */
export function formatMoney(
  value: number,
  currency: Currency = "USD",
  options: { decimals?: 0 | 2; signed?: boolean } = {},
  language: AppLanguage = "en",
): string {
  const { decimals = 2, signed = false } = options;
  const safeValue = Number.isFinite(value) ? value : 0;
  const absolute = new Intl.NumberFormat(intlLocale(language), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(safeValue));
  const formatted = `${CURRENCY_SYMBOL[currency]}${absolute}`;

  if (safeValue < 0) return isolate(`-${formatted}`, language);
  return isolate(signed && safeValue > 0 ? `+${formatted}` : formatted, language);
}

export function formatCompactMoney(
  value: number,
  currency: Currency = "USD",
  language: AppLanguage = "en",
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  const sign = safeValue < 0 ? "-" : "";
  const absolute = Math.abs(safeValue);
  const symbol = CURRENCY_SYMBOL[currency];

  if (language === "fa") {
    const compact = new Intl.NumberFormat("fa-IR", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(absolute);
    return isolate(`${sign}${symbol}${compact}`, language);
  }

  if (absolute >= 1_000_000) {
    return `${sign}${symbol}${(absolute / 1_000_000).toFixed(2)}M`;
  }

  if (absolute >= 1_000) {
    return `${sign}${symbol}${(absolute / 1_000).toFixed(1)}K`;
  }

  return `${sign}${symbol}${absolute.toFixed(0)}`;
}

export function formatPercent(
  value: number,
  options: { decimals?: number; signed?: boolean } = {},
  language: AppLanguage = "en",
): string {
  const { decimals = 1, signed = false } = options;
  const safeValue = Number.isFinite(value) ? value : 0;
  const prefix = signed && safeValue > 0 ? "+" : "";

  if (language === "fa") {
    const number = new Intl.NumberFormat("fa-IR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(safeValue);
    return isolate(`${prefix}${number}٪`, language);
  }

  return `${prefix}${safeValue.toFixed(decimals)}%`;
}

export function formatNumber(
  value: number,
  decimals = 0,
  language: AppLanguage = "en",
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(intlLocale(language), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeValue);
}

export function formatQuantity(
  value: number,
  language: AppLanguage = "en",
): string {
  if (!Number.isFinite(value)) return formatNumber(0, 0, language);
  return new Intl.NumberFormat(intlLocale(language), {
    minimumFractionDigits: 0,
    maximumFractionDigits: 8,
  }).format(value);
}

export function formatPrice(
  value: number,
  language: AppLanguage = "en",
): string {
  if (!Number.isFinite(value)) return formatNumber(0, 0, language);
  const absolute = Math.abs(value);
  const decimals =
    absolute >= 1_000 ? 2 : absolute >= 1 ? 4 : absolute >= 0.01 ? 6 : 8;

  return new Intl.NumberFormat(intlLocale(language), {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatShortDate(
  date: string,
  language: AppLanguage = "en",
): string {
  return new Intl.DateTimeFormat(intlLocale(language), {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatLongDate(
  date: string,
  language: AppLanguage = "en",
): string {
  return new Intl.DateTimeFormat(intlLocale(language), {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatDateTime(
  date: string,
  time: string | null,
  language: AppLanguage = "en",
): string {
  if (!time) return formatShortDate(date, language);
  return `${formatShortDate(date, language)} · ${formatTime(time, language)}`;
}

/**
 * Render a stored UTC timestamp in the device's local time. Trade records keep
 * their UTC date/time in storage; only presentation is localized.
 */
export function formatStoredDateTime(
  date: string,
  time: string | null,
  language: AppLanguage = "en",
  timeZone: string = localTimeZone(),
): string {
  const local = utcDateTimeToLocal(date, time ?? "00:00", timeZone);
  if (!time) return formatShortDate(local.date, language);
  return `${formatShortDate(local.date, language)} · ${formatTime(local.time, language)}`;
}

export function formatStoredLongDate(
  date: string,
  time: string,
  language: AppLanguage = "en",
  timeZone: string = localTimeZone(),
): string {
  const local = utcDateTimeToLocal(date, time, timeZone);
  return formatLongDate(local.date, language);
}

/**
 * Localizes a stored `HH:MM` clock value for display only. The raw string stays
 * untouched in form state, storage and API payloads.
 */
export function formatTime(
  time: string,
  language: AppLanguage = "en",
): string {
  if (language === "en" || !/^\d{1,2}:\d{2}$/.test(time)) return time;
  return time.replace(/[0-9]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]);
}

/**
 * Leverage reads as a multiplier (`10×` / `۱۰×`). The `×` is a neutral glyph, so
 * in an RTL paragraph the bidi algorithm would push it to the far side of the
 * digits and render `×۱۰`. An isolate keeps the number-then-sign order.
 */
export function formatLeverage(
  value: number,
  language: AppLanguage = "en",
): string {
  return isolate(`${formatNumber(value, 0, language)}×`, language);
}

/** A dimensionless ratio rendered with a trailing multiplier sign. */
export function formatFactor(
  value: number,
  decimals: number,
  language: AppLanguage = "en",
): string {
  return isolate(`${formatNumber(value, decimals, language)}×`, language);
}

export function formatDuration(
  minutes: number | null,
  language: AppLanguage = "en",
): string {
  if (minutes === null || !Number.isFinite(minutes) || minutes < 0) return "—";
  const nf = (value: number) =>
    new Intl.NumberFormat(intlLocale(language), {
      maximumFractionDigits: 0,
    }).format(value);
  const units =
    language === "fa"
      ? { minute: "دقیقه", hour: "ساعت", day: "روز" }
      : { minute: "m", hour: "h", day: "d" };
  const part = (amount: number, unit: string) =>
    language === "fa"
      ? `${nf(amount)} ${unit}`
      : `${nf(amount)}${unit}`;

  if (minutes < 60) return part(Math.round(minutes), units.minute);
  const hours = Math.floor(minutes / 60);
  const remaining = Math.round(minutes % 60);
  if (hours < 24) {
    return remaining > 0
      ? `${part(hours, units.hour)} ${part(remaining, units.minute)}`
      : part(hours, units.hour);
  }
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours > 0
    ? `${part(days, units.day)} ${part(remainingHours, units.hour)}`
    : part(days, units.day);
}

/**
 * Formatters bound to a single language. Components consume these through the
 * app provider so switching language re-renders numbers and dates without
 * touching stored data.
 */
export function makeFormatters(language: AppLanguage) {
  return {
    formatMoney: (
      value: number,
      currency: Currency = "USD",
      options: { decimals?: 0 | 2; signed?: boolean } = {},
    ) => formatMoney(value, currency, options, language),
    formatCompactMoney: (value: number, currency: Currency = "USD") =>
      formatCompactMoney(value, currency, language),
    formatPercent: (
      value: number,
      options: { decimals?: number; signed?: boolean } = {},
    ) => formatPercent(value, options, language),
    formatNumber: (value: number, decimals = 0) =>
      formatNumber(value, decimals, language),
    formatQuantity: (value: number) => formatQuantity(value, language),
    formatPrice: (value: number) => formatPrice(value, language),
    formatShortDate: (date: string) => formatShortDate(date, language),
    formatLongDate: (date: string) => formatLongDate(date, language),
    formatDateTime: (date: string, time: string | null) =>
      formatDateTime(date, time, language),
    formatStoredDateTime: (date: string, time: string | null) =>
      formatStoredDateTime(date, time, language),
    formatStoredLongDate: (date: string, time: string) =>
      formatStoredLongDate(date, time, language),
    formatTime: (time: string) => formatTime(time, language),
    formatLeverage: (value: number) => formatLeverage(value, language),
    formatFactor: (value: number, decimals = 0) =>
      formatFactor(value, decimals, language),
    formatDuration: (minutes: number | null) =>
      formatDuration(minutes, language),
  };
}

export type AppFormatters = ReturnType<typeof makeFormatters>;

export function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function todayIso(date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}`;
}

export function currentTime(): string {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

/** The UTC calendar day of an instant (for values that are stored as UTC). */
export function todayIsoUtc(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** The UTC clock value of an instant. */
export function currentTimeUtc(date = new Date()): string {
  return `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}`;
}

/** The device's IANA time zone, used for form input and local presentation. */
export function localTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

export interface ClockDateTime {
  date: string;
  time: string;
}

interface ClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

function parseClockDateTime(date: string, time: string): ClockParts | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time);
  if (!dateMatch || !timeMatch) return null;

  const parts: ClockParts = {
    year: Number(dateMatch[1]),
    month: Number(dateMatch[2]),
    day: Number(dateMatch[3]),
    hour: Number(timeMatch[1]),
    minute: Number(timeMatch[2]),
  };
  if (
    parts.month < 1 ||
    parts.month > 12 ||
    parts.day < 1 ||
    parts.day > 31 ||
    parts.hour > 23 ||
    parts.minute > 59
  ) {
    return null;
  }
  return parts;
}

function zonedParts(utcMs: number, timeZone: string): ClockParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const values: Record<string, string> = {};
  for (const part of formatter.formatToParts(new Date(utcMs))) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

function offsetMsAt(utcMs: number, timeZone: string): number {
  const parts = zonedParts(utcMs, timeZone);
  return (
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
    ) - utcMs
  );
}

function sameClock(a: ClockParts, b: ClockParts): boolean {
  return (
    a.year === b.year &&
    a.month === b.month &&
    a.day === b.day &&
    a.hour === b.hour &&
    a.minute === b.minute
  );
}

function partsToClock(parts: ClockParts): ClockDateTime {
  return {
    date: `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`,
    time: `${pad2(parts.hour)}:${pad2(parts.minute)}`,
  };
}

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

interface ClockResolution {
  /** UTC instants whose local rendering equals the requested wall clock. */
  instants: number[];
  /** UTC offsets observed around the requested wall-clock date. */
  offsets: number[];
  /** The wall clock interpreted as if it were UTC, used for arithmetic. */
  target: number;
}

/**
 * Resolve a wall clock against a zone. A normal time has exactly one instant;
 * a fall-back time has two; a spring-forward time has none. Sampling offsets
 * around the date keeps this independent of the current date and of DST rules.
 */
function resolveClock(parts: ClockParts, timeZone: string): ClockResolution {
  const target = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );
  const offsets = new Set<number>();
  for (const delta of [-2 * DAY_MS, -DAY_MS, 0, DAY_MS, 2 * DAY_MS]) {
    offsets.add(offsetMsAt(target + delta, timeZone));
  }

  const instants = new Set<number>();
  for (const offset of offsets) {
    const instant = target - offset;
    if (sameClock(zonedParts(instant, timeZone), parts)) {
      instants.add(instant);
    }
  }

  return {
    instants: [...instants].sort((a, b) => a - b),
    offsets: [...offsets],
    target,
  };
}

/**
 * Convert a wall-clock value entered in `timeZone` to the matching UTC value.
 *
 * The trade form accepts local calendar date/time. Storage and every ordering
 * calculation use UTC, so this conversion happens exactly once at the storage
 * boundary. `utcDateTimeToLocal` is its inverse and must not be applied to an
 * already-UTC value twice.
 *
 * Explicit DST policy:
 *  · normal time → the single matching instant;
 *  · fall-back ambiguity → the earlier of the two instants (first occurrence);
 *  · spring-forward gap → the time does not exist, so it is shifted forward by
 *    the size of the gap (for example 02:30 → 03:30). Callers that accept user
 *    input should check `localDateTimeExists` first and reject the gap instead
 *    of storing a silent shift.
 */
export function localDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string = localTimeZone(),
): ClockDateTime {
  const parts = parseClockDateTime(date, time);
  if (!parts) return { date, time };

  const { instants, offsets, target } = resolveClock(parts, timeZone);
  if (instants.length > 0) return partsToClock(zonedParts(instants[0], "UTC"));

  // Nonexistent wall clock: applying the pre-transition (smaller) offset lands
  // just after the gap, which is the standard "compatible" resolution.
  const shifted = target - Math.min(...offsets);
  return partsToClock(zonedParts(shifted, "UTC"));
}

/**
 * Whether the local wall clock exists in `timeZone`. Returns false for the
 * skipped hour of a spring-forward transition (and for malformed input).
 */
export function localDateTimeExists(
  date: string,
  time: string,
  timeZone: string = localTimeZone(),
): boolean {
  const parts = parseClockDateTime(date, time);
  if (!parts) return false;
  return resolveClock(parts, timeZone).instants.length > 0;
}

/**
 * Convert a local wall clock to UTC, but keep the original stored instant when
 * the local fields were not edited. A stored instant can render as an
 * ambiguous local time (for example 06:30Z and 05:30Z both show 01:30 in New
 * York during fall-back); re-converting the unchanged clock would silently move
 * the trade by the offset difference.
 */
export function localDateTimeToUtcPreserving(
  date: string,
  time: string,
  stored: ClockDateTime | null,
  timeZone: string = localTimeZone(),
): ClockDateTime {
  if (stored) {
    const original = utcDateTimeToLocal(stored.date, stored.time, timeZone);
    if (original.date === date && original.time === time) {
      return { date: stored.date, time: stored.time };
    }
  }
  return localDateTimeToUtc(date, time, timeZone);
}

/** Convert a stored UTC value to the local wall clock used by the trade form. */
export function utcDateTimeToLocal(
  date: string,
  time: string,
  timeZone: string = localTimeZone(),
): ClockDateTime {
  const parts = parseClockDateTime(date, time);
  if (!parts) return { date, time };

  const utcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );
  return partsToClock(zonedParts(utcMs, timeZone));
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function dateTimeMs(date: string, time: string): number {
  return new Date(`${date}T${time}:00Z`).getTime();
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function daysBetween(start: string, end: string): number {
  return Math.max(
    0,
    Math.round(
      (new Date(`${end}T12:00:00Z`).getTime() -
        new Date(`${start}T12:00:00Z`).getTime()) /
        86_400_000,
    ),
  );
}
