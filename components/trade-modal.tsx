"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  Loader2,
  Save,
} from "lucide-react";

import { Modal } from "@/components/modal";
import { useApp } from "@/lib/app-context";
import { apiRequest, ApiError } from "@/lib/client";
import { calculatePosition } from "@/lib/finance";
import {
  currentTime,
  localDateTimeExists,
  localDateTimeToUtcPreserving,
  todayIso,
  utcDateTimeToLocal,
} from "@/lib/format";
import { translateFieldErrors, translateServerMessage } from "@/lib/i18n";
import type {
  Currency,
  DashboardData,
  TradeSide,
  TradeStatus,
  TradeView,
} from "@/lib/types";
import { decimalText, parseNumeric, validateTradeInput } from "@/lib/validation";

interface TradeModalProps {
  open: boolean;
  mode: "create" | "edit";
  trade: TradeView | null;
  currency: Currency;
  strategies: string[];
  today: string;
  onClose: () => void;
  onSaved: (data: DashboardData, message: string) => void;
}

interface FormState {
  symbol: string;
  side: TradeSide;
  status: TradeStatus;
  entryDate: string;
  entryTime: string;
  exitDate: string;
  exitTime: string;
  entryPrice: string;
  exitPrice: string;
  markPrice: string;
  margin: string;
  leverage: string;
  tradingFees: string;
  fundingFees: string;
  stopLoss: string;
  takeProfit: string;
  strategy: string;
  notes: string;
}

function emptyForm(today: string): FormState {
  return {
    symbol: "",
    side: "Long",
    status: "Open",
    entryDate: today || todayIso(),
    entryTime: currentTime(),
    exitDate: "",
    exitTime: "",
    entryPrice: "",
    exitPrice: "",
    markPrice: "",
    margin: "",
    leverage: "1",
    tradingFees: "0",
    fundingFees: "0",
    stopLoss: "",
    takeProfit: "",
    strategy: "",
    notes: "",
  };
}

function formFromTrade(trade: TradeView): FormState {
  // Storage is UTC; the form edits local wall-clock values. Converting here is
  // the only place an existing record is translated back, and submitting runs
  // the inverse exactly once.
  const entry = utcDateTimeToLocal(trade.entryDate, trade.entryTime);
  const exit =
    trade.exitDate && trade.exitTime
      ? utcDateTimeToLocal(trade.exitDate, trade.exitTime)
      : null;
  return {
    symbol: trade.symbol,
    side: trade.side,
    status: trade.status,
    entryDate: entry.date,
    entryTime: entry.time,
    exitDate: exit?.date ?? "",
    exitTime: exit?.time ?? "",
    entryPrice: decimalText(trade.entryPrice),
    exitPrice: trade.exitPrice === null ? "" : decimalText(trade.exitPrice),
    markPrice: trade.markPrice === null ? "" : decimalText(trade.markPrice),
    margin: decimalText(trade.margin),
    leverage: decimalText(trade.leverage),
    tradingFees: decimalText(trade.tradingFees),
    fundingFees: decimalText(trade.fundingFees),
    stopLoss: trade.stopLoss === null ? "" : decimalText(trade.stopLoss),
    takeProfit: trade.takeProfit === null ? "" : decimalText(trade.takeProfit),
    strategy: trade.strategy,
    notes: trade.notes,
  };
}

function asNumber(value: string, stored?: number | null): number {
  return parseNumeric(value, stored) ?? 0;
}

const inputClass = (hasError: boolean) =>
  `h-10 w-full rounded-xl border bg-field px-3 font-mono text-[12px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:ring-2 ${
    hasError
      ? "border-lossStrong/45 focus:border-lossStrong/60 focus:ring-lossStrong/15"
      : "border-white/[0.08] focus:border-focusBorder focus:ring-profitStrong/10"
  }`;

