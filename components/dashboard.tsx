"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CircleDollarSign,
  Database,
  Layers,
  LineChart,
  Plus,
  Scale,
  ShieldAlert,
  Target,
  Wallet,
} from "lucide-react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { BrandLogo } from "@/components/brand-logo";
import { DataModal } from "@/components/data-modal";
import { EquityChart } from "@/components/equity-chart";
import { ExecutionPanel } from "@/components/execution-panel";
import { MetricCard } from "@/components/metric-card";
import { MobileSidebar, Sidebar, type SectionId } from "@/components/sidebar";
import { SettingsModal } from "@/components/settings-modal";
import { Toast, type ToastState } from "@/components/toast";
import { Topbar } from "@/components/topbar";
import { TradeModal } from "@/components/trade-modal";
import { TradesTable } from "@/components/trades-table";
import { useApp } from "@/lib/app-context";
import { apiRequest, ApiError } from "@/lib/client";
import { translateServerMessage } from "@/lib/i18n";
import { EMPTY_VALUE } from "@/lib/presentation";
import type { DashboardData, TradeView } from "@/lib/types";

interface DashboardProps {
  initialData: DashboardData;
}

interface TradeModalState {
  open: boolean;
  mode: "create" | "edit";
  trade: TradeView | null;
}

export function Dashboard({ initialData }: DashboardProps) {
  const { t, format, language } = useApp();
  const [data, setData] = useState<DashboardData>(initialData);
  const [activeSection, setActiveSection] = useState<SectionId>("overview");
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [tradeModal, setTradeModal] = useState<TradeModalState>({
    open: false,
    mode: "create",
    trade: null,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TradeView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const { summary, settings, trades, equityCurve, strategies, today } = data;
  const currency = settings.currency;

  const showToast = useCallback((kind: ToastState["kind"], message: string) => {
    setToast({ id: Date.now(), kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleNavigate = useCallback((section: SectionId) => {
    setActiveSection(section);
    setMobileNavigationOpen(false);
  }, []);

  const closeMobileNavigation = useCallback(() => {
    setMobileNavigationOpen(false);
  }, []);

  const openCreateTrade = useCallback(() => {
    setTradeModal({ open: true, mode: "create", trade: null });
  }, []);

  const openEditTrade = useCallback((trade: TradeView) => {
    setTradeModal({ open: true, mode: "edit", trade });
  }, []);

  const closeTradeModal = useCallback(() => {
    setTradeModal((current) => ({ ...current, open: false }));
  }, []);

  const handleTradeSaved = useCallback(
    (next: DashboardData, message: string) => {
      setData(next);
      setTradeModal({ open: false, mode: "create", trade: null });
      showToast("success", message);
    },
    [showToast],
  );

  const handleSettingsSaved = useCallback(
    (next: DashboardData, message: string) => {
      setData(next);
      setSettingsOpen(false);
      showToast("success", message);
    },
    [showToast],
  );

  const handleImported = useCallback(
    (next: DashboardData, message: string) => {
      setData(next);
      setDataOpen(false);
      showToast("success", message);
    },
    [showToast],
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);

    try {
      const response = await apiRequest<{ data: DashboardData }>(
        `/api/trades/${deleteTarget.id}`,
        { method: "DELETE" },
      );
      setData(response.data);
      showToast(
        "success",
        t("{{symbol}} trade deleted.", { symbol: deleteTarget.symbol }),
      );
      setDeleteTarget(null);
    } catch (error) {
      showToast(
        "error",
        error instanceof ApiError
          ? translateServerMessage(error.message, language)
          : t("Trade could not be deleted."),
      );
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, showToast, t, language]);

  const strategyOptions = useMemo(
    () =>
      Array.from(new Set(trades.map((trade) => trade.strategy))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [trades],
  );

  const hasTrades = summary.totalTrades > 0;
  const hasClosedTrades = summary.closedTrades > 0;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-ink-950">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-64 left-[28%] h-[38rem] w-[38rem] rounded-full bg-brand-mid/[0.035] blur-[130px]" />
        <div className="absolute -right-40 top-[32%] h-[30rem] w-[30rem] rounded-full bg-accentMid/[0.025] blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
            maskImage:
              "radial-gradient(ellipse 75% 42% at 50% 0%, black 10%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 75% 42% at 50% 0%, black 10%, transparent 75%)",
          }}
        />
      </div>

      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        summary={summary}
        totalTrades={summary.totalTrades}
        currency={currency}
        onAddTrade={openCreateTrade}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <MobileSidebar
        open={mobileNavigationOpen}
        onClose={closeMobileNavigation}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        summary={summary}
        totalTrades={summary.totalTrades}
        currency={currency}
        onAddTrade={openCreateTrade}
        onOpenData={() => setDataOpen(true)}
        onOpenSettings={() => {
          setSettingsOpen(true);
          setMobileNavigationOpen(false);
        }}
      />

      <div className="app-main-offset relative">
        <Topbar
          summary={summary}
          currency={currency}
          today={today}
          onMenuOpen={() => setMobileNavigationOpen(true)}
          onAddTrade={openCreateTrade}
          onOpenData={() => setDataOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1540px] px-4 pb-6 sm:px-6 lg:px-8">
          <section
            id="overview"
            className="relative scroll-mt-24 pb-6 pt-7 sm:pt-9"
          >
            <div className="flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-2xl animate-fade-up">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-2.5 py-1">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-profitStrong opacity-40" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-profitStrong" />
                    </span>
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                      {t("Personal journal")}
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">
                    {format.formatLongDate(today)}
                  </span>
                  <span className="hidden items-center gap-1 text-[9px] text-slate-500 sm:inline-flex">
                    <span className="h-1 w-1 rounded-full bg-profitStrong/60" />
                    {t("Local-only")}
                  </span>
                </div>

                <h1 className="mt-5 text-[30px] font-semibold leading-[1.12] tracking-[-0.04em] text-white sm:text-[36px]">
                  {hasTrades ? t("Trading overview") : t("Your journal starts here")}
                  <span className="text-profitStrong">.</span>
                </h1>
                <p className="mt-3 max-w-xl text-[13px] leading-6 text-slate-400">
                  {hasTrades ? (
                    <>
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
                      )}{" "}
                      {summary.openPositions > 0
                        ? t(
                            summary.openPositions === 1
                              ? "Account equity: {{equity}} including estimated P&L from {{count}} open position."
                              : "Account equity: {{equity}} including estimated P&L from {{count}} open positions.",
                            {
                              count: format.formatNumber(summary.openPositions),
                              equity: format.formatMoney(
                                summary.accountEquity,
                                currency,
                                { decimals: 2 },
                              ),
                            },
                          )
                        : t("No open positions.")}
                    </>
                  ) : (
                    t(
                      "Record your first USDT-margined futures trade. Realized balance starts at {{amount}} and every metric updates from your local database.",
                      {
                        amount: format.formatMoney(
                          summary.initialBalance,
                          currency,
                          { decimals: 2 },
                        ),
                      },
                    )
                  )}
                </p>
              </div>

              <div className="flex animate-fade-up flex-col gap-2 sm:flex-row [animation-delay:80ms]">
                <button
                  type="button"
                  onClick={openCreateTrade}
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[11px] font-semibold text-onPrimary shadow-[0_12px_40px_-14px_rgba(69,227,167,0.55)] transition hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                  {t("Add trade")}
                  <ArrowUpRight
                    className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    strokeWidth={2}
                  />
                </button>
                <a
                  href="#trades"
                  onClick={() => setActiveSection("trades")}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/[0.075] bg-white/[0.025] px-4 text-[11px] font-medium text-slate-300 transition hover:border-white/[0.13] hover:bg-white/[0.055] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
                >
                  <LineChart className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {t("Review trade log")}
                </a>
              </div>
            </div>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
              <BalanceStat
                label={t("Realized balance")}
                value={format.formatMoney(summary.realizedBalance, currency, {
                  decimals: 2,
                })}
                hint={t("Initial {{initial}} + closed P&L", {
                  initial: format.formatMoney(summary.initialBalance, currency),
                })}
                icon={Wallet}
                tone="mint"
                badge={t("Realized")}
              />
              <BalanceStat
                label={t("Unrealized P&L")}
                value={format.formatMoney(summary.openUnrealizedPnl, currency, {
                  decimals: 2,
                  signed: true,
                })}
                hint={t(
                  summary.openPositions === 1
                    ? "{{count}} open position · mark to market"
                    : "{{count}} open positions · mark to market",
                  { count: format.formatNumber(summary.openPositions) },
                )}
                icon={Layers}
                tone={summary.openUnrealizedPnl >= 0 ? "mint" : "rose"}
                badge={t("Unrealized")}
              />
              <BalanceStat
                label={t("Account equity")}
                value={format.formatMoney(summary.accountEquity, currency, {
                  decimals: 2,
                })}
                hint={t("Realized balance + unrealized P&L")}
                icon={CircleDollarSign}
                tone="cyan"
                badge={t("Total")}
              />
              <BalanceStat
                label={t("Margin in use")}
                value={format.formatMoney(summary.openMargin, currency, {
                  decimals: 2,
                })}
                hint={t("Locked collateral · {{fees}} total fees", {
                  fees: format.formatMoney(summary.totalFees, currency),
                })}
                icon={ShieldAlert}
                tone="amber"
                badge={t("Collateral")}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[9px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <Database className="h-3 w-3" />
                {t("Persisted in local SQLite")}
              </span>
              <span className="h-3 w-px bg-white/[0.07]" />
              <span>{t("USD / USDT linear futures")}</span>
              <span className="h-3 w-px bg-white/[0.07]" />
              <span>{t("Manual entries only · No exchange connection")}</span>
            </div>
          </section>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label={t("Realized net P&L")}
              value={format.formatMoney(summary.realizedPnl, currency, {
                decimals: 2,
                signed: true,
              })}
              hint={
                hasClosedTrades
                  ? t("{{percent}} return on starting balance", {
                      percent: format.formatPercent(summary.realizedReturn, {
                        signed: true,
                      }),
                    })
                  : t("Starts after your first closed trade")
              }
              badge={hasClosedTrades ? t("Realized") : t("No closed trades")}
              sparkline={summary.sparklines.equity}
              accent="mint"
              icon={CircleDollarSign}
              delay={40}
            />
            <MetricCard
              label={t("Win rate")}
              value={
                hasClosedTrades ? format.formatPercent(summary.winRate) : EMPTY_VALUE
              }
              hint={t(
                summary.breakevens > 0
                  ? "{{wins}} wins · {{losses}} losses · {{be}} BE"
                  : "{{wins}} wins · {{losses}} losses",
                {
                  wins: format.formatNumber(summary.wins),
                  losses: format.formatNumber(summary.losses),
                  be: format.formatNumber(summary.breakevens),
                },
              )}
              badge={hasClosedTrades ? t("Closed trades") : t("Awaiting first close")}
              sparkline={summary.sparklines.winRate}
              accent="cyan"
              icon={Target}
              delay={90}
            />
            <MetricCard
              label={t("Profit factor")}
              value={
                summary.profitFactor === null
                  ? "—"
                  : format.formatFactor(summary.profitFactor, 2)
              }
              hint={
                hasClosedTrades
                  ? t("{{amount}} total net gains", {
                      amount: format.formatMoney(summary.grossProfit, currency),
                    })
                  : t("Total net gains ÷ absolute total net losses")
              }
              badge={
                summary.profitFactor === null
                  ? t("No loss data yet")
                  : t("Closed trades")
              }
              sparkline={summary.sparklines.profitFactor}
              accent="violet"
              icon={Scale}
              delay={140}
            />
            <MetricCard
              label={t("Max drawdown")}
              value={
                hasClosedTrades
                  ? format.formatPercent(summary.maxDrawdown, { decimals: 1 })
                  : format.formatPercent(0, { decimals: 1 })
              }
              hint={t("Peak-to-trough on realized balance")}
              badge={
                !hasClosedTrades || summary.maxDrawdown <= 0
                  ? t("No drawdown recorded")
                  : summary.maxDrawdownDays > 0
                    ? t(
                        summary.maxDrawdownDays === 1
                          ? "{{count}} day from peak to trough"
                          : "{{count}} days from peak to trough",
                        { count: format.formatNumber(summary.maxDrawdownDays) },
                      )
                    : t("Same-day drawdown")
              }
              sparkline={summary.sparklines.drawdown}
              accent="amber"
              icon={ShieldAlert}
              delay={190}
            />
          </div>

          <div className="mt-3 grid animate-fade-up gap-3 [animation-delay:240ms] xl:grid-cols-[minmax(0,1fr)_350px]">
            <EquityChart
              data={equityCurve}
              summary={summary}
              latestDate={today}
              currency={currency}
            />
            <ExecutionPanel
              summary={summary}
              strategies={strategies}
              currency={currency}
            />
          </div>

          <div className="mt-4 animate-fade-up [animation-delay:300ms]">
            <TradesTable
              trades={trades}
              currency={currency}
              onAddTrade={openCreateTrade}
              onEdit={openEditTrade}
              onDelete={setDeleteTarget}
            />
          </div>

          <footer className="mt-7 flex flex-col gap-2 border-t border-white/[0.05] pb-2 pt-5 text-[10px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2">
              <BrandLogo
                variant="symbol"
                className="h-4 w-auto shrink-0"
              />
              <span>
                {t(
                  "Navtally · Single-user local trading journal · Not financial advice.",
                )}
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span className="h-1 w-1 rounded-full bg-profitStrong/70" />
              {t("Stored on this device · No external API")}
              <ArrowRight className="h-3 w-3 rtl:-scale-x-100" />
            </p>
          </footer>
        </main>
      </div>

      <TradeModal
        open={tradeModal.open}
        mode={tradeModal.mode}
        trade={tradeModal.trade}
        currency={currency}
        strategies={strategyOptions}
        today={today}
        onClose={closeTradeModal}
        onSaved={handleTradeSaved}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        totalTrades={summary.totalTrades}
        onClose={() => setSettingsOpen(false)}
        onSaved={handleSettingsSaved}
      />

      <DataModal
        trades={trades}
        open={dataOpen}
        totalTrades={summary.totalTrades}
        onClose={() => setDataOpen(false)}
        onImported={handleImported}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t("Delete this trade?")}
        description={
          deleteTarget
            ? `${deleteTarget.symbol} · ${t(deleteTarget.side)} · ${t(deleteTarget.status)}`
            : t("This action cannot be undone.")
        }
        confirmLabel={t("Delete trade")}
        busy={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleDelete()}
      >
        {deleteTarget ? (
          <div className="space-y-2">
            <p>
              {t(
                "Deleting this trade updates your balance, performance metrics, and realized balance chart. This can't be undone.",
              )}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
              <div>
                <p className="text-dangerMuted">{t("Net P&L")}</p>
                <p className="mt-0.5 font-mono text-dangerTextStrong">
                  {format.formatMoney(deleteTarget.netPnl, currency, {
                    decimals: 2,
                    signed: true,
                  })}
                </p>
              </div>
              <div>
                <p className="text-dangerMuted">{t("Entry")}</p>
                <p className="mt-0.5 font-mono text-dangerTextStrong">
                  {format.formatStoredLongDate(
                    deleteTarget.entryDate,
                    deleteTarget.entryTime,
                  )}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

function BalanceStat({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  badge,
}: {
  label: string;
  value: string;
  hint: string;
  icon: typeof Wallet;
  tone: "mint" | "rose" | "cyan" | "amber";
  badge: string;
}) {
  const styles = {
    mint: {
      icon: "border-profitStrong/15 bg-profitStrong/[0.07] text-profit",
      value: "text-white",
      badge: "border-profitStrong/15 bg-profitStrong/[0.05] text-profit",
    },
    rose: {
      icon: "border-lossStrong/15 bg-lossStrong/[0.07] text-loss",
      value: "text-dangerText",
      badge: "border-lossStrong/15 bg-lossStrong/[0.05] text-loss",
    },
    cyan: {
      icon: "border-infoStrong/15 bg-infoStrong/[0.07] text-info",
      value: "text-white",
      badge: "border-infoStrong/15 bg-infoStrong/[0.05] text-info",
    },
    amber: {
      icon: "border-warningStrong/15 bg-warningStrong/[0.07] text-warning",
      value: "text-white",
      badge: "border-warningStrong/15 bg-warningStrong/[0.05] text-warning",
    },
  }[tone];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/[0.065] bg-white/[0.022] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            {label}
          </p>
          <p
            className={`mt-2 font-mono text-[17px] font-medium tracking-[-0.04em] sm:text-[18px] ${styles.value}`}
          >
            {value}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${styles.icon}`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
          </span>
          <span
            className={`rounded border px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.1em] ${styles.badge}`}
          >
            {badge}
          </span>
        </div>
      </div>
      <p className="mt-2 text-[9px] leading-4 text-slate-400">{hint}</p>
    </div>
  );
}
