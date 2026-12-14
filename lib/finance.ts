import type {
  PositionMetrics,
  TradeOutcome,
  TradeSide,
  TradeStatus,
} from "@/lib/types";

export interface PositionInput {
  side: TradeSide;
  status: TradeStatus;
  entryPrice: number;
  exitPrice?: number | null;
  markPrice?: number | null;
  margin: number;
  leverage: number;
  tradingFees: number;
  fundingFees: number;
}

function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(decimals));
}

export function directionMultiplier(side: TradeSide): 1 | -1 {
  return side === "Long" ? 1 : -1;
}

/**
 * USDT-margined linear futures sizing.
 *
 * notional = margin × leverage
 * quantity = notional ÷ entry price
 * PnL      = price change × quantity × direction
 *
 * Leverage is therefore applied exactly once through position size. PnL is
 * never multiplied by leverage a second time.
 */
export function calculatePosition(input: PositionInput): PositionMetrics {
  const {
    side,
    status,
    entryPrice,
    exitPrice,
    markPrice,
    margin,
    leverage,
    tradingFees,
    fundingFees,
  } = input;

  if (entryPrice <= 0 || margin <= 0 || leverage <= 0) {
    return {
      positionSize: 0,
      quantity: 0,
      grossPnl: 0,
      netPnl: 0,
      roi: 0,
      returnOnNotional: 0,
      breakEvenPrice: 0,
    };
  }

  const positionSize = margin * leverage;
  const quantity = positionSize / entryPrice;
  const direction = directionMultiplier(side);
  const valuationPrice =
    status === "Closed"
      ? (exitPrice ?? entryPrice)
      : (markPrice ?? entryPrice);
  const totalFees = tradingFees + fundingFees;
  const grossPnl = roundTo(
    (valuationPrice - entryPrice) * quantity * direction,
    2,
  );
  const netPnl = roundTo(grossPnl - totalFees, 2);
  const roi = margin > 0 ? roundTo((netPnl / margin) * 100, 4) : 0;
  const returnOnNotional =
    positionSize > 0 ? roundTo((grossPnl / positionSize) * 100, 4) : 0;

  // Net PnL is zero when price change × quantity equals total fees.
  // Positive funding fees are paid by the trader; negative fees are a credit.
  const breakEvenPrice = roundTo(
    entryPrice + (direction * totalFees) / quantity,
    8,
  );

  return {
    positionSize: roundTo(positionSize, 8),
    quantity: roundTo(quantity, 8),
    grossPnl,
    netPnl,
    roi,
    returnOnNotional,
    breakEvenPrice,
  };
}

export function outcomeFromPnl(netPnl: number): TradeOutcome {
  if (netPnl > 0.005) return "Win";
  if (netPnl < -0.005) return "Loss";
  return "Breakeven";
}

export function holdingMinutes(
  entryDate: string,
  entryTime: string,
  exitDate: string | null,
  exitTime: string | null,
): number | null {
  if (!exitDate || !exitTime) return null;
  const entry = new Date(`${entryDate}T${entryTime}:00Z`).getTime();
  const exit = new Date(`${exitDate}T${exitTime}:00Z`).getTime();
  if (!Number.isFinite(entry) || !Number.isFinite(exit) || exit < entry) {
    return null;
  }
  return Math.round((exit - entry) / 60_000);
}
