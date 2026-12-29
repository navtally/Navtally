"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Save, Wallet } from "lucide-react";

import { Modal } from "@/components/modal";
import { useApp } from "@/lib/app-context";
import { translate, translateServerMessage } from "@/lib/i18n";
import type {
  AppLanguage,
  Currency,
  DashboardData,
  JournalSettings,
  ThemePreference,
} from "@/lib/types";
import { decimalText, validateSettingsInput } from "@/lib/validation";

interface SettingsModalProps {
  open: boolean;
  settings: JournalSettings;
  totalTrades: number;
  onClose: () => void;
  onSaved: (data: DashboardData, message: string) => void;
}

const inputClass = (hasError: boolean) =>
  `h-10 w-full rounded-xl border bg-field px-3 font-mono text-[12px] text-slate-100 outline-none transition placeholder:text-slate-500 focus:ring-2 ${
    hasError
      ? "border-lossStrong/45 focus:border-lossStrong/60 focus:ring-lossStrong/15"
      : "border-white/[0.08] focus:border-focusBorder focus:ring-profitStrong/10"
  }`;

const LANGUAGE_OPTIONS: Array<{ value: AppLanguage; label: string }> = [
  { value: "en", label: "English" },
  { value: "fa", label: "فارسی" },
];

const THEME_OPTIONS: ThemePreference[] = ["light", "dark", "system"];

