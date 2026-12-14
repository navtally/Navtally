/**
 * Presentation-only helpers for "no data yet" states.
 *
 * The dashboard summary keeps numeric zeros for metrics that have no applicable
 * data (for example `bestDay` with no closed trading day) because the financial
 * calculation contract must not change. The UI distinguishes "not applicable"
 * from a measured zero, and that decision lives here so it is covered once.
 */
export const EMPTY_VALUE = "—";

export function showWhen(hasData: boolean, value: string): string {
  return hasData ? value : EMPTY_VALUE;
}

/**
 * Established drawdown warning threshold (percentage). This is a fixed product
 * rule, not a configurable setting, and it only changes presentation. The app
 * never claims to enforce a stop or place a protective order.
 */
export const DRAWDOWN_WARNING_THRESHOLD = 20;

export type DrawdownWarningState = "below" | "at" | "above";

export interface DrawdownWarning {
  active: boolean;
  state: DrawdownWarningState;
}

export function drawdownWarning(maxDrawdown: number): DrawdownWarning {
  const value = Number.isFinite(maxDrawdown) ? maxDrawdown : 0;
  if (value < DRAWDOWN_WARNING_THRESHOLD) {
    return { active: false, state: "below" };
  }
  return {
    active: true,
    state: value === DRAWDOWN_WARNING_THRESHOLD ? "at" : "above",
  };
}
