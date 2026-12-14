import type { ResolvedTheme } from "@/lib/types";

/**
 * Chart palette per resolved theme.
 *
 * Canvas/SVG charts in this app paint with explicit colour strings rather than
 * CSS custom properties, so the two themes need literal values. The dark values
 * are the original v1.0.0 hues (the equity card was unchanged); the light values
 * are contrast-safe equivalents of the same hues on a white surface (each at
 * least 3:1 against white, verified in tests/contrast.test.ts).
 */
export interface VizPalette {
  profit: string;
  profitDeep: string;
  profitLight: string;
  loss: string;
  neutral: string;
  grid: string;
  axis: string;
  reference: string;
  dot: string;
  stroke: string;
}

export const VIZ_PALETTES: Record<ResolvedTheme, VizPalette> = {
  dark: {
    profit: "#45e3a7",
    profitDeep: "#2dd4bf",
    profitLight: "#7df3c4",
    loss: "#fb7185",
    neutral: "#7b859a",
    grid: "rgba(148, 163, 184, 0.075)",
    axis: "#7b859a",
    reference: "rgba(148, 163, 184, 0.18)",
    dot: "#080d12",
    stroke: "#45e3a7",
  },
  light: {
    profit: "#047857",
    profitDeep: "#065f46",
    profitLight: "#0b6b4f",
    loss: "#be123c",
    neutral: "#526075",
    grid: "rgba(100, 116, 139, 0.16)",
    axis: "#526075",
    reference: "rgba(100, 116, 139, 0.34)",
    dot: "#ffffff",
    stroke: "#047857",
  },
};

export function vizPalette(theme: ResolvedTheme): VizPalette {
  return VIZ_PALETTES[theme];
}
