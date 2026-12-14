"use client";

import {
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchX,
  Table2,
  Trash2,
} from "lucide-react";

import { useApp } from "@/lib/app-context";
import { tradesToCsv } from "@/lib/csv";
import { dateTimeMs } from "@/lib/format";
import type {
  Currency,
  TradeOutcome,
  TradeSide,
  TradeStatus,
  TradeView,
} from "@/lib/types";

type StatusFilter = "all" | TradeStatus;
type ResultFilter = "all" | "wins" | "losses" | "breakevens";
type SideFilter = "all" | TradeSide;

interface TradesTableProps {
  trades: TradeView[];
  currency: Currency;
  onAddTrade: () => void;
  onEdit: (trade: TradeView) => void;
  onDelete: (trade: TradeView) => void;
}

const PAGE_SIZE = 8;

const SYMBOL_STYLES = [
  "border-profitStrong/15 bg-profitStrong/[0.07] text-profit",
  "border-skyStrong/15 bg-skyStrong/[0.06] text-sky",
  "border-accentStrong/15 bg-accentStrong/[0.06] text-accent",
  "border-warningStrong/15 bg-warningStrong/[0.06] text-warning",
  "border-infoStrong/15 bg-infoStrong/[0.06] text-info",
  "border-lossStrong/15 bg-lossStrong/[0.06] text-loss",
  "border-brandBlueStrong/15 bg-brandBlueStrong/[0.06] text-brandBlue",
];

function symbolStyle(symbol: string): string {
  const hash = Array.from(symbol).reduce(
    (total, character) => total + character.charCodeAt(0),
    0,
  );
  return SYMBOL_STYLES[hash % SYMBOL_STYLES.length];
}

function SymbolMark({ symbol }: { symbol: string }) {
  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-[9px] font-semibold ${symbolStyle(symbol)}`}
    >
      {symbol.slice(0, 3)}
    </div>
  );
}

function SidePill({ side }: { side: TradeSide }) {
  const { t } = useApp();
  const isLong = side === "Long";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-semibold ${
        isLong
          ? "border-profitStrong/15 bg-profitStrong/[0.055] text-profit"
          : "border-lossStrong/15 bg-lossStrong/[0.055] text-loss"
      }`}
    >
      {isLong ? (
        <ArrowUpRight className="h-2.5 w-2.5" strokeWidth={2.2} />
      ) : (
        <ArrowDownRight className="h-2.5 w-2.5" strokeWidth={2.2} />
      )}
      {t(side)}
    </span>
  );
}

