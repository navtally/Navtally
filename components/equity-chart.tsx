"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  LineChart as LineChartIcon,
} from "lucide-react";

import { useApp } from "@/lib/app-context";
import { vizPalette } from "@/lib/theme";
import type {
  Currency,
  DashboardSummary,
  EquityPoint,
} from "@/lib/types";

const DAY_MS = 86_400_000;
const RANGES = [
  { key: "1M", label: "1M", days: 30 },
  { key: "3M", label: "3M", days: 90 },
  { key: "6M", label: "6M", days: 180 },
  { key: "1Y", label: "1Y", days: 365 },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];

interface EquityChartProps {
  data: EquityPoint[];
  summary: DashboardSummary;
  latestDate: string;
  currency: Currency;
}

export function EquityChart({
  data,
  summary,
  latestDate,
  currency,
}: EquityChartProps) {
  const { t, format, resolvedTheme, language } = useApp();
  const viz = vizPalette(resolvedTheme);
  // JetBrains Mono has no Persian glyphs, so Persian digits silently fell back
  // to a second font on the axis. Vazirmatn keeps the whole axis consistent.
  const axisFont =
    language === "fa" ? "Vazirmatn" : "JetBrains Mono Variable";
  // The plot mirrors with the document: in RTL the value axis belongs on the
  // left so the trend still reads "away from the labels".
  const valueAxisOrientation = language === "fa" ? "left" : "right";
  const [range, setRange] = useState<RangeKey>("3M");
  const activeRange = RANGES.find((item) => item.key === range) ?? RANGES[1];

  const chartData = useMemo(() => {
    if (data.length === 0) return [];
    const latestTime = new Date(`${latestDate}T12:00:00Z`).getTime();
    const cutoff = latestTime - activeRange.days * DAY_MS;
    let firstIndex = data.findIndex(
      (point) => new Date(`${point.date}T12:00:00Z`).getTime() >= cutoff,
    );
    if (firstIndex < 0) firstIndex = data.length - 1;
    if (firstIndex > 0) firstIndex -= 1;
    return data.slice(firstIndex);
  }, [activeRange.days, data, latestDate]);

  const firstPoint = chartData[0];
  const lastPoint = chartData.at(-1);
  const baseline = firstPoint?.equity ?? summary.initialBalance;
  const periodPnl = (lastPoint?.equity ?? baseline) - baseline;
  const periodReturn = (periodPnl / Math.max(baseline, 1)) * 100;
  const hasData = data.length > 0;
  // The equity curve only contains points once a trade has closed, so it also
  // tells us whether "best day"/"worst day" have any applicable data. A real
  // 0.00 from a break-even day is preserved because `hasData` stays true.
  const hasDailyData = hasData;

  const domain = useMemo<[number, number]>(() => {
    if (chartData.length === 0) return [0, 1];
    const values = chartData.map((point) => point.equity);
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    const span = maximum - minimum;
    const padding = Math.max(span * 0.16, Math.max(maximum * 0.004, 1));
    const magnitude = Math.max(Math.abs(maximum), 1);
    const step = magnitude >= 100_000 ? 1_000 : magnitude >= 10_000 ? 500 : magnitude >= 1_000 ? 100 : magnitude >= 100 ? 10 : 1;
    return [
      Math.floor((minimum - padding) / step) * step,
      Math.ceil((maximum + padding) / step) * step,
    ];
  }, [chartData]);

  const streak = summary.currentStreak;
  const streakColor = streak?.outcome === "Win" ? "text-profitStrong" : "text-lossStrong";
  const streakLabel = streak
    ? streak.outcome === "Win"
      ? t(streak.count === 1 ? "{{count}} win" : "{{count}} wins", {
          count: format.formatNumber(streak.count),
        })
      : t(streak.count === 1 ? "{{count}} loss" : "{{count}} losses", {
          count: format.formatNumber(streak.count),
        })
    : "—";

  return (
    <section
      id="equity"
      aria-labelledby="equity-title"
      className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-white/[0.07] bg-panel/80 p-5 shadow-panel backdrop-blur-sm sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 h-56 w-56 rounded-full bg-profitStrong/[0.045] blur-3xl"
      />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-profitStrong shadow-[0_0_8px_rgba(69,227,167,0.7)]" />
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">
              {t("Portfolio performance")}
            </p>
          </div>
          <h2
            id="equity-title"
            className="mt-1.5 text-base font-semibold tracking-[-0.02em] text-white"
          >
            {t("Realized balance chart")}
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            {t("Realized balance from closed trades · through {{date}}", {
              date: format.formatLongDate(latestDate),
            })}
          </p>
        </div>

        <div className="flex w-fit items-center gap-0.5 rounded-xl border border-white/[0.06] bg-fieldSubtle p-1">
          {RANGES.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setRange(option.key)}
              aria-pressed={range === option.key}
              disabled={!hasData}
              className={`min-w-9 rounded-lg px-2.5 py-1.5 font-mono text-[10px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focusHalo disabled:cursor-not-allowed disabled:opacity-40 ${
                range === option.key
                  ? "bg-selection text-white shadow-[0_1px_0_rgba(255,255,255,0.06)_inset]"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <p className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            {t("Realized balance")}
            <span className="rounded border border-white/[0.07] bg-white/[0.03] px-1 py-0.5 text-[8px] font-medium normal-case tracking-normal text-slate-400">
              {t("closed only")}
            </span>
          </p>
          <p className="mt-1 font-mono text-[23px] font-medium leading-none tracking-[-0.055em] text-white sm:text-[26px]">
            {format.formatMoney(summary.realizedBalance, currency, {
              decimals: 2,
            })}
          </p>
          <p className="mt-2 text-[10px] text-slate-400">
            {t("Account equity incl. unrealized")}{" "}
            <span
              className={`font-mono ${
                summary.accountEquity >= summary.realizedBalance
                  ? "text-profit"
                  : "text-loss"
              }`}
            >
              {format.formatMoney(summary.accountEquity, currency, {
                decimals: 2,
              })}
            </span>{" "}
            <span
              className={
                summary.openUnrealizedPnl >= 0 ? "text-profitStrong/80" : "text-lossStrong/80"
              }
            >
              ({format.formatMoney(summary.openUnrealizedPnl, currency, {
                decimals: 2,
                signed: true,
              })}
              )
            </span>
          </p>
        </div>

        {hasData ? (
          <div className="flex items-center gap-2.5 pb-0.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 font-mono text-[10px] font-medium ${
                periodPnl >= 0
                  ? "border-profitStrong/15 bg-profitStrong/[0.06] text-profit"
                  : "border-lossStrong/15 bg-lossStrong/[0.06] text-loss"
              }`}
            >
              {periodPnl >= 0 ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
              {format.formatMoney(periodPnl, currency, {
                decimals: 2,
                signed: true,
              })}
            </span>
            <span className="text-[10px] text-slate-400">
              {t("{{label}} return", { label: t(activeRange.label) })}{" "}
              <span
                className={
                  periodReturn >= 0 ? "text-profitStrong/90" : "text-lossStrong/90"
                }
              >
                {format.formatPercent(periodReturn, { signed: true })}
              </span>
            </span>
          </div>
        ) : null}
      </div>

      {hasData ? (
        // The accessibility layer makes the SVG surface focusable (tabIndex = 0)
        // and gives it role="application". Naming the chart through its own
        // <title>/<desc> keeps the summary on that focusable node instead of on a
        // wrapper role="img", which would prune the surface from the accessibility
        // tree and make keyboard focus appear lost.
        <div className="mt-4 h-[250px] w-full sm:h-[285px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{
                top: 10,
                right: language === "fa" ? 0 : 4,
                bottom: 0,
                left: language === "fa" ? 4 : 0,
              }}
              accessibilityLayer
              title={t("Realized balance chart")}
              desc={t(
                "Realized balance chart ({{label}}). Starting balance for the period: {{from}}. Ending balance: {{to}}.",
                {
                  label: t(activeRange.label),
                  from: format.formatMoney(baseline, currency),
                  to: format.formatMoney(summary.realizedBalance, currency),
                },
              )}
            >
              <defs>
                <linearGradient id="equity-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={viz.profit} stopOpacity={0.24} />
                  <stop offset="55%" stopColor={viz.profit} stopOpacity={0.07} />
                  <stop offset="100%" stopColor={viz.profit} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="equity-stroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={viz.profitDeep} />
                  <stop offset="65%" stopColor={viz.profit} />
                  <stop offset="100%" stopColor={viz.profitLight} />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke={viz.grid}
                strokeDasharray="3 6"
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                minTickGap={36}
                tickMargin={10}
                tick={{
                  fill: viz.axis,
                  fontSize: 9,
                  fontFamily: axisFont,
                }}
                tickFormatter={format.formatShortDate}
              />
              <YAxis
                orientation={valueAxisOrientation}
                axisLine={false}
                tickLine={false}
                width={56}
                domain={domain}
                tick={{
                  fill: viz.axis,
                  fontSize: 9,
                  fontFamily: axisFont,
                }}
                tickFormatter={(value: number) =>
                  format.formatCompactMoney(value, currency)
                }
              />
              <ReferenceLine
                y={baseline}
                stroke={viz.reference}
                strokeDasharray="4 6"
              />
              <Tooltip
                cursor={{
                  stroke: viz.reference,
                  strokeDasharray: "3 4",
                }}
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as EquityPoint | undefined;
                  if (!active || !point) return null;

                  return (
                    <div className="min-w-[190px] rounded-xl border border-white/[0.09] bg-elevated/95 p-3 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                        {format.formatLongDate(point.date)}
                      </p>
                      <p className="mt-1.5 font-mono text-base font-medium tracking-[-0.04em] text-white">
                        {format.formatMoney(point.equity, currency, {
                          decimals: 2,
                        })}
                      </p>
                      <p className="mt-0.5 text-[9px] text-slate-500">
                        {t("Realized balance")}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-5 border-t border-white/[0.06] pt-2 text-[10px]">
                        <span className="text-slate-400">{t("Daily P&L")}</span>
                        <span
                          className={`font-mono ${
                            point.dailyPnl > 0
                              ? "text-profit"
                              : point.dailyPnl < 0
                                ? "text-loss"
                                : "text-slate-400"
                          }`}
                        >
                          {format.formatMoney(point.dailyPnl, currency, {
                            decimals: 2,
                            signed: true,
                          })}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-5 text-[10px]">
                        <span className="text-slate-400">
                          {t("Trades closed")}
                        </span>
                        <span className="font-mono text-slate-300">
                          {format.formatNumber(point.tradeCount)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-5 text-[10px]">
                        <span className="text-slate-400">{t("Drawdown")}</span>
                        <span className="font-mono text-warning/90">
                          {format.formatPercent(point.drawdown)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="equity"
                name={t("Realized balance")}
                stroke="url(#equity-stroke)"
                strokeWidth={2.2}
                fill="url(#equity-fill)"
                animationDuration={750}
                activeDot={{
                  r: 4.5,
                  fill: viz.dot,
                  stroke: viz.stroke,
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 flex min-h-[168px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-fieldSubtle px-6 py-7 text-center sm:min-h-[185px]">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-profitStrong/15 bg-profitStrong/[0.055] text-profit">
            <LineChartIcon className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-200">
            {t("Your realized balance chart starts with a closed trade")}
          </p>
          <p className="mt-1.5 max-w-sm text-[11px] leading-5 text-slate-400">
            {t(
              "Starting balance: {{amount}}. Record a closed trade to see the chart.",
              {
                amount: format.formatMoney(summary.initialBalance, currency, {
                  decimals: 2,
                }),
              },
            )}
          </p>
        </div>
      )}

      <div className="relative mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/[0.055] pt-4 sm:grid-cols-4">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            {t("Best day")}
          </p>
          <p className="mt-1.5 font-mono text-xs text-profit">
            {hasDailyData
              ? format.formatMoney(summary.bestDay, currency, { signed: true })
              : "—"}
          </p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            {t("Worst day")}
          </p>
          <p className="mt-1.5 font-mono text-xs text-loss">
            {hasDailyData
              ? format.formatMoney(summary.worstDay, currency, { signed: true })
              : "—"}
          </p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            {t("Avg. holding time")}
          </p>
          <p className="mt-1.5 font-mono text-xs text-slate-300">
            {summary.averageHoldMinutes > 0
              ? format.formatDuration(Math.round(summary.averageHoldMinutes))
              : "—"}
          </p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-400">
            {t("Current streak")}
          </p>
          <p className={`mt-1.5 font-mono text-xs ${streak ? streakColor : "text-slate-400"}`}>
            {streakLabel}
          </p>
        </div>
      </div>
    </section>
  );
}