export function SettingsModal({
  open,
  settings,
  totalTrades,
  onClose,
  onSaved,
}: SettingsModalProps) {
  const { t, format, updateSettings, language: activeLanguage } = useApp();
  const [balance, setBalance] = useState(decimalText(settings.initialBalance));
  const [currency, setCurrency] = useState<Currency>(settings.currency);
  const [language, setLanguage] = useState<AppLanguage>(settings.language);
  const [theme, setTheme] = useState<ThemePreference>(settings.theme);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const resetKey = useRef("");

  useEffect(() => {
    if (!open) {
      resetKey.current = "";
      return;
    }
    const key = `${settings.initialBalance}:${settings.currency}:${settings.language}:${settings.theme}`;
    if (resetKey.current === key) return;
    resetKey.current = key;
    setBalance(decimalText(settings.initialBalance));
    setCurrency(settings.currency);
    setLanguage(settings.language);
    setTheme(settings.theme);
    setErrors({});
    setFormError(null);
    setSaving(false);
  }, [
    open,
    settings.initialBalance,
    settings.currency,
    settings.language,
    settings.theme,
  ]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const result = validateSettingsInput({
      initialBalance: balance,
      currency,
    }, settings.initialBalance);
    if (!result.value) {
      setErrors(
        Object.fromEntries(
          Object.entries(result.errors).map(([field, message]) => [
            field,
            translateServerMessage(message, activeLanguage),
          ]),
        ),
      );
      setFormError(t("Check the account settings before saving."));
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const data = await updateSettings({
        initialBalance: result.value.initialBalance,
        currency: result.value.currency,
        language,
        theme,
      });
      onSaved(data, translate(data.settings.language, "Settings saved."));
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Settings could not be saved.";
      setFormError(translateServerMessage(message, activeLanguage));
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t("Account settings")}
      description={t(
        "Set the starting balance, currency, language, and appearance.",
      )}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 text-[11px] font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
          >
            {t("Cancel")}
          </button>
          <button
            type="submit"
            form="settings-form"
            disabled={saving}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[11px] font-semibold text-onPrimary shadow-[0_12px_40px_-14px_rgba(69,227,167,0.55)] transition hover:bg-primaryHover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            {saving ? t("Saving…") : t("Save settings")}
          </button>
        </div>
      }
    >
      <form id="settings-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-lossStrong/20 bg-lossStrong/[0.06] px-4 py-3 text-[11px] leading-5 text-dangerText"
          >
            {formError}
          </div>
        ) : null}

        <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-white/[0.04] to-transparent p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-profitStrong/15 bg-profitStrong/[0.07] text-profit">
              <Wallet className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-200">
                {t("Starting balance")}
              </p>
              <p className="mt-1 text-[10px] leading-5 text-slate-400">
                {t(
                  "Your starting balance is the baseline for realized return and the realized balance chart. Changing it doesn't record a deposit.",
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-balance"
                className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400"
              >
                {t("Starting balance")}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="settings-balance"
                  type="text"
                  inputMode="decimal"
                  value={balance}
                  onChange={(event) => {
                    setBalance(event.target.value);
                    setErrors((current) => {
                      const next = { ...current };
                      delete next.initialBalance;
                      return next;
                    });
                  }}
                  aria-invalid={Boolean(errors.initialBalance)}
                  aria-describedby={
                    errors.initialBalance
                      ? "settings-balance-error"
                      : undefined
                  }
                  className={`${inputClass(Boolean(errors.initialBalance))} pe-14`}
                />
                <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center font-mono text-[10px] text-slate-500">
                  {currency}
                </span>
              </div>
              {errors.initialBalance ? (
                <p
                  id="settings-balance-error"
                  className="mt-1 text-[10px] text-loss"
                >
                  {errors.initialBalance}
                </p>
              ) : (
                <p className="mt-1 text-[10px] text-slate-500">
                  {t("Current")}:{" "}
                  {format.formatMoney(settings.initialBalance, currency)}
                </p>
              )}
            </div>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                {t("Account currency")}
              </p>
              <div
                role="group"
                aria-label={t("Account currency")}
                className="mt-1.5 flex rounded-xl border border-white/[0.07] bg-field p-1"
              >
                {(["USD", "USDT"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCurrency(option)}
                    aria-pressed={currency === option}
                    className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                      currency === option
                        ? "bg-selection text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                        : "text-slate-500 hover:text-slate-200"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {errors.currency ? (
                <p className="mt-1 text-[10px] text-loss">
                  {errors.currency}
                </p>
              ) : (
                <p className="mt-1 text-[10px] text-slate-500">
                  {t("USD and USDT are treated as equivalent account units.")}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                {t("Interface language")}
              </p>
              <div
                role="group"
                aria-label={t("Interface language")}
                className="mt-1.5 flex rounded-xl border border-white/[0.07] bg-field p-1"
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLanguage(option.value)}
                    aria-pressed={language === option.value}
                    className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                      language === option.value
                        ? "bg-selection text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                        : "text-slate-500 hover:text-slate-200"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {t("Interface text and number formatting")}
              </p>
            </div>

            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                {t("Appearance")}
              </p>
              <div
                role="group"
                aria-label={t("Appearance")}
                className="mt-1.5 flex rounded-xl border border-white/[0.07] bg-field p-1"
              >
                {THEME_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTheme(option)}
                    aria-pressed={theme === option}
                    className={`flex-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                      theme === option
                        ? "bg-selection text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                        : "text-slate-500 hover:text-slate-200"
                    }`}
                  >
                    {option === "system"
                      ? t("System")
                      : option === "light"
                        ? t("Light")
                        : t("Dark")}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {theme === "system"
                  ? t("Follows your device's appearance setting")
                  : theme === "light"
                    ? t("Light theme")
                    : t("Dark theme")}
              </p>
            </div>
          </div>
        </div>

        {totalTrades > 0 ? (
          <div className="mt-4 rounded-xl border border-warningStrong/15 bg-warningStrong/[0.045] px-4 py-3">
            <p className="text-[10px] leading-5 text-warningText/80">
              {t(
                totalTrades === 1
                  ? "You have {{count}} recorded trade"
                  : "You have {{count}} recorded trades",
                { count: format.formatNumber(totalTrades) },
              )}
              .{" "}
              {t(
                "Changing the starting balance recalculates return percentages and drawdown, but never modifies trade P&L.",
              )}
            </p>
          </div>
        ) : null}

        <p className="mt-4 text-[10px] leading-5 text-slate-500">
          {t(
            "Settings are stored in the local SQLite database on this device. Nothing leaves this device.",
          )}
        </p>
      </form>
    </Modal>
  );
}
