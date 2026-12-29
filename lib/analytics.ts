import {
  addDays,
  dateTimeMs,
  daysBetween,
  todayIso,
  utcDateTimeToLocal,
} from "@/lib/format";
import {
  calculatePosition,
  holdingMinutes,
  outcomeFromPnl,
} from "@/lib/finance";
import type {
  DashboardData,
  DashboardSummary,
  EquityPoint,
  JournalSettings,
  StrategyPerformance,
  TradeOutcome,
  TradeRecord,
  TradeView,
} from "@/lib/types";

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function average(values: number[]): number {
  return values.length > 0 ? sum(values) / values.length : 0;
}

function round(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(decimals));
}

export function buildTradeView(record: TradeRecord): TradeView {
  const metrics = calculatePosition({
    side: record.side,
    status: record.status,
    entryPrice: record.entryPrice,
    exitPrice: record.exitPrice,
    markPrice: record.markPrice,
    margin: record.margin,
    leverage: record.leverage,
    tradingFees: record.tradingFees,
    fundingFees: record.fundingFees,
  });

  return {
    ...record,
    ...metrics,
    outcome:
      record.status === "Closed" ? outcomeFromPnl(metrics.netPnl) : null,
    durationMinutes:
      record.status === "Closed"
        ? holdingMinutes(
            record.entryDate,
            record.entryTime,
            record.exitDate,
            record.exitTime,
          )
        : null,
  };
}

export function sortTrades(trades: TradeView[]): TradeView[] {
  return [...trades].sort((a, b) => {
    const aTime = dateTimeMs(a.entryDate, a.entryTime);
    const bTime = dateTimeMs(b.entryDate, b.entryTime);
    if (aTime !== bTime) return bTime - aTime;
    const createdAt = b.createdAt.localeCompare(a.createdAt);
    if (createdAt !== 0) return createdAt;
    return b.id.localeCompare(a.id);
  });
}

/**
 * Closed trades are realized in a deterministic chronological order. Exit
 * timestamps define the sequence; identical timestamps fall back to creation
 * order and then the stable trade id so drawdown cannot depend on array order.
 */
function compareClosedTrades(a: TradeView, b: TradeView): number {
  const aTime = dateTimeMs(a.exitDate ?? a.entryDate, a.exitTime ?? "00:00");
  const bTime = dateTimeMs(b.exitDate ?? b.entryDate, b.exitTime ?? "00:00");
  if (aTime !== bTime) return aTime - bTime;
  const createdAt = a.createdAt.localeCompare(b.createdAt);
  if (createdAt !== 0) return createdAt;
  return a.id.localeCompare(b.id);
}

function storedLocalDate(
  date: string,
  time: string,
  timeZone: string,
): string {
  return utcDateTimeToLocal(date, time || "00:00", timeZone).date;
}

function closedTradeLocalDate(trade: TradeView, timeZone: string): string {
  return storedLocalDate(
    trade.exitDate ?? trade.entryDate,
    trade.exitTime ?? "00:00",
    timeZone,
  );
}

interface DrawdownPathPoint {
  trade: TradeView;
  /** Local calendar date of the realized close, used for presentation. */
  date: string;
  equity: number;
  peak: number;
  drawdown: number;
  peakDate: string;
}

/**
 * Realized drawdown follows the individual closed-trade sequence, starting from
 * the initial balance. Aggregating a day's P&L would hide a same-day peak and
 * trough (for example +1000 then −500 on one day). Equity may reach zero or go
 * negative; drawdown is then 100% or greater and is never clamped.
 */
function buildRealizedDrawdownPath(
  initialBalance: number,
  closed: TradeView[],
  timeZone: string,
): DrawdownPathPoint[] {
  const ordered = [...closed].sort(compareClosedTrades);
  let equity = initialBalance;
  let peak = initialBalance;
  let peakDate: string | null = null;
  const points: DrawdownPathPoint[] = [];

  for (const trade of ordered) {
    const date = closedTradeLocalDate(trade, timeZone);
    equity += trade.netPnl;
    if (equity >= peak) {
      peak = equity;
      peakDate = date;
    }
    const drawdown = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    points.push({
      trade,
      date,
      equity: round(equity, 2),
      peak: round(peak, 2),
      drawdown: round(drawdown, 2),
      peakDate: peakDate ?? date,
    });
  }

  return points;
}

