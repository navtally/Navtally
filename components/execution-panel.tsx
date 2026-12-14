"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Activity, Trophy } from "lucide-react";

import { useApp } from "@/lib/app-context";
import { EMPTY_VALUE } from "@/lib/presentation";
import { vizPalette } from "@/lib/theme";
import type {
  Currency,
  DashboardSummary,
  StrategyPerformance,
} from "@/lib/types";

interface ExecutionPanelProps {
  summary: DashboardSummary;
  strategies: StrategyPerformance[];
  currency: Currency;
}

export function ExecutionPanel({
  summary,
  strategies,
  currency,
}: ExecutionPanelProps) {
  const { t, format, language, resolvedTheme } = useApp();
  const viz = vizPalette(resolvedTheme);
  const percentSign = language === "fa" ? "٪" : "%";
  const pieData = [
    { name: t("Wins"), value: summary.wins, fill: viz.profit },
    { name: t("Losses"), value: summary.losses, fill: viz.loss },
    { name: t("Breakeven"), value: summary.breakevens, fill: viz.neutral },
  ].filter((item) => item.value > 0);
  const hasClosedTrades = summary.closedTrades > 0;
  const topStrategy = strategies[0];

  return (
    <section
      id="execution"
      aria-labelledby="execution-title"
      className="relative flex h-full scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-panel/80 p-5 shadow-panel backdrop-blur-sm sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-8 h-44 w-44 rounded-full bg-accentStrong/[0.045] blur-3xl"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-accentStrong shadow-[0_0_8px_rgba(167,139,250,0.7)]" />
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              {t("Trade performance")}
            </p>
          </div>
          <h2
            id="execution-title"
            className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-white"
          >
            {t("Closed trade outcomes")}
          </h2>
        </div>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-accentStrong/15 bg-accentStrong/[0.07] text-accent">
          <Activity className="h-4 w-4" strokeWidth={1.8} />
        </div>
      </div>

      <div className="relative mx-auto mt-2 h-[176px] w-full max-w-[240px]">
        {hasClosedTrades ? (
          <>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart
                title={t("Trade distribution")}
                desc={t(
                  summary.breakevens > 0
                    ? "{{wins}} wins · {{losses}} losses · {{be}} BE"
                    : "{{wins}} wins · {{losses}} losses",
                  {
                    wins: format.formatNumber(summary.wins),
                    losses: format.formatNumber(summary.losses),
                    be: format.formatNumber(summary.breakevens),
                  },
                )}
              >
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={57}
                  outerRadius={75}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={3}
                  cornerRadius={4}
                  stroke="none"
                  animationDuration={700}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  cursor={false}
                  content={({ active, payload }) => {
                    const item = payload?.[0];
                    if (!active || !item) return null;
                    const value = Number(item.value ?? 0);
                    const name = String(item.name ?? t("Trade"));

                    return (
                      <div className="rounded-lg border border-white/[0.09] bg-elevated/95 px-3 py-2 shadow-xl backdrop-blur-xl">
                        <p className="text-[9px] uppercase tracking-[0.14em] text-slate-400">
                          {name}
                        </p>
                        <p className="mt-0.5 font-mono text-sm text-white">
                          {value === 1
                            ? t("{{count}} trade", {
                                count: format.formatNumber(value),
                              })
                            : t("{{count}} trades", {
                                count: format.formatNumber(value),
                              })}
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-mono text-[25px] font-medium leading-none tracking-[-0.06em] text-white">
                {format.formatNumber(summary.winRate, 1)}
                <span className="ml-0.5 text-sm text-slate-400">{percentSign}</span>
              </p>
              <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                {t("Win rate")}
              </p>
            </div>
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center">
            <div className="relative flex h-[132px] w-[132px] items-center justify-center rounded-full border border-dashed border-white/[0.1]">
              <div className="text-center">
                <p className="font-mono text-2xl font-medium tracking-[-0.05em] text-slate-400">
                  {EMPTY_VALUE}
                </p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  {t("Win rate")}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-4">
        <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-profitStrong" />
          {t("Wins")}
          <span className="font-mono text-slate-300">
            {format.formatNumber(summary.wins)}
          </span>
        </span>
        <span className="h-3 w-px bg-white/[0.07]" />
        <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-lossStrong" />
          {t("Losses")}
          <span className="font-mono text-slate-300">
            {format.formatNumber(summary.losses)}
          </span>
        </span>
        {summary.breakevens > 0 ? (
          <>
            <span className="h-3 w-px bg-white/[0.07]" />
            <span className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-slateStrong" />
              {t("Breakeven")}
              <span className="font-mono text-slate-300">
                {format.formatNumber(summary.breakevens)}
              </span>
            </span>
          </>
        ) : null}
      </div>

      {hasClosedTrades ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[0.055] bg-fieldSubtle p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                {t("Avg. net gain")}
              </p>
              <p className="mt-1.5 font-mono text-xs text-profit">
                {format.formatMoney(summary.averageWin, currency, {
                  decimals: 2,
                })}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.055] bg-fieldSubtle p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                {t("Avg. net loss")}
              </p>
              <p className="mt-1.5 font-mono text-xs text-loss">
                {format.formatMoney(summary.averageLoss, currency, {
                  decimals: 2,
                })}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.055] bg-fieldSubtle p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                {t("Avg. return on margin")}
              </p>
              <p
                className={`mt-1.5 font-mono text-xs ${
                  summary.averageRoi >= 0 ? "text-accent" : "text-loss"
                }`}
              >
                {format.formatPercent(summary.averageRoi, { signed: true })}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.055] bg-fieldSubtle p-3">
              <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                {t("Profit factor")}
              </p>
              <p className="mt-1.5 font-mono text-xs text-info">
                {summary.profitFactor === null
                  ? "—"
                  : format.formatFactor(summary.profitFactor, 2)}
              </p>
            </div>
          </div>

          {topStrategy ? (
            <div className="mt-auto border-t border-white/[0.055] pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Trophy
                    className="h-3.5 w-3.5 shrink-0 text-warning/80"
                    strokeWidth={1.8}
                  />
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-400">
                      {t("Most profitable strategy")}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-slate-300">
                      {topStrategy.strategy}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md border border-profitStrong/15 bg-profitStrong/[0.05] px-1.5 py-0.5 font-mono text-[9px] text-profit">
                  {t("{{percent}} win", {
                    percent: format.formatPercent(topStrategy.winRate),
                  })}
                </span>
              </div>
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.055]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-accentStrong/60 to-viz-profit"
                  style={{ width: `${Math.min(topStrategy.winRate, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[9px] text-slate-400">
                {t(
                  topStrategy.trades === 1
                    ? "{{count}} trade · {{amount}} net"
                    : "{{count}} trades · {{amount}} net",
                  {
                    count: format.formatNumber(topStrategy.trades),
                    amount: format.formatMoney(topStrategy.pnl, currency, {
                      signed: true,
                    }),
                  },
                )}
              </p>
            </div>
          ) : null}
        </>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-white/[0.09] bg-fieldSubtle px-4 py-4 text-center">
          <p className="text-[11px] font-medium text-slate-300">
            {t("No closed trades yet")}
          </p>
          <p className="mt-1 text-[10px] leading-5 text-slate-400">
            {t(
              "Record a closed trade to see trade outcomes, average gains and losses, and strategy performance.",
            )}
          </p>
        </div>
      )}
    </section>
  );
}
