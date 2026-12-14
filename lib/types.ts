export type Currency = "USD" | "USDT";
export type TradeSide = "Long" | "Short";
export type TradeStatus = "Open" | "Closed";
export type TradeOutcome = "Win" | "Loss" | "Breakeven";

/** Interface language. `en` = English (LTR), `fa` = Persian (RTL). */
export type AppLanguage = "en" | "fa";
/** Theme preference as chosen by the user. */
export type ThemePreference = "light" | "dark" | "system";
/** Theme after resolving `system` against the OS preference. */
export type ResolvedTheme = "light" | "dark";

export interface JournalSettings {
  initialBalance: number;
  currency: Currency;
  language: AppLanguage;
  theme: ThemePreference;
  createdAt: string;
  updatedAt: string;
}

export interface TradeInput {
  symbol: string;
  side: TradeSide;
  status: TradeStatus;
  entryDate: string;
  entryTime: string;
  exitDate: string | null;
  exitTime: string | null;
  entryPrice: number;
  exitPrice: number | null;
  markPrice: number | null;
  margin: number;
  leverage: number;
  tradingFees: number;
  fundingFees: number;
  stopLoss: number | null;
  takeProfit: number | null;
  strategy: string;
  notes: string;
}

export interface TradeRecord extends TradeInput {
  id: string;
  positionSize: number;
  quantity: number;
  createdAt: string;
  updatedAt: string;
}

export interface PositionMetrics {
  positionSize: number;
  quantity: number;
  grossPnl: number;
  netPnl: number;
  roi: number;
  returnOnNotional: number;
  breakEvenPrice: number;
}

export interface TradeView extends TradeRecord {
  grossPnl: number;
  netPnl: number;
  roi: number;
  returnOnNotional: number;
  breakEvenPrice: number;
  outcome: TradeOutcome | null;
  durationMinutes: number | null;
}

export interface EquityPoint {
  date: string;
  equity: number;
  dailyPnl: number;
  tradeCount: number;
  drawdown: number;
  highWaterMark: number;
}

export interface StrategyPerformance {
  strategy: string;
  trades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  pnl: number;
}

export interface Sparklines {
  equity: number[];
  winRate: number[];
  profitFactor: number[];
  drawdown: number[];
}

export interface CurrentStreak {
  outcome: "Win" | "Loss";
  count: number;
}

export interface DashboardSummary {
  initialBalance: number;
  realizedBalance: number;
  accountEquity: number;
  realizedPnl: number;
  realizedReturn: number;
  openUnrealizedPnl: number;
  openMargin: number;
  openPositions: number;
  totalFees: number;
  totalTrades: number;
  closedTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  maxDrawdown: number;
  maxDrawdownDays: number;
  averageWin: number;
  averageLoss: number;
  averageRoi: number;
  averageHoldMinutes: number;
  bestTrade: number;
  worstTrade: number;
  bestDay: number;
  worstDay: number;
  currentStreak: CurrentStreak | null;
  sparklines: Sparklines;
}

export interface DashboardData {
  settings: JournalSettings;
  trades: TradeView[];
  equityCurve: EquityPoint[];
  summary: DashboardSummary;
  strategies: StrategyPerformance[];
  today: string;
}

export interface ApiErrorPayload {
  error: string;
  fieldErrors?: Record<string, string>;
  details?: string[];
}

export interface BackupPayload {
  app: "Northstar Trading Journal";
  version: 1;
  exportedAt: string;
  settings: Pick<JournalSettings, "initialBalance" | "currency">;
  trades: TradeRecord[];
}
