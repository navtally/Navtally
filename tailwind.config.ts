import type { Config } from "tailwindcss";

/**
 * The palette is driven by CSS variables (defined in globals.css) so the same
 * class names render the premium dark theme or the light theme without a
 * component-by-component rewrite. In the dark theme every variable equals the
 * original v1.0.0 value, so the dark design is byte-for-byte preserved.
 */
const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        white: "rgb(var(--white) / <alpha-value>)",
        ink: {
          950: "rgb(var(--ink-950) / <alpha-value>)",
          900: "rgb(var(--ink-900) / <alpha-value>)",
          850: "rgb(var(--ink-850) / <alpha-value>)",
          800: "rgb(var(--ink-800) / <alpha-value>)",
          700: "rgb(var(--ink-700) / <alpha-value>)",
        },
        slate: {
          50: "rgb(var(--slate-50) / <alpha-value>)",
          100: "rgb(var(--slate-100) / <alpha-value>)",
          200: "rgb(var(--slate-200) / <alpha-value>)",
          300: "rgb(var(--slate-300) / <alpha-value>)",
          400: "rgb(var(--slate-400) / <alpha-value>)",
          500: "rgb(var(--slate-500) / <alpha-value>)",
          600: "rgb(var(--slate-600) / <alpha-value>)",
          700: "rgb(var(--slate-700) / <alpha-value>)",
          800: "rgb(var(--slate-800) / <alpha-value>)",
          900: "rgb(var(--slate-900) / <alpha-value>)",
          950: "rgb(var(--slate-950) / <alpha-value>)",
        },
        panel: "rgb(var(--panel) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        elevated: "rgb(var(--elevated) / <alpha-value>)",
        sidebar: "rgb(var(--sidebar) / <alpha-value>)",
        toastSuccess: "rgb(var(--toast-success) / <alpha-value>)",
        toastError: "rgb(var(--toast-error) / <alpha-value>)",
        /*
         * Semantic roles. Components use these instead of raw hues so profit,
         * loss, warning, danger, info, accent and muted text stay readable in
         * both themes (dark keeps the original v1.0.0 look).
         */
        profit: "rgb(var(--profit) / <alpha-value>)",
        profitStrong: "rgb(var(--profit-strong) / <alpha-value>)",
        loss: "rgb(var(--loss) / <alpha-value>)",
        lossStrong: "rgb(var(--loss-strong) / <alpha-value>)",
        danger: "rgb(var(--danger) / <alpha-value>)",
        dangerStrong: "rgb(var(--danger-strong) / <alpha-value>)",
        dangerText: "rgb(var(--danger-text) / <alpha-value>)",
        dangerTextStrong: "rgb(var(--danger-text-strong) / <alpha-value>)",
        dangerMuted: "rgb(var(--danger-muted) / <alpha-value>)",
        dangerSolid: "rgb(var(--danger-solid) / <alpha-value>)",
        dangerSolidHover: "rgb(var(--danger-solid-hover) / <alpha-value>)",
        dangerSolidSoft: "rgb(var(--danger-solid-soft) / <alpha-value>)",
        dangerSoftHover: "rgb(var(--danger-soft-hover) / <alpha-value>)",
        onDanger: "rgb(var(--on-danger) / <alpha-value>)",
        onDangerSoft: "rgb(var(--on-danger-soft) / <alpha-value>)",
        warning: "rgb(var(--warning) / <alpha-value>)",
        warningStrong: "rgb(var(--warning-strong) / <alpha-value>)",
        warningText: "rgb(var(--warning-text) / <alpha-value>)",
        info: "rgb(var(--info) / <alpha-value>)",
        infoStrong: "rgb(var(--info-strong) / <alpha-value>)",
        infoSolid: "rgb(var(--info-solid) / <alpha-value>)",
        infoSolidHover: "rgb(var(--info-solid-hover) / <alpha-value>)",
        onInfo: "rgb(var(--on-info) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        accentStrong: "rgb(var(--accent-strong) / <alpha-value>)",
        sky: "rgb(var(--sky) / <alpha-value>)",
        skyStrong: "rgb(var(--sky-strong) / <alpha-value>)",
        slateStrong: "rgb(var(--slate-strong) / <alpha-value>)",
        brandBlue: "rgb(var(--brand-blue) / <alpha-value>)",
        brandBlueStrong: "rgb(var(--brand-blue-strong) / <alpha-value>)",
        primary: "rgb(var(--primary) / <alpha-value>)",
        primaryHover: "rgb(var(--primary-hover) / <alpha-value>)",
        onPrimary: "rgb(var(--on-primary) / <alpha-value>)",
        field: "rgb(var(--field) / <alpha-value>)",
        fieldSubtle: "rgb(var(--field-subtle) / <alpha-value>)",
        selected: "rgb(var(--selected) / <alpha-value>)",
        selection: "rgb(var(--selection) / <alpha-value>)",
        brand: {
          glow: "rgb(var(--brand-glow) / <alpha-value>)",
          mid: "rgb(var(--brand-mid) / <alpha-value>)",
          border: "rgb(var(--brand-border) / <alpha-value>)",
          from: "rgb(var(--brand-from) / <alpha-value>)",
          via: "rgb(var(--brand-via) / <alpha-value>)",
          to: "rgb(var(--brand-to) / <alpha-value>)",
          glyph: "rgb(var(--brand-glyph) / <alpha-value>)",
        },
        accentMid: "rgb(var(--accent-mid) / <alpha-value>)",
        avatar: {
          from: "rgb(var(--avatar-from) / <alpha-value>)",
          to: "rgb(var(--avatar-to) / <alpha-value>)",
          text: "rgb(var(--avatar-text) / <alpha-value>)",
        },
        /* Chart/meter hues (fill, stroke, gradients) resolved per theme. */
        viz: {
          profit: "rgb(var(--viz-profit) / <alpha-value>)",
          profitMid: "rgb(var(--viz-profit-mid) / <alpha-value>)",
          profitDeep: "rgb(var(--viz-profit-deep) / <alpha-value>)",
          profitLight: "rgb(var(--viz-profit-light) / <alpha-value>)",
          loss: "rgb(var(--viz-loss) / <alpha-value>)",
          neutral: "rgb(var(--viz-neutral) / <alpha-value>)",
          dot: "rgb(var(--viz-dot) / <alpha-value>)",
          grid: "rgb(var(--viz-grid) / <alpha-value>)",
          axis: "rgb(var(--viz-axis) / <alpha-value>)",
        },
        focusRing: "rgb(var(--focus-ring) / <alpha-value>)",
        focusHalo: "rgb(var(--focus-halo) / <alpha-value>)",
        focusBorder: "rgb(var(--focus-border) / <alpha-value>)",
        focusDanger: "rgb(var(--focus-danger) / <alpha-value>)",
        mint: {
          300: "#7df3c4",
          400: "#45e3a7",
          500: "#24ca8c",
          600: "#13a473",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans Variable",
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono Variable",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      boxShadow: {
        panel: "0 24px 70px -36px rgba(0, 0, 0, 0.9)",
        glow: "0 0 0 1px rgba(69, 227, 167, 0.08), 0 18px 60px -25px rgba(36, 202, 140, 0.22)",
      },
      animation: {
        "fade-up": "fadeUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) both",
        "soft-pulse": "softPulse 2.4s ease-in-out infinite",
        "drawer-in": "drawerIn 0.28s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
      keyframes: {
        drawerIn: {
          "0%": { opacity: "0", transform: "translateX(-18px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        softPulse: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.55", transform: "scale(0.86)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
