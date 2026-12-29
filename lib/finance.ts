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

// Keep decimal inputs as integers with a common scale. Defer division by
// entry price until reporting so repeating quantities cannot shift half cents.
function decimalParts(value: number) {
  const [mantissa, exponent = "0"] = String(value).split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  return {
    units: BigInt(whole + fraction),
    places: fraction.length - Number(exponent),
  };
}

function roundedRatio(numerator: bigint, denominator: bigint, digits: number) {
  const factor = BigInt(10) ** BigInt(digits);
  const magnitude = numerator < BigInt(0) ? -numerator : numerator;
  const rounded = (magnitude * factor + denominator / BigInt(2)) / denominator;
  return Number(numerator < BigInt(0) ? -rounded : rounded) / Number(factor);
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

  if (entryPrice <= 0 || margin <= 0 || !Number.isInteger(leverage) || leverage <= 0) {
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
  const parts = [entryPrice, valuationPrice, margin, tradingFees, fundingFees].map(decimalParts);
  const places = Math.max(0, ...parts.map((part) => part.places));
  const scale = BigInt(10) ** BigInt(places);
  const [entry, exit, collateral, trading, funding] = parts.map(
    (part) => part.units * BigInt(10) ** BigInt(places - part.places),
  );
  // Leverage is validated as a positive integer.
  const notional = collateral * BigInt(leverage);
  const gross = (exit - entry) * notional * BigInt(direction);
  const net = gross - (trading + funding) * entry;
  const grossPnl = roundedRatio(gross, entry * scale, 2);
  const netPnl = roundedRatio(net, entry * scale, 2);
  const roi = roundedRatio(net * BigInt(100), entry * collateral, 4);
  const returnOnNotional = roundedRatio(gross * BigInt(100), entry * notional, 4);

  // Net PnL is zero when price change × quantity equals total fees.
  // Positive funding fees are paid by the trader; negative fees are a credit.
  const breakEvenPrice = roundedRatio(
    entry * (notional + BigInt(direction) * (trading + funding)),
    notional * scale,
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