export function buildEquityCurve(
  initialBalance: number,
  trades: TradeView[],
  today: string,
  timeZone = "UTC",
): EquityPoint[] {
  const closed = trades
    .filter((trade) => trade.status === "Closed")
    .sort(compareClosedTrades);

  if (closed.length === 0) return [];

  const earliest = closed.reduce((minimum, trade) => {
    const date = storedLocalDate(trade.entryDate, trade.entryTime, timeZone);
    return date < minimum ? date : minimum;
  }, storedLocalDate(closed[0].entryDate, closed[0].entryTime, timeZone));
  const startDate = addDays(earliest, -1);
  let endDate = today < startDate ? startDate : today;
  const latestClose = closed.reduce(
    (maximum, trade) =>
      closedTradeLocalDate(trade, timeZone) > maximum
        ? closedTradeLocalDate(trade, timeZone)
        : maximum,
    closedTradeLocalDate(closed[0], timeZone),
  );
  if (latestClose > endDate) endDate = latestClose;

  // Daily points remain the chart contract, but their equity, peak, and
  // drawdown come from the individual-trade path so same-day sequences are not
  // hidden by netting the day's P&L.
  const drawdownPath = buildRealizedDrawdownPath(
    initialBalance,
    closed,
    timeZone,
  );
  const daily = new Map<
    string,
    {
      pnl: number;
      count: number;
      equity: number;
      peak: number;
      drawdown: number;
    }
  >();
  for (const tradePoint of drawdownPath) {
    const current = daily.get(tradePoint.date) ?? {
      pnl: 0,
      count: 0,
      equity: initialBalance,
      peak: initialBalance,
      drawdown: 0,
    };
    current.pnl += tradePoint.trade.netPnl;
    current.count += 1;
    current.equity = tradePoint.equity;
    current.peak = tradePoint.peak;
    current.drawdown = tradePoint.drawdown;
    daily.set(tradePoint.date, current);
  }

  const points: EquityPoint[] = [];
  let equity = initialBalance;
  let highWaterMark = initialBalance;
  let drawdown = 0;
  let cursor = startDate;

  // Daily points keep the curve stable and make range filtering predictable.
  for (let guard = 0; guard < 20_000; guard += 1) {
    const day = daily.get(cursor);
    if (day) {
      equity = day.equity;
      highWaterMark = day.peak;
      drawdown = day.drawdown;
    }

    points.push({
      date: cursor,
      equity: round(equity, 2),
      dailyPnl: round(day?.pnl ?? 0, 2),
      tradeCount: day?.count ?? 0,
      drawdown: round(drawdown, 2),
      highWaterMark: round(highWaterMark, 2),
    });

    if (cursor >= endDate) break;
    cursor = addDays(cursor, 1);
  }

  return points;
}

function drawdownStats(
  initialBalance: number,
  closed: TradeView[],
  timeZone: string,
): {
  maxDrawdown: number;
  maxDrawdownDays: number;
  path: DrawdownPathPoint[];
} {
  const path = buildRealizedDrawdownPath(initialBalance, closed, timeZone);
  if (path.length === 0) {
    return { maxDrawdown: 0, maxDrawdownDays: 0, path };
  }

  let maxDrawdown = 0;
  let peakDate = path[0].peakDate;
  let troughDate = path[0].date;

  for (const point of path) {
    if (point.drawdown > maxDrawdown) {
      maxDrawdown = point.drawdown;
      peakDate = point.peakDate;
      troughDate = point.date;
    }
  }

  return {
    maxDrawdown: round(maxDrawdown, 2),
    maxDrawdownDays:
      maxDrawdown > 0 ? daysBetween(peakDate, troughDate) : 0,
    path,
  };
}

function rollingWinRate(
  closed: TradeView[],
  windowSize = 10,
): number[] {
  if (closed.length === 0) return [0];
  const values: number[] = [];

  for (let index = 0; index < closed.length; index += 1) {
    const window = closed.slice(Math.max(0, index - windowSize + 1), index + 1);
    const wins = window.filter((trade) => trade.outcome === "Win").length;
    values.push(round((wins / window.length) * 100, 2));
  }

  return values.slice(-24);
}

function rollingProfitFactor(
  closed: TradeView[],
  windowSize = 10,
): number[] {
  if (closed.length === 0) return [0];
  const values: number[] = [];

  for (let index = 0; index < closed.length; index += 1) {
    const window = closed.slice(Math.max(0, index - windowSize + 1), index + 1);
    const grossProfit = sum(
      window.filter((trade) => trade.netPnl > 0).map((trade) => trade.netPnl),
    );
    const grossLoss = Math.abs(
      sum(window.filter((trade) => trade.netPnl < 0).map((trade) => trade.netPnl)),
    );
    values.push(grossLoss > 0 ? round(grossProfit / grossLoss, 2) : 0);
  }

  return values.slice(-24);
}

function currentStreak(closed: TradeView[]): DashboardSummary["currentStreak"] {
  if (closed.length === 0) return null;
  const last = closed[closed.length - 1].outcome;
  if (!last || last === "Breakeven") return null;

  let count = 0;
  for (let index = closed.length - 1; index >= 0; index -= 1) {
    if (closed[index].outcome !== last) break;
    count += 1;
  }

  return { outcome: last as "Win" | "Loss", count };
}

function buildStrategies(closed: TradeView[]): StrategyPerformance[] {
  const map = new Map<string, StrategyPerformance>();

  for (const trade of closed) {
    const key = trade.strategy.trim() || "Unlabelled";
    const current =
      map.get(key) ??
      ({
        strategy: key,
        trades: 0,
        wins: 0,
        losses: 0,
        breakevens: 0,
        winRate: 0,
        pnl: 0,
      } satisfies StrategyPerformance);

    current.trades += 1;
    current.pnl += trade.netPnl;
    if (trade.outcome === "Win") current.wins += 1;
    else if (trade.outcome === "Loss") current.losses += 1;
    else current.breakevens += 1;
    map.set(key, current);
  }

  return [...map.values()]
    .map((strategy) => ({
      ...strategy,
      pnl: round(strategy.pnl, 2),
      winRate: strategy.trades > 0 ? (strategy.wins / strategy.trades) * 100 : 0,
    }))
    .sort((a, b) => b.pnl - a.pnl || b.winRate - a.winRate);
}

