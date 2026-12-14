"use client";

import {
  Crosshair,
  Database,
  Gauge,
  HardDrive,
  LayoutDashboard,
  LineChart,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Table2,
  X,
} from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { useDialogA11y } from "@/lib/dialog-a11y";
import { useApp } from "@/lib/app-context";
import {
  DRAWDOWN_WARNING_THRESHOLD,
  drawdownWarning,
} from "@/lib/presentation";
import type { Currency, DashboardSummary } from "@/lib/types";

export type SectionId = "overview" | "equity" | "execution" | "trades";

interface SidebarProps {
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
  summary: DashboardSummary;
  totalTrades: number;
  currency: Currency;
  onAddTrade: () => void;
  onOpenSettings: () => void;
}

interface MobileSidebarProps extends SidebarProps {
  open: boolean;
  onClose: () => void;
}

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", href: "#overview", icon: LayoutDashboard },
  { id: "equity", label: "Realized balance chart", href: "#equity", icon: LineChart },
  { id: "execution", label: "Trade analysis", href: "#execution", icon: Crosshair },
  { id: "trades", label: "Trade log", href: "#trades", icon: Table2 },
];

function SidebarContent({
  activeSection,
  onNavigate,
  summary,
  totalTrades,
  currency,
  onAddTrade,
  onOpenSettings,
  onOpenData,
  onClose,
}: SidebarProps & { onOpenData?: () => void; onClose?: () => void }) {
  const { t, format } = useApp();
  const warning = drawdownWarning(summary.maxDrawdown);
  const riskUsage = Math.min(
    (summary.maxDrawdown / DRAWDOWN_WARNING_THRESHOLD) * 100,
    100,
  );
  const hasTrades = totalTrades > 0;
  const threshold = format.formatNumber(DRAWDOWN_WARNING_THRESHOLD, 1);

  return (
    <div className="relative flex h-full flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-20 h-64 w-64 rounded-full bg-brand-mid/[0.055] blur-3xl"
      />

      <div className="flex h-20 shrink-0 items-center justify-between px-5">
        <a
          href="#overview"
          onClick={() => onNavigate("overview")}
          className="flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
          aria-label={t("Navtally home")}
        >
          <BrandLogo variant="horizontal" className="h-9 w-auto" />
        </a>

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.025] text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
            aria-label={t("Close navigation menu")}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-4 pt-1">
        <button
          type="button"
          onClick={() => {
            onAddTrade();
            onClose?.();
          }}
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-[11px] font-semibold text-onPrimary shadow-[0_10px_34px_-16px_rgba(69,227,167,0.6)] transition hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
          {t("Add trade")}
        </button>

        <p className="mt-5 px-3 text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">
          {t("Workspace")}
        </p>

        <nav aria-label={t("Primary navigation")} className="mt-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                  isActive
                    ? "bg-white/[0.06] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]"
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                }`}
              >
                {isActive ? (
                  <span className="absolute -left-3 h-5 w-[2px] rounded-full bg-profitStrong shadow-[0_0_12px_rgba(69,227,167,0.8)]" />
                ) : null}
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                    isActive
                      ? "text-profit"
                      : "text-slate-500 group-hover:text-slate-300"
                  }`}
                  strokeWidth={1.8}
                />
                <span className="flex-1">{t(item.label)}</span>
                {item.id === "trades" ? (
                  <span className="rounded-md border border-white/[0.06] bg-fieldSubtle px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                    {format.formatNumber(totalTrades)}
                  </span>
                ) : null}
              </a>
            );
          })}
        </nav>

        {onOpenData ? (
          <button
            type="button"
            onClick={() => {
              onOpenData();
              onClose?.();
            }}
            className="mt-1 flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/[0.03] hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo lg:hidden"
          >
            <Database className="h-[17px] w-[17px] shrink-0 text-slate-500" strokeWidth={1.8} />
            <span className="flex-1">{t("Journal data & backups")}</span>
          </button>
        ) : null}

        <div className="mt-6">
          <p className="px-3 text-[9px] font-bold uppercase tracking-[0.22em] text-slate-500">
            {t("Risk monitor")}
          </p>
          <div
            className={`relative mt-3 overflow-hidden rounded-2xl border p-4 ${
              warning.active
                ? "border-warningStrong/30 bg-warningStrong/[0.045]"
                : "border-white/[0.065] bg-white/[0.025]"
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -right-10 -top-12 h-24 w-24 rounded-full blur-2xl ${
                warning.active ? "bg-warningStrong/[0.12]" : "bg-profitStrong/[0.07]"
              }`}
            />
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-slate-300">
                {t(warning.active ? "Drawdown warning" : "Drawdown monitor")}
              </p>
              {warning.active ? (
                <ShieldAlert className="h-4 w-4 text-warning" strokeWidth={1.8} />
              ) : (
                <ShieldCheck className="h-4 w-4 text-profitStrong/80" strokeWidth={1.8} />
              )}
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-medium tracking-[-0.04em] text-white">
                {format.formatPercent(summary.maxDrawdown, { decimals: 1 })}
              </span>
              <span className="text-[10px] text-slate-500">
                {t("of {{value}}%", { value: threshold })}
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${
                  warning.active
                    ? "from-warningStrong via-lossStrong to-lossStrong"
                    : "from-viz-profitMid via-viz-profit to-viz-profitLight"
                }`}
                style={{ width: `${riskUsage}%` }}
              />
            </div>
            <p className="mt-2.5 text-[10px] leading-relaxed text-slate-500">
              {!hasTrades
                ? t("Drawdown appears after your first closed trade.")
                : warning.active
                  ? t("At or above the {{value}}% threshold · review risk", {
                      value: threshold,
                    })
                  : t("Below the {{value}}% threshold", { value: threshold })}
            </p>
            <p className="mt-1 text-[9px] leading-relaxed text-slate-500">
              {t("Monitoring only · no automatic trading action")}
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.055] bg-gradient-to-br from-white/[0.035] to-transparent p-4">
          <div className="flex items-center justify-between">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accentStrong/10 text-accent">
              <Gauge className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <span className="rounded-full border border-profitStrong/15 bg-profitStrong/[0.06] px-2 py-0.5 text-[9px] font-semibold text-profit">
              {hasTrades
                ? t("{{rate}}% win", {
                    rate: format.formatNumber(summary.winRate, 0),
                  })
                : t("Ready")}
            </span>
          </div>
          <p className="mt-3 text-[11px] font-medium text-slate-300">
            {t("Journal status")}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            {hasTrades
              ? t("{{closed}} closed · {{open}} open", {
                  closed: format.formatNumber(summary.closedTrades),
                  open: format.formatNumber(summary.openPositions),
                })
              : t("Add your first trade to begin tracking.")}
          </p>
        </div>
      </div>

      <div className="border-t border-white/[0.055] p-3">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t("Account settings")}
          className="flex w-full items-center gap-3 rounded-xl border border-transparent p-2 text-left transition hover:border-white/[0.055] hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
        >
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-avatar-from to-avatar-to text-[10px] font-bold text-avatar-text shadow-lg">
            LT
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar bg-profitStrong" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-200">
              {t("Local trader")}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
              {format.formatCompactMoney(summary.realizedBalance, currency)} ·{" "}
              {currency}
            </p>
          </div>
          <Settings className="h-3.5 w-3.5 text-slate-500" />
        </button>
        <div className="mt-2 flex items-center gap-1.5 px-2 text-[9px] tracking-wide text-slate-500">
          <HardDrive className="h-3 w-3" />
          {t("Local SQLite journal · v1.1")}
        </div>
        <p className="sr-only">
          {t("Realized account balance: {{amount}}", {
            amount: format.formatMoney(summary.realizedBalance, currency, {
              decimals: 2,
            }),
          })}
        </p>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-white/[0.055] bg-sidebar/95 shadow-[16px_0_60px_-35px_rgba(0,0,0,0.9)] backdrop-blur-xl lg:flex">
      <SidebarContent {...props} />
    </aside>
  );
}

export function MobileSidebar({
  open,
  onClose,
  activeSection,
  onNavigate,
  summary,
  totalTrades,
  currency,
  onAddTrade,
  onOpenSettings,
  onOpenData,
}: MobileSidebarProps & { onOpenData: () => void }) {
  const { t } = useApp();
  const dialogRef = useDialogA11y<HTMLDivElement>({
    active: open,
    onClose,
    initialFocus: "container",
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        tabIndex={-1}
        aria-label={t("Close navigation menu")}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("Navigation")}
        tabIndex={-1}
        className="absolute inset-y-0 left-0 w-[86%] max-w-[300px] animate-drawer-in border-r border-white/[0.07] bg-sidebar shadow-2xl focus:outline-none"
      >
        <SidebarContent
          activeSection={activeSection}
          onNavigate={onNavigate}
          summary={summary}
          totalTrades={totalTrades}
          currency={currency}
          onAddTrade={onAddTrade}
          onOpenSettings={onOpenSettings}
          onOpenData={onOpenData}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