function Field({
  label,
  htmlFor,
  error,
  hint,
  help,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  help?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400"
        >
          {label}
        </label>
        {hint ? (
          <span className="text-[9px] text-slate-500">{hint}</span>
        ) : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {help ? (
        <p id={`${htmlFor}-help`} className="mt-1.5 text-[9px] leading-4 text-slate-500">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="mt-1 text-[10px] text-loss">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
        {label}
      </p>
      <div
        role="group"
        aria-label={label}
        className="mt-1.5 flex rounded-xl border border-white/[0.07] bg-field p-1"
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={value === option.value}
            className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
              value === option.value
                ? "bg-selection text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                : "text-slate-500 hover:text-slate-200"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TradeModal({
  open,
  mode,
  trade,
  currency,
  strategies,
  today,
  onClose,
  onSaved,
}: TradeModalProps) {
  const { t, format, language } = useApp();
  const [form, setForm] = useState<FormState>(() => emptyForm(today));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const resetKey = useRef("");

  useEffect(() => {
    if (!open) {
      resetKey.current = "";
      return;
    }
    const key = `${mode}:${trade?.id ?? "new"}:${today}`;
    if (resetKey.current === key) return;
    resetKey.current = key;
    setForm(trade ? formFromTrade(trade) : emptyForm(today));
    setErrors({});
    setFormError(null);
    setSubmitting(false);
  }, [open, mode, trade, today]);

  const update = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
  };

  const original = mode === "edit" ? trade : null;
  const preview = useMemo(() => {
    const entryPrice = asNumber(form.entryPrice, original?.entryPrice);
    const margin = asNumber(form.margin, original?.margin);
    const leverage = asNumber(form.leverage, original?.leverage);
    const exitPrice = asNumber(form.exitPrice, original?.exitPrice);
    const markPrice = asNumber(form.markPrice, original?.markPrice) || entryPrice;
    if (
      entryPrice <= 0 ||
      margin <= 0 ||
      !Number.isInteger(leverage) ||
      leverage <= 0 ||
      (form.status === "Closed" && exitPrice <= 0)
    ) {
      return null;
    }

    return calculatePosition({
      side: form.side,
      status: form.status,
      entryPrice,
      exitPrice: form.status === "Closed" ? exitPrice : null,
      markPrice,
      margin,
      leverage,
      tradingFees: asNumber(form.tradingFees, original?.tradingFees),
      fundingFees: asNumber(form.fundingFees, original?.fundingFees),
    });
  }, [
    form.entryPrice,
    form.exitPrice,
    form.fundingFees,
    form.leverage,
    form.margin,
    form.markPrice,
    form.side,
    form.status,
    form.tradingFees,
    original,
  ]);

  const handleStatusChange = (status: TradeStatus) => {
    setForm((current) => ({
      ...current,
      status,
      ...(status === "Closed"
        ? {
            exitDate: current.exitDate || current.entryDate,
            exitTime: current.exitTime || currentTime(),
            exitPrice:
              current.exitPrice ||
              current.markPrice ||
              current.entryPrice ||
              "",
          }
        : {
            markPrice:
              current.markPrice || current.exitPrice || current.entryPrice || "",
          }),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next.exitDate;
      delete next.exitTime;
      delete next.exitPrice;
      delete next.markPrice;
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const result = validateTradeInput(form, today, original);
    if (!result.value) {
      setErrors(translateFieldErrors(result.errors, language));
      setFormError(
        t("Some fields need attention before this trade can be saved."),
      );
      window.setTimeout(() => {
        const firstInvalid = document.querySelector<HTMLElement>(
          '[aria-invalid="true"]',
        );
        firstInvalid?.focus();
      }, 30);
      return;
    }

    // A wall clock skipped by a spring-forward transition has no matching
    // instant; reject it instead of storing a silently shifted time.
    const value = result.value;
    const missingTime = t(
      "This local time was skipped when the clocks changed. Choose another time.",
    );
    const timeErrors: Record<string, string> = {};
    if (!localDateTimeExists(value.entryDate, value.entryTime)) {
      timeErrors.entryTime = missingTime;
    }
    if (
      value.exitDate &&
      value.exitTime &&
      !localDateTimeExists(value.exitDate, value.exitTime)
    ) {
      timeErrors.exitTime = missingTime;
    }
    if (Object.keys(timeErrors).length > 0) {
      setErrors(timeErrors);
      setFormError(
        t("Some fields need attention before this trade can be saved."),
      );
      window.setTimeout(() => {
        const firstInvalid = document.querySelector<HTMLElement>(
          '[aria-invalid="true"]',
        );
        firstInvalid?.focus();
      }, 30);
      return;
    }

    setSubmitting(true);
    try {
      // Local form values become UTC instants once, at the storage boundary.
      // Unchanged edit values keep their original instant so an ambiguous
      // fall-back hour cannot shift the trade when the form is saved as-is.
      const entry = localDateTimeToUtcPreserving(
        value.entryDate,
        value.entryTime,
        mode === "edit" && trade
          ? { date: trade.entryDate, time: trade.entryTime }
          : null,
      );
      const exit =
        value.exitDate && value.exitTime
          ? localDateTimeToUtcPreserving(
              value.exitDate,
              value.exitTime,
              mode === "edit" && trade?.exitDate && trade.exitTime
                ? { date: trade.exitDate, time: trade.exitTime }
                : null,
            )
          : null;
      const payload = {
        ...value,
        entryDate: entry.date,
        entryTime: entry.time,
        exitDate: exit?.date ?? null,
        exitTime: exit?.time ?? null,
      };

      const response = await apiRequest<{ data: DashboardData }>(
        mode === "edit" && trade ? `/api/trades/${trade.id}` : "/api/trades",
        {
          method: mode === "edit" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      onSaved(
        response.data,
        t(
          mode === "edit"
            ? "{{symbol}} trade updated."
            : "{{symbol}} trade recorded.",
          { symbol: result.value.symbol },
        ),
      );
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setErrors(translateFieldErrors(error.fieldErrors, language));
        }
        setFormError(translateServerMessage(error.message, language));
      } else {
        setFormError(t("The trade could not be saved."));
      }
      setSubmitting(false);
    }
  };

  const isClosed = form.status === "Closed";
  const netLabel = isClosed ? t("Realized net P&L") : t("Unrealized net P&L");
  const netPositive = (preview?.netPnl ?? 0) >= 0;
  // The character limit stays a literal 2000; only the presentation switches to
  // Persian digits (and the localized grouped maximum) in Persian mode. English
  // keeps its original `count/2000` form unchanged.
  const notesHint =
    language === "fa"
      ? `${format.formatNumber(form.notes.length)}/${format.formatNumber(2000)}`
      : `${form.notes.length}/2000`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={t(mode === "edit" ? "Edit trade" : "Add trade")}
      description={t(
        mode === "edit"
          ? "Update the position, execution details, or notes. Metrics recalculate instantly."
          : "Record a USDT-margined linear futures position. Quantity and P&L are calculated from margin and leverage.",
      )}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] leading-5 text-slate-500">
            {t(
              "Leverage is applied once through position size. P&L is never multiplied by leverage twice.",
            )}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              form="trade-form"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[11px] font-semibold text-onPrimary shadow-[0_12px_40px_-14px_rgba(69,227,167,0.55)] transition hover:bg-primaryHover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" strokeWidth={2} />
              )}
              {submitting
                ? t("Saving…")
                : mode === "edit"
                  ? t("Save changes")
                  : t("Record trade")}
            </button>
          </div>
        </div>
      }
    >
      <form id="trade-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-lossStrong/20 bg-lossStrong/[0.06] px-4 py-3 text-[11px] leading-5 text-dangerText"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-6">
            <section>
              <div className="grid gap-4 sm:grid-cols-2">
                <SegmentedControl
                  label={t("Direction")}
                  value={form.side}
                  onChange={(value) => update("side", value)}
                  options={[
                    { value: "Long", label: t("Long") },
                    { value: "Short", label: t("Short") },
                  ]}
                />
                <SegmentedControl
                  label={t("Status")}
                  value={form.status}
                  onChange={(value) => handleStatusChange(value)}
                  options={[
                    { value: "Open", label: t("Open position") },
                    { value: "Closed", label: t("Closed trade") },
                  ]}
                />
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("Symbol")}
                  htmlFor="trade-symbol"
                  error={errors.symbol}
                >
                  <input
                    id="trade-symbol"
                    value={form.symbol}
                    onChange={(event) =>
                      update("symbol", event.target.value.toUpperCase())
                    }
                    placeholder="BTCUSDT"
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.symbol)}
                    aria-describedby={
                      errors.symbol ? "trade-symbol-error" : undefined
                    }
                    className={`${inputClass(Boolean(errors.symbol))} uppercase`}
                  />
                </Field>
                <Field
                  label={t("Strategy")}
                  htmlFor="trade-strategy"
                  error={errors.strategy}
                  hint={t("Required")}
                >
                  <input
                    id="trade-strategy"
                    value={form.strategy}
                    onChange={(event) => update("strategy", event.target.value)}
                    placeholder={t("Liquidity sweep")}
                    list="trade-strategy-options"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.strategy)}
                    aria-describedby={
                      errors.strategy ? "trade-strategy-error" : undefined
                    }
                    className={inputClass(Boolean(errors.strategy))}
                  />
                  <datalist id="trade-strategy-options">
                    {strategies.map((strategy) => (
                      <option key={strategy} value={strategy} />
                    ))}
                  </datalist>
                </Field>
              </div>
            </section>

            <section className="border-t border-white/[0.055] pt-5">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                {t("Timing")}
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("Entry date")}
                  htmlFor="trade-entry-date"
                  error={errors.entryDate}
                >
                  <input
                    id="trade-entry-date"
                    type="date"
                    value={form.entryDate}
                    max={today}
                    onChange={(event) =>
                      update("entryDate", event.target.value)
                    }
                    aria-invalid={Boolean(errors.entryDate)}
                    aria-describedby={
                      errors.entryDate ? "trade-entry-date-error" : undefined
                    }
                    className={inputClass(Boolean(errors.entryDate))}
                  />
                </Field>
                <Field
                  label={t("Entry time")}
                  htmlFor="trade-entry-time"
                  error={errors.entryTime}
                  hint={t("Local time")}
                  help={t("Entered in your device time zone. Stored as UTC.")}
                >
                  <input
                    id="trade-entry-time"
                    type="time"
                    value={form.entryTime}
                    onChange={(event) =>
                      update("entryTime", event.target.value)
                    }
                    aria-invalid={Boolean(errors.entryTime)}
                    aria-describedby={
                      errors.entryTime
                        ? "trade-entry-time-help trade-entry-time-error"
                        : "trade-entry-time-help"
                    }
                    className={inputClass(Boolean(errors.entryTime))}
                  />
                </Field>

                {isClosed ? (
                  <>
                    <Field
                      label={t("Exit date")}
                      htmlFor="trade-exit-date"
                      error={errors.exitDate}
                    >
                      <input
                        id="trade-exit-date"
                        type="date"
                        value={form.exitDate}
                        min={form.entryDate}
                        max={today}
                        onChange={(event) =>
                          update("exitDate", event.target.value)
                        }
                        aria-invalid={Boolean(errors.exitDate)}
                        aria-describedby={
                          errors.exitDate ? "trade-exit-date-error" : undefined
                        }
                        className={inputClass(Boolean(errors.exitDate))}
                      />
                    </Field>
                    <Field
                      label={t("Exit time")}
                      htmlFor="trade-exit-time"
                      error={errors.exitTime}
                      hint={t("Local time")}
                      help={t("Entered in your device time zone. Stored as UTC.")}
                    >
                      <input
                        id="trade-exit-time"
                        type="time"
                        value={form.exitTime}
                        onChange={(event) =>
                          update("exitTime", event.target.value)
                        }
                        aria-invalid={Boolean(errors.exitTime)}
                        aria-describedby={
                          errors.exitTime
                            ? "trade-exit-time-help trade-exit-time-error"
                            : "trade-exit-time-help"
                        }
                        className={inputClass(Boolean(errors.exitTime))}
                      />
                    </Field>
                  </>
                ) : null}
              </div>
            </section>

            <section className="border-t border-white/[0.055] pt-5">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                {t("Position & execution")}
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("Entry price")}
                  htmlFor="trade-entry-price"
                  error={errors.entryPrice}
                  hint={currency}
                >
                  <input
                    id="trade-entry-price"
                    type="text"
                    inputMode="decimal"
                    value={form.entryPrice}
                    onChange={(event) =>
                      update("entryPrice", event.target.value)
                    }
                    placeholder="0.00"
                    aria-invalid={Boolean(errors.entryPrice)}
                    aria-describedby={
                      errors.entryPrice ? "trade-entry-price-error" : undefined
                    }
                    className={inputClass(Boolean(errors.entryPrice))}
                  />
                </Field>
                <Field
                  label={t(isClosed ? "Exit price" : "Mark price")}
                  htmlFor={isClosed ? "trade-exit-price" : "trade-mark-price"}
                  error={isClosed ? errors.exitPrice : errors.markPrice}
                  hint={currency}
                  help={
                    isClosed
                      ? undefined
                      : t(
                          "Enter the last price you know. If you leave this blank, the calculation uses the entry price.",
                        )
                  }
                >
                  <input
                    id={isClosed ? "trade-exit-price" : "trade-mark-price"}
                    type="text"
                    inputMode="decimal"
                    value={isClosed ? form.exitPrice : form.markPrice}
                    onChange={(event) =>
                      update(
                        isClosed ? "exitPrice" : "markPrice",
                        event.target.value,
                      )
                    }
                    placeholder="0.00"
                    aria-invalid={Boolean(
                      isClosed ? errors.exitPrice : errors.markPrice,
                    )}
                    aria-describedby={
                      isClosed
                        ? errors.exitPrice
                          ? "trade-exit-price-error"
                          : undefined
                        : errors.markPrice
                          ? "trade-mark-price-error"
                          : "trade-mark-price-help"
                    }
                    className={inputClass(
                      Boolean(isClosed ? errors.exitPrice : errors.markPrice),
                    )}
                  />
                </Field>
                <Field
                  label={t("Margin")}
                  htmlFor="trade-margin"
                  error={errors.margin}
                  hint={currency}
                >
                  <input
                    id="trade-margin"
                    type="text"
                    inputMode="decimal"
                    value={form.margin}
                    onChange={(event) => update("margin", event.target.value)}
                    placeholder="1000.00"
                    aria-invalid={Boolean(errors.margin)}
                    aria-describedby={
                      errors.margin ? "trade-margin-error" : undefined
                    }
                    className={inputClass(Boolean(errors.margin))}
                  />
                </Field>
                <Field
                  label={t("Leverage")}
                  htmlFor="trade-leverage"
                  error={errors.leverage}
                  hint={t("1× – 125×")}
                >
                  <div className="flex gap-2">
                    <input
                      id="trade-leverage"
                      type="text"
                      inputMode="decimal"
                      max="125"
                      value={form.leverage}
                      onChange={(event) =>
                        update("leverage", event.target.value)
                      }
                      aria-invalid={Boolean(errors.leverage)}
                      aria-describedby={
                        errors.leverage ? "trade-leverage-error" : undefined
                      }
                      className={`${inputClass(Boolean(errors.leverage))} max-w-[90px]`}
                    />
                    <div className="flex flex-1 gap-1">
                      {[1, 2, 5, 10, 20].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => update("leverage", String(value))}
                          className={`flex-1 rounded-lg border text-[10px] font-medium transition ${
                            form.leverage === String(value)
                              ? "border-profitStrong/25 bg-profitStrong/[0.08] text-profit"
                              : "border-white/[0.07] bg-white/[0.02] text-slate-500 hover:text-slate-200"
                          }`}
                        >
                          {format.formatLeverage(value)}
                        </button>
                      ))}
                    </div>
                  </div>
                </Field>
              </div>
            </section>

            <section className="border-t border-white/[0.055] pt-5">
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
                {t("Fees & risk")}
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field
                  label={t("Trading fees")}
                  htmlFor="trade-trading-fees"
                  error={errors.tradingFees}
                  hint={currency}
                >
                  <input
                    id="trade-trading-fees"
                    type="text"
                    inputMode="decimal"
                    value={form.tradingFees}
                    onChange={(event) =>
                      update("tradingFees", event.target.value)
                    }
                    aria-invalid={Boolean(errors.tradingFees)}
                    aria-describedby={
                      errors.tradingFees
                        ? "trade-trading-fees-error"
                        : undefined
                    }
                    className={inputClass(Boolean(errors.tradingFees))}
                  />
                </Field>
                <Field
                  label={t("Funding fees")}
                  htmlFor="trade-funding-fees"
                  error={errors.fundingFees}
                  hint={t("Negative means you received funding.")}
                >
                  <input
                    id="trade-funding-fees"
                    type="text"
                    inputMode="decimal"
                    value={form.fundingFees}
                    onChange={(event) =>
                      update("fundingFees", event.target.value)
                    }
                    aria-invalid={Boolean(errors.fundingFees)}
                    aria-describedby={
                      errors.fundingFees
                        ? "trade-funding-fees-error"
                        : undefined
                    }
                    className={inputClass(Boolean(errors.fundingFees))}
                  />
                </Field>
                <Field
                  label={t("Stop loss")}
                  htmlFor="trade-stop-loss"
                  error={errors.stopLoss}
                  hint={t("Optional")}
                >
                  <input
                    id="trade-stop-loss"
                    type="text"
                    inputMode="decimal"
                    value={form.stopLoss}
                    onChange={(event) => update("stopLoss", event.target.value)}
                    placeholder="0.00"
                    aria-invalid={Boolean(errors.stopLoss)}
                    aria-describedby={
                      errors.stopLoss ? "trade-stop-loss-error" : undefined
                    }
                    className={inputClass(Boolean(errors.stopLoss))}
                  />
                </Field>
                <Field
                  label={t("Take profit")}
                  htmlFor="trade-take-profit"
                  error={errors.takeProfit}
                  hint={t("Optional")}
                >
                  <input
                    id="trade-take-profit"
                    type="text"
                    inputMode="decimal"
                    value={form.takeProfit}
                    onChange={(event) =>
                      update("takeProfit", event.target.value)
                    }
                    placeholder="0.00"
                    aria-invalid={Boolean(errors.takeProfit)}
                    aria-describedby={
                      errors.takeProfit ? "trade-take-profit-error" : undefined
                    }
                    className={inputClass(Boolean(errors.takeProfit))}
                  />
                </Field>
              </div>
            </section>

            <section className="border-t border-white/[0.055] pt-5">
              <Field
                label={t("Notes")}
                htmlFor="trade-notes"
                error={errors.notes}
                hint={notesHint}
              >
                <textarea
                  id="trade-notes"
                  value={form.notes}
                  onChange={(event) => update("notes", event.target.value)}
                  rows={3}
                  placeholder={t(
                    "Setup quality, execution, mistakes, market context…",
                  )}
                  aria-invalid={Boolean(errors.notes)}
                  aria-describedby={
                    errors.notes ? "trade-notes-error" : undefined
                  }
                  className={`w-full resize-y rounded-xl border bg-field px-3 py-2.5 text-[12px] leading-5 text-slate-100 outline-none transition placeholder:text-slate-500 focus:ring-2 ${
                    errors.notes
                      ? "border-lossStrong/45 focus:border-lossStrong/60 focus:ring-lossStrong/15"
                      : "border-white/[0.08] focus:border-focusBorder focus:ring-profitStrong/10"
                  }`}
                />
              </Field>
            </section>
          </div>

          <aside className="xl:sticky xl:top-0 xl:self-start">
            <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.045] to-transparent p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calculator className="h-3.5 w-3.5 text-profit" />
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-300">
                    {t("Position preview")}
                  </p>
                </div>
                <span className="rounded-md border border-white/[0.07] bg-fieldSubtle px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                  {t(form.side)}
                </span>
              </div>

              {preview ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] text-slate-500">
                      {t("Position notional")}
                    </span>
                    <span className="font-mono text-[11px] text-slate-200">
                      {format.formatMoney(preview.positionSize, currency)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] text-slate-500">{t("Quantity")}</span>
                    <span className="font-mono text-[11px] text-slate-200">
                      {format.formatQuantity(preview.quantity)}{" "}
                      <span className="text-slate-500">
                        {form.symbol || t("units")}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] text-slate-500">
                      {t("Break-even")}
                    </span>
                    <span className="font-mono text-[11px] text-slate-200">
                      {format.formatPrice(preview.breakEvenPrice)}
                    </span>
                  </div>

                  <div className="border-t border-white/[0.06] pt-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[10px] text-slate-500">
                        {t("Gross P&L")}
                      </span>
                      <span className="font-mono text-[11px] text-slate-300">
                        {format.formatMoney(preview.grossPnl, currency, {
                          signed: true,
                        })}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <span className="text-[10px] text-slate-500">
                        {t("Total fees")}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {format.formatMoney(
                          asNumber(form.tradingFees, original?.tradingFees) +
                            asNumber(form.fundingFees, original?.fundingFees),
                          currency,
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-field p-3">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500">
                      {netLabel}
                    </p>
                    <p
                      className={`mt-1 font-mono text-lg font-medium tracking-[-0.04em] ${
                        netPositive ? "text-profit" : "text-loss"
                      }`}
                    >
                      {format.formatMoney(preview.netPnl, currency, { signed: true })}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/[0.055] pt-2">
                      <span className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                        {t("Return on margin")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-[11px] ${
                          preview.roi >= 0 ? "text-profit" : "text-loss"
                        }`}
                      >
                        {preview.roi >= 0 ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownRight className="h-3 w-3" />
                        )}
                        {format.formatPercent(preview.roi, {
                          signed: true,
                          decimals: 2,
                        })}
                      </span>
                    </div>
                  </div>

                  <p className="text-[9px] leading-5 text-slate-500">
                    {isClosed
                      ? t(
                          "Net P&L = (valuation price − entry price) × quantity × direction − trading fees − funding. Direction is +1 for long and −1 for short. The valuation price is the exit price for closed trades and the mark price for open positions.",
                        )
                      : t(
                          "Unrealized P&L uses the mark price and is not added to realized balance.",
                        )}
                  </p>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-white/[0.09] p-4 text-center">
                  <Calculator className="mx-auto h-5 w-5 text-slate-600" />
                  <p className="mt-2 text-[10px] leading-5 text-slate-500">
                    {t(
                      "Enter entry price, margin, and leverage to see position notional and P&L.",
                    )}
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </form>
    </Modal>
  );
}