function summarize(
  settings: JournalSettings,
  trades: TradeView[],
  equityCurve: EquityPoint[],
  timeZone: string,
): DashboardSummary {
  const closed = trades
    .filter((trade) => trade.status === "Closed")
    .sort(compareClosedTrades);
  const open = trades.filter((trade) => trade.status === "Open");

  const wins = closed.filter((trade) => trade.outcome === "Win");
  const losses = closed.filter((trade) => trade.outcome === "Loss");
  const breakevens = closed.filter((trade) => trade.outcome === "Breakeven");

  const realizedPnl = round(sum(closed.map((trade) => trade.netPnl)), 2);
  const grossProfit = round(
    sum(closed.filter((trade) => trade.netPnl > 0).map((trade) => trade.netPnl)),
    2,
  );
  const grossLoss = round(
    Math.abs(
      sum(closed.filter((trade) => trade.netPnl < 0).map((trade) => trade.netPnl)),
    ),
    2,
  );
  const openUnrealizedPnl = round(
    sum(open.map((trade) => trade.netPnl)),
    2,
  );
  const openMargin = round(sum(open.map((trade) => trade.margin)), 2);
  const realizedBalance = round(settings.initialBalance + realizedPnl, 2);
  const accountEquity = round(realizedBalance + openUnrealizedPnl, 2);
  const { maxDrawdown, maxDrawdownDays, path: drawdownPath } = drawdownStats(
    settings.initialBalance,
    closed,
    timeZone,
  );
  const dailyPnls = equityCurve
    .map((point) => point.dailyPnl)
    .filter((value) => value !== 0);

  const holdMinutes = closed
    .map((trade) => trade.durationMinutes)
    .filter((value): value is number => value !== null);

  const equitySparkline =
    equityCurve.length > 0
      ? equityCurve.slice(-24).map((point) => point.equity)
      : [settings.initialBalance];

  return {
    initialBalance: settings.initialBalance,
    realizedBalance,
    accountEquity,
    realizedPnl,
    realizedReturn:
      settings.initialBalance > 0
        ? round((realizedPnl / settings.initialBalance) * 100, 2)
        : 0,
    openUnrealizedPnl,
    openMargin,
    openPositions: open.length,
    totalFees: round(
      sum(trades.map((trade) => trade.tradingFees + trade.fundingFees)),
      2,
    ),
    totalTrades: trades.length,
    closedTrades: closed.length,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate: closed.length > 0 ? (wins.length / closed.length) * 100 : 0,
    grossProfit,
    grossLoss,
    profitFactor: grossLoss > 0 ? round(grossProfit / grossLoss, 2) : null,
    maxDrawdown,
    maxDrawdownDays,
    averageWin: wins.length > 0 ? round(grossProfit / wins.length, 2) : 0,
    averageLoss: losses.length > 0 ? round(-grossLoss / losses.length, 2) : 0,
    averageRoi: round(average(closed.map((trade) => trade.roi)), 2),
    averageHoldMinutes: round(average(holdMinutes), 0),
    bestTrade:
      closed.length > 0
        ? round(closed.reduce((best, trade) => Math.max(best, trade.netPnl), -Infinity), 2)
        : 0,
    worstTrade:
      closed.length > 0
        ? round(closed.reduce((worst, trade) => Math.min(worst, trade.netPnl), Infinity), 2)
        : 0,
    bestDay: dailyPnls.length > 0 ? Math.max(...dailyPnls) : 0,
    worstDay: dailyPnls.length > 0 ? Math.min(...dailyPnls) : 0,
    currentStreak: currentStreak(closed),
    sparklines: {
      equity: equitySparkline,
      winRate: rollingWinRate(closed),
      profitFactor: rollingProfitFactor(closed),
      drawdown:
        drawdownPath.length > 0
          ? drawdownPath
              .slice(-24)
              .map((point) => round(point.drawdown, 2))
          : [0],
    },
  };
}

export function buildDashboardData(
  settings: JournalSettings,
  records: TradeRecord[],
  today = todayIso(),
  timeZone = "UTC",
): DashboardData {
  const trades = sortTrades(records.map(buildTradeView));
  const equityCurve = buildEquityCurve(
    settings.initialBalance,
    trades,
    today,
    timeZone,
  );
  const summary = summarize(settings, trades, equityCurve, timeZone);

  return {
    settings,
    trades,
    equityCurve,
    summary,
    strategies: buildStrategies(
      trades.filter((trade) => trade.status === "Closed"),
    ),
    today,
  };
}

export function outcomeLabel(outcome: TradeOutcome | null): string {
  return outcome ?? "Open";
}