function StatusPill({
  status,
  outcome,
}: {
  status: TradeStatus;
  outcome: TradeOutcome | null;
}) {
  const { t } = useApp();
  if (status === "Open") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-skyStrong/15 bg-skyStrong/[0.055] px-2 py-1 text-[9px] font-medium text-sky">
        <span className="h-1 w-1 rounded-full bg-skyStrong" />
        {t("Open")}
      </span>
    );
  }

  const tone =
    outcome === "Win"
      ? "border-profitStrong/10 bg-profitStrong/[0.045] text-profit/90"
      : outcome === "Loss"
        ? "border-lossStrong/10 bg-lossStrong/[0.045] text-loss/90"
        : "border-slateStrong/10 bg-slateStrong/[0.045] text-slate-300/90";
  const dot =
    outcome === "Win"
      ? "bg-profitStrong"
      : outcome === "Loss"
        ? "bg-lossStrong"
        : "bg-slateStrong";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[9px] font-medium ${tone}`}
    >
      <span className={`h-1 w-1 rounded-full ${dot}`} />
      {outcome ? t(outcome) : t("Closed")}
    </span>
  );
}

const selectClass =
  "h-9 rounded-xl border border-white/[0.075] bg-field px-2.5 text-[10px] text-slate-300 outline-none transition hover:border-white/[0.13] focus:border-focusBorder focus:ring-2 focus:ring-profitStrong/10";

export function TradesTable({
  trades,
  currency,
  onAddTrade,
  onEdit,
  onDelete,
}: TradesTableProps) {
  const { t, format } = useApp();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [resultFilter, setResultFilter] = useState<ResultFilter>("all");
  const [sideFilter, setSideFilter] = useState<SideFilter>("all");
  const [strategyFilter, setStrategyFilter] = useState("all");
  const [page, setPage] = useState(1);
  const deferredQuery = useDeferredValue(query);

  const strategyOptions = useMemo(
    () =>
      Array.from(new Set(trades.map((trade) => trade.strategy))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [trades],
  );

  const sortedTrades = useMemo(
    () =>
      [...trades].sort((a, b) => {
        if (a.status !== b.status) return a.status === "Open" ? -1 : 1;
        const aTime = dateTimeMs(a.entryDate, a.entryTime);
        const bTime = dateTimeMs(b.entryDate, b.entryTime);
        if (aTime !== bTime) return bTime - aTime;
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [trades],
  );

  const filteredTrades = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase();

    return sortedTrades.filter((trade) => {
      if (statusFilter !== "all" && trade.status !== statusFilter) return false;
      if (sideFilter !== "all" && trade.side !== sideFilter) return false;
      if (strategyFilter !== "all" && trade.strategy !== strategyFilter) {
        return false;
      }

      if (resultFilter !== "all") {
        if (trade.status !== "Closed") return false;
        if (resultFilter === "wins" && trade.outcome !== "Win") return false;
        if (resultFilter === "losses" && trade.outcome !== "Loss") return false;
        if (
          resultFilter === "breakevens" &&
          trade.outcome !== "Breakeven"
        ) {
          return false;
        }
      }

      if (normalizedQuery) {
        const haystack =
          `${trade.symbol} ${trade.strategy} ${trade.notes} ${trade.side} ${trade.status}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [
    deferredQuery,
    resultFilter,
    sideFilter,
    sortedTrades,
    statusFilter,
    strategyFilter,
  ]);

  const pageCount = Math.max(1, Math.ceil(filteredTrades.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleTrades = filteredTrades.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const firstVisible = filteredTrades.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastVisible = Math.min(currentPage * PAGE_SIZE, filteredTrades.length);

  const hasFilters =
    query.trim() !== "" ||
    statusFilter !== "all" ||
    resultFilter !== "all" ||
    sideFilter !== "all" ||
    strategyFilter !== "all";

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setResultFilter("all");
    setSideFilter("all");
    setStrategyFilter("all");
    setPage(1);
  };

  const exportFiltered = () => {
    const csv = tradesToCsv(filteredTrades);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `navtally-trades-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="trades"
      aria-labelledby="trades-title"
      className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.07] bg-panel/80 shadow-panel backdrop-blur-sm"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />

      <div className="flex flex-col gap-3 border-b border-white/[0.055] p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-infoStrong shadow-[0_0_8px_rgba(34,211,238,0.7)]" />
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              {t("Trade log")}
            </p>
          </div>
          <h2
            id="trades-title"
            className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-white"
          >
            {t("Open and closed trades")}
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            {trades.length === 0
              ? t("No positions recorded yet.")
              : t("{{shown}} of {{total}} positions shown · {{open}} open", {
                  shown: format.formatNumber(filteredTrades.length),
                  total: format.formatNumber(trades.length),
                  open: format.formatNumber(
                    trades.filter((trade) => trade.status === "Open").length,
                  ),
                })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportFiltered}
            disabled={filteredTrades.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2.5 text-[10px] font-medium text-slate-300 transition hover:border-white/[0.14] hover:bg-white/[0.055] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t("Export CSV")}
          </button>
          <button
            type="button"
            onClick={onAddTrade}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-[10px] font-semibold text-onPrimary transition hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
            {t("Add trade")}
          </button>
        </div>
      </div>

      {trades.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-11 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-infoStrong/15 bg-infoStrong/[0.055] text-info">
            <Table2 className="h-5 w-5" strokeWidth={1.7} />
          </div>
          <h3 className="mt-3.5 text-sm font-semibold text-slate-200">
            {t("No trades recorded yet")}
          </h3>
          <p className="mt-1.5 max-w-md text-[11px] leading-5 text-slate-400">
            {t(
              "Record an open position or a closed futures trade to populate your journal and dashboard.",
            )}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onAddTrade}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-[10px] font-semibold text-onPrimary transition hover:bg-primaryHover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusRing focus-visible:ring-offset-2 focus-visible:ring-offset-panel"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
              {t("Record your first trade")}
            </button>
            <a
              href="/api/export?format=csv"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[10px] font-medium text-slate-400 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
            >
              <Download className="h-3.5 w-3.5" />
              {t("Download empty CSV template")}
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2 border-b border-white/[0.05] px-5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-6">
            <div className="relative min-w-0 flex-1 sm:max-w-[260px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder={t("Search symbol, strategy, or notes…")}
                aria-label={t("Search trades")}
                className="h-9 w-full rounded-xl border border-white/[0.075] bg-field pl-8 pr-3 text-[10px] text-slate-200 outline-none transition placeholder:text-slate-500 focus:border-focusBorder focus:ring-2 focus:ring-profitStrong/10"
              />
            </div>

            <div className="flex w-fit rounded-xl border border-white/[0.06] bg-fieldSubtle p-0.5">
              {(["all", "Open", "Closed"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setStatusFilter(option);
                    setPage(1);
                  }}
                  aria-pressed={statusFilter === option}
                  className={`rounded-lg px-2 py-1.5 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo ${
                    statusFilter === option
                      ? "bg-selection text-white"
                      : "text-slate-500 hover:text-slate-300"
                  }`}
                >
                  {option === "all" ? t("All") : t(option)}
                </button>
              ))}
            </div>

            <select
              value={resultFilter}
              onChange={(event) => {
                setResultFilter(event.target.value as ResultFilter);
                setPage(1);
              }}
              aria-label={t("Filter by result")}
              className={selectClass}
            >
              <option value="all">{t("All results")}</option>
              <option value="wins">{t("Wins")}</option>
              <option value="losses">{t("Losses")}</option>
              <option value="breakevens">{t("Breakeven")}</option>
            </select>

            <select
              value={sideFilter}
              onChange={(event) => {
                setSideFilter(event.target.value as SideFilter);
                setPage(1);
              }}
              aria-label={t("Filter by direction")}
              className={selectClass}
            >
              <option value="all">{t("Long & short")}</option>
              <option value="Long">{t("Long")}</option>
              <option value="Short">{t("Short")}</option>
            </select>

            <select
              value={strategyFilter}
              onChange={(event) => {
                setStrategyFilter(event.target.value);
                setPage(1);
              }}
              aria-label={t("Filter by strategy")}
              className={`${selectClass} max-w-[150px]`}
            >
              <option value="all">{t("All strategies")}</option>
              {strategyOptions.map((strategy) => (
                <option key={strategy} value={strategy}>
                  {strategy}
                </option>
              ))}
            </select>

            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-[10px] font-medium text-slate-400 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
              >
                <RotateCcw className="h-3 w-3" />
                {t("Reset")}
              </button>
            ) : null}
          </div>

          {filteredTrades.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <SearchX className="h-8 w-8 text-slate-500" strokeWidth={1.6} />
              <p className="mt-3 text-[12px] font-semibold text-slate-300">
                {t("No trades match these filters")}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {t("Try another symbol, direction, or result.")}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] px-2.5 text-[10px] font-medium text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                {t("Reset filters")}
              </button>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-white/[0.045] text-[9px] uppercase tracking-[0.13em] text-slate-400">
                      <th className="px-5 py-2.5 font-semibold sm:px-6">{t("Trade")}</th>
                      <th className="px-3 py-2.5 font-semibold">{t("Direction")}</th>
                      <th className="px-3 py-2.5 font-semibold">{t("Status")}</th>
                      <th className="px-3 py-2.5 font-semibold">{t("Entry")}</th>
                      <th className="px-3 py-2.5 font-semibold">{t("Exit / mark")}</th>
                      <th className="px-3 py-2.5 text-right font-semibold">{t("Qty")}</th>
                      <th className="px-3 py-2.5 text-right font-semibold">{t("Margin")}</th>
                      <th className="px-3 py-2.5 text-right font-semibold">{t("Net P&L")}</th>
                      <th className="px-3 py-2.5 text-right font-semibold">{t("Return on margin")}</th>
                      <th className="px-5 py-2.5 text-right font-semibold sm:px-6">
                        {t("Actions")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTrades.map((trade) => {
                      const isOpen = trade.status === "Open";
                      const positive = trade.netPnl >= 0;

                      return (
                        <tr
                          key={trade.id}
                          className="group border-b border-white/[0.035] transition-colors last:border-0 hover:bg-white/[0.018]"
                        >
                          <td className="px-5 py-3.5 sm:px-6">
                            <div className="flex items-center gap-2.5">
                              <SymbolMark symbol={trade.symbol} />
                              <div className="min-w-0">
                                <p className="truncate text-[11px] font-semibold text-slate-100">
                                  {trade.symbol}
                                </p>
                                <p className="mt-0.5 max-w-[150px] truncate text-[10px] text-slate-400" title={trade.strategy}>
                                  {trade.strategy}
                                  {trade.durationMinutes !== null ? (
                                    <span className="text-slate-500">
                                      {" "}
                                      · {format.formatDuration(trade.durationMinutes)}
                                    </span>
                                  ) : null}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3.5">
                            <SidePill side={trade.side} />
                          </td>
                          <td className="px-3 py-3.5">
                            <StatusPill
                              status={trade.status}
                              outcome={trade.outcome}
                            />
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-mono text-[10px] text-slate-300">
                              {format.formatPrice(trade.entryPrice)}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {format.formatStoredDateTime(
                                trade.entryDate,
                                trade.entryTime,
                              )}
                            </p>
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="font-mono text-[10px] text-slate-300">
                              {isOpen
                                ? format.formatPrice(trade.markPrice ?? trade.entryPrice)
                                : format.formatPrice(trade.exitPrice ?? trade.entryPrice)}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {isOpen ? (
                                <span className="text-sky/80">{t("Mark to market")}</span>
                              ) : (
                                <>
                                  {format.formatStoredDateTime(
                                    trade.exitDate ?? trade.entryDate,
                                    trade.exitTime ?? trade.entryTime,
                                  )}
                                </>
                              )}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <p className="font-mono text-[10px] text-slate-300">
                              {format.formatQuantity(trade.quantity)}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {trade.symbol.replace(/USDT$/i, "") || t("units")}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <p className="font-mono text-[10px] text-slate-300">
                              {format.formatMoney(trade.margin, currency, {
                                decimals: 2,
                              })}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {format.formatLeverage(trade.leverage)} ·{" "}
                              {format.formatMoney(trade.positionSize, currency)}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <p
                              className={`font-mono text-[11px] font-medium ${
                                positive ? "text-profit" : "text-loss"
                              }`}
                            >
                              {format.formatMoney(trade.netPnl, currency, {
                                decimals: 2,
                                signed: true,
                              })}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {t(isOpen ? "Unrealized" : "Realized")} · {t("fees")}{" "}
                              {format.formatMoney(
                                trade.tradingFees + trade.fundingFees,
                                currency,
                                { decimals: 2 },
                              )}
                            </p>
                          </td>
                          <td className="px-3 py-3.5 text-right">
                            <p
                              className={`font-mono text-[10px] ${
                                trade.roi >= 0 ? "text-profit" : "text-loss"
                              }`}
                            >
                              {format.formatPercent(trade.roi, { signed: true })}
                            </p>
                            <p className="mt-0.5 text-[9px] text-slate-400">
                              {t("on margin")}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-right sm:px-6">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => onEdit(trade)}
                                aria-label={t("Edit {{symbol}} trade", {
                                  symbol: trade.symbol,
                                })}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(trade)}
                                aria-label={t("Delete {{symbol}} trade", {
                                  symbol: trade.symbol,
                                })}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-lossStrong/10 hover:text-loss focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusDanger"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-white/[0.045] lg:hidden">
                {visibleTrades.map((trade) => {
                  const isOpen = trade.status === "Open";
                  const positive = trade.netPnl >= 0;

                  return (
                    <article key={trade.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <SymbolMark symbol={trade.symbol} />
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-semibold text-slate-100">
                              {trade.symbol}
                            </p>
                            <p className="mt-0.5 truncate text-[10px] text-slate-400">
                              {trade.strategy}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEdit(trade)}
                            aria-label={t("Edit {{symbol}} trade", {
                              symbol: trade.symbol,
                            })}
                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.06] text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(trade)}
                            aria-label={t("Delete {{symbol}} trade", {
                              symbol: trade.symbol,
                            })}
                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.06] text-slate-400 transition hover:bg-lossStrong/10 hover:text-loss focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusDanger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <SidePill side={trade.side} />
                        <StatusPill
                          status={trade.status}
                          outcome={trade.outcome}
                        />
                        <span className="rounded-md border border-white/[0.06] bg-white/[0.02] px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                          {format.formatLeverage(trade.leverage)}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-white/[0.055] bg-fieldSubtle p-3">
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t("Entry")}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-200">
                            {format.formatPrice(trade.entryPrice)}
                          </p>
                          <p className="mt-0.5 text-[9px] text-slate-400">
                            {format.formatStoredDateTime(
                              trade.entryDate,
                              trade.entryTime,
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t(isOpen ? "Mark" : "Exit")}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-200">
                            {isOpen
                              ? format.formatPrice(trade.markPrice ?? trade.entryPrice)
                              : format.formatPrice(trade.exitPrice ?? trade.entryPrice)}
                          </p>
                          <p className="mt-0.5 text-[9px] text-slate-400">
                            {isOpen
                              ? t("Unrealized")
                              : format.formatStoredDateTime(
                                  trade.exitDate ?? trade.entryDate,
                                  trade.exitTime ?? trade.entryTime,
                                )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t("Quantity")}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-200">
                            {format.formatQuantity(trade.quantity)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t("Margin")}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-200">
                            {format.formatMoney(trade.margin, currency, {
                              decimals: 2,
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t(isOpen ? "Unrealized net P&L" : "Realized net P&L")}
                          </p>
                          <p
                            className={`mt-1 font-mono text-sm font-medium ${
                              positive ? "text-profit" : "text-loss"
                            }`}
                          >
                            {format.formatMoney(trade.netPnl, currency, {
                              decimals: 2,
                              signed: true,
                            })}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[9px] uppercase tracking-[0.12em] text-slate-500">
                            {t("Return on margin")}
                          </p>
                          <p
                            className={`mt-1 font-mono text-xs ${
                              trade.roi >= 0 ? "text-profit" : "text-loss"
                            }`}
                          >
                            {format.formatPercent(trade.roi, { signed: true })}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2 border-t border-white/[0.05] px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p className="text-[10px] text-slate-400">
                  {t("Showing {{first}}–{{last}} of {{total}} · Page {{page}} of {{pages}}", {
                    first: format.formatNumber(firstVisible),
                    last: format.formatNumber(lastVisible),
                    total: format.formatNumber(filteredTrades.length),
                    page: format.formatNumber(currentPage),
                    pages: format.formatNumber(pageCount),
                  })}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    disabled={currentPage <= 1}
                    aria-label={t("Previous page")}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-slate-400 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((value) => Math.min(pageCount, value + 1))
                    }
                    disabled={currentPage >= pageCount}
                    aria-label={t("Next page")}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] text-slate-400 transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
