"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Database,
  HardDrive,
  Menu,
  Plus,
  Settings,
  Target,
  X,
} from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { useApp } from "@/lib/app-context";
import type { Currency, DashboardSummary } from "@/lib/types";

interface TopbarProps {
  summary: DashboardSummary;
  currency: Currency;
  today: string;
  onMenuOpen: () => void;
  onAddTrade: () => void;
  onOpenData: () => void;
  onOpenSettings: () => void;
}

export function Topbar({
  summary,
  currency,
  today,
  onMenuOpen,
  onAddTrade,
  onOpenData,
  onOpenSettings,
}: TopbarProps) {
  const { t, format } = useApp();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        panelRef.current?.contains(target) ||
        buttonRef.current?.contains(target)
      ) {
        return;
      }
      setNotificationsOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.055] bg-ink-950/80 backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuOpen}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo lg:hidden"
            aria-label={t("Open navigation menu")}
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          <div className="hidden items-center gap-2.5 text-[11px] lg:flex">
            <span className="text-slate-500">{t("Workspace")}</span>
            <span className="text-slate-700">/</span>
            <span className="font-medium text-slate-300">{t("Overview")}</span>
          </div>

          <span className="flex items-center lg:hidden">
            <BrandLogo
              variant="horizontal"
              className="h-6 w-auto"
              alt="Navtally"
            />
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-profitStrong/15 bg-profitStrong/[0.055] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-profit md:inline-flex">
            <HardDrive className="h-3 w-3" strokeWidth={1.9} />
            {t("Local SQLite")}
          </span>

          <div className="hidden items-center gap-2 rounded-full px-1 text-[11px] text-slate-400 lg:flex">
            <CalendarDays className="h-3.5 w-3.5 text-slate-500" strokeWidth={1.8} />
            <span>{format.formatLongDate(today)}</span>
          </div>

          <span className="hidden h-5 w-px bg-white/[0.07] lg:block" />

          <button
            type="button"
            onClick={onAddTrade}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-[10px] font-semibold text-onPrimary shadow-[0_10px_34px_-14px_rgba(69,227,167,0.6)] transition hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span className="hidden sm:inline">{t("Add trade")}</span>
            <span className="sr-only sm:hidden">{t("Add trade")}</span>
          </button>

          <button
            type="button"
            onClick={onOpenData}
            aria-label={t("Journal data & backups")}
            className="hidden h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo sm:inline-flex"
          >
            <Database className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t("Data")}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t("Account settings")}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-slate-400 transition hover:border-white/[0.06] hover:bg-white/[0.035] hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
          >
            <Settings className="h-4 w-4" strokeWidth={1.8} />
          </button>

          <div className="relative">
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setNotificationsOpen((open) => !open)}
              aria-label={t("Notifications")}
              aria-expanded={notificationsOpen}
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-transparent text-slate-400 transition hover:border-white/[0.06] hover:bg-white/[0.035] hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
            >
              <Bell className="h-[16px] w-[16px]" strokeWidth={1.8} />
              {summary.closedTrades > 0 ? (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-profitStrong shadow-[0_0_8px_rgba(69,227,167,0.8)]" />
              ) : null}
            </button>

            {notificationsOpen ? (
              <div
                ref={panelRef}
                role="dialog"
                aria-label={t("Notifications")}
                className="absolute right-0 top-12 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/[0.08] bg-elevated shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9)]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-200">
                      {t("Journal summary")}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {summary.totalTrades === 0
                        ? t("No activity yet")
                        : t("Calculated from recorded trades")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
                    aria-label={t("Close notifications")}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="p-3">
                  {summary.totalTrades === 0 ? (
                    <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] p-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-profitStrong/10 text-profit">
                          <Target className="h-4 w-4" strokeWidth={1.9} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-200">
                            {t("Your journal is ready")}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                            {t(
                              "Record your first trade to start the realized balance chart and performance metrics.",
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-white/[0.055] bg-white/[0.025] p-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-profitStrong/10 text-profit">
                          <Target className="h-4 w-4" strokeWidth={1.9} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-200">
                            {t("Performance snapshot")}
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                            {t(
                              summary.closedTrades === 1
                                ? "Realized balance: {{amount}} · {{count}} closed trade"
                                : "Realized balance: {{amount}} · {{count}} closed trades",
                              {
                                amount: format.formatMoney(
                                  summary.realizedBalance,
                                  currency,
                                  { decimals: 2 },
                                ),
                                count: format.formatNumber(summary.closedTrades),
                              },
                            )}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-500">
                            <span>
                              {t("Win rate")}{" "}
                              <span className="font-mono text-slate-300">
                                {format.formatPercent(summary.winRate)}
                              </span>
                            </span>
                            <span>
                              {t("Open")}{" "}
                              <span className="font-mono text-slate-300">
                                {format.formatNumber(summary.openPositions)}
                              </span>
                            </span>
                            <span>
                              {t("Unrealized")}{" "}
                              <span
                                className={`font-mono ${
                                  summary.openUnrealizedPnl >= 0
                                    ? "text-profit"
                                    : "text-loss"
                                }`}
                              >
                                {format.formatMoney(
                                  summary.openUnrealizedPnl,
                                  currency,
                                  { decimals: 2, signed: true },
                                )}
                              </span>
                            </span>
                          </div>
                          <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                            {t("Based on recorded trades")}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <a
                    href="#trades"
                    onClick={() => setNotificationsOpen(false)}
                    className="mt-2 flex items-center justify-between rounded-xl px-3 py-2.5 text-[11px] font-medium text-slate-400 transition hover:bg-white/[0.035] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
                  >
                    {summary.totalTrades === 0
                      ? t("Open the trade log")
                      : t("Review recent trades")}
                    <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5 border-l border-white/[0.07] pl-2.5 sm:pl-3">
            <div className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-avatar-from to-avatar-to text-[10px] font-bold text-avatar-text shadow-lg">
              LT
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink-950 bg-profitStrong" />
            </div>
            <div className="hidden xl:block">
              <p className="text-[11px] font-semibold text-slate-300">
                {t("Local trader")}
              </p>
              <p className="mt-0.5 text-[9px] text-slate-500">
                {t("{{currency}} account", { currency })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
